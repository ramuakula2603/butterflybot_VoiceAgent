# Implementation Guide: Butterflybot Business Voice Agent Platform

## Overview
This guide walks through implementing the business customization UI, backend APIs, and Twilio integration for Butterflybot voice agents. Complete setup time: **2-3 weeks** for a full production deployment.

---

## Phase 1: Backend Setup (Days 1-5)

### 1.1 Database Schema Setup

#### Using PostgreSQL:
```sql
-- Create schema
CREATE SCHEMA bolna_business;

-- Businesses Table
CREATE TABLE bolna_business.businesses (
    business_id UUID PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    contact_email VARCHAR(255),
    country VARCHAR(50),
    timezone VARCHAR(50),
    languages TEXT[], -- Array of language codes
    api_keys JSONB, -- Store encrypted API keys
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'active'
);

-- Voice Agents Table
CREATE TABLE bolna_business.voice_agents (
    agent_id UUID PRIMARY KEY,
    business_id UUID REFERENCES bolna_business.businesses(business_id),
    agent_name VARCHAR(255),
    agent_type VARCHAR(100),
    system_prompt TEXT,
    voice_id VARCHAR(100),
    language VARCHAR(10),
    greeting_message TEXT,
    lead_fields JSONB,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Leads Table
CREATE TABLE bolna_business.leads (
    lead_id UUID PRIMARY KEY,
    business_id UUID REFERENCES bolna_business.businesses(business_id),
    agent_id UUID REFERENCES bolna_business.voice_agents(agent_id),
    customer_phone VARCHAR(20),
    customer_name VARCHAR(255),
    customer_email VARCHAR(255),
    conversation_transcript TEXT,
    lead_fields JSONB,
    call_duration_seconds INT,
    sentiment_score FLOAT,
    lead_quality VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'new',
    INDEX idx_business_id (business_id),
    INDEX idx_agent_id (agent_id),
    INDEX idx_created_at (created_at)
);

-- Conversations Table (for transcript history)
CREATE TABLE bolna_business.conversations (
    conversation_id UUID PRIMARY KEY,
    lead_id UUID REFERENCES bolna_business.leads(lead_id),
    agent_id UUID REFERENCES bolna_business.voice_agents(agent_id),
    messages JSONB, -- [{role, content, timestamp}, ...]
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_leads_business ON bolna_business.leads(business_id);
CREATE INDEX idx_leads_quality ON bolna_business.leads(lead_quality);
CREATE INDEX idx_agents_business ON bolna_business.voice_agents(business_id);
```

### 1.2 Install Backend Dependencies

```bash
cd bolna

# Install required packages
pip install pydantic redis asyncio aiohttp python-dotenv twilio

# Existing bolna packages
# bolna is already set up, ensure these are in requirements.txt:
fastapi
uvicorn
redis
pydantic
```

### 1.3 Update .env File

Create `.env` in `local_setup/`:

```env
# Twilio
TWILIO_ACCOUNT_SID="your_twilio_account_sid"
TWILIO_AUTH_TOKEN="your_twilio_auth_token"
TWILIO_PHONE_NUMBER="+1234567890"

# Redis
REDIS_URL="redis://redis:6379"

# Database (PostgreSQL)
DATABASE_URL="postgresql://user:password@localhost:5432/bolna_db"

# Ngrok URLs (auto-populated in dev, set for production)
TELEPHONY_URL="http://localhost:8001"
BOLNA_URL="ws://localhost:8000"

# LLM Providers
OPENAI_API_KEY="sk-..."
DEEPGRAM_API_KEY="..."
ELEVENLABS_API_KEY="..."

# Business Manager Settings
ENABLE_LEAD_EXTRACTION="true"
SENTIMENT_ANALYSIS_ENABLED="true"
```

---

## Phase 2: Backend Integration (Days 6-10)

### 2.1 Update Main Bolna Server (`local_setup/quickstart_server.py`)

Add business manager endpoints:

```python
# Add to imports
from bolna.business_manager import BusinessManager, LeadManager, AgentCustomizer

# Initialize managers
business_manager = BusinessManager(redis_client=redis_client, db_client=db_client)
lead_manager = LeadManager(redis_client=redis_client, db_client=db_client)
agent_customizer = AgentCustomizer(redis_client=redis_client, db_client=db_client)

# Add before @app.websocket decorator
@app.post("/api/business/create")
async def create_business_endpoint(business_data: dict):
    return await business_manager.create_business(business_data)

@app.get("/api/business/{business_id}/agents")
async def list_agents(business_id: str):
    return await agent_customizer.list_business_agents(business_id)

@app.post("/api/agent/create")
async def create_agent(agent_config: dict):
    return await agent_customizer.create_custom_agent(
        agent_config['business_id'],
        agent_config['template'],
        agent_config
    )
```

### 2.2 Deploy Enhanced Twilio Server

Use the provided `twilio_business_api_server.py`:

```bash
# Copy to telephony_server
cp -i twilio_business_api_server.py local_setup/telephony_server/

# Then run with Docker:
docker-compose up twilio-app
```

### 2.3 Update Docker Compose

Modify `local_setup/docker-compose.yml`:

```yaml
version: '3.8'

services:
  redis:
    image: redis:latest
    ports:
      - "6379:6379"

  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: bolna_db
      POSTGRES_USER: bolna_user
      POSTGRES_PASSWORD: bolna_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  bolna-app:
    build:
      context: ..
      dockerfile: local_setup/dockerfiles/bolna_server.Dockerfile
    ports:
      - "8000:8000"
    environment:
      REDIS_URL: redis://redis:6379
      DATABASE_URL: postgresql://bolna_user:bolna_password@postgres:5432/bolna_db
    depends_on:
      - redis
      - postgres
    networks:
      - bolna-network

  twilio-app:
    build:
      context: .
      dockerfile: dockerfiles/twilio_server.Dockerfile
    ports:
      - "8001:8001"
    environment:
      REDIS_URL: redis://redis:6379
      DATABASE_URL: postgresql://bolna_user:bolna_password@postgres:5432/bolna_db
      TWILIO_ACCOUNT_SID: ${TWILIO_ACCOUNT_SID}
      TWILIO_AUTH_TOKEN: ${TWILIO_AUTH_TOKEN}
      TWILIO_PHONE_NUMBER: ${TWILIO_PHONE_NUMBER}
    depends_on:
      - redis
      - postgres
    networks:
      - bolna-network

  ngrok:
    image: ngrok/ngrok:latest
    ports:
      - "4040:4040"
    volumes:
      - ./ngrok-config.yml:/etc/ngrok.yml
    command: start --config /etc/ngrok.yml --log stdout

volumes:
  postgres_data:

networks:
  bolna-network:
    driver: bridge
```

---

## Phase 3: Frontend Setup (Days 11-15)

### 3.1 Create React App

```bash
# Navigate to workspace
cd /path/to/bolna-master

# Create React app
npx create-react-app web_ui
cd web_ui

# Install dependencies
npm install react-router-dom axios
npm install -D tailwindcss postcss autoprefixer
```

### 3.2 Setup Tailwind CSS (Optional but Recommended)

```bash
npx tailwindcss init -p
```

### 3.3 Directory Structure

```
web_ui/
├── src/
│   ├── App.jsx
│   ├── pages/
│   │   ├── OnboardingWizard.jsx
│   │   ├── Dashboard.jsx
│   │   ├── LeadManagement.jsx
│   │   ├── AgentConfiguration.jsx
│   │   ├── TestConsole.jsx
│   │   └── Settings.jsx
│   ├── components/
│   │   ├── Navigation.jsx
│   │   ├── Sidebar.jsx
│   │   └── onboarding/
│   │       ├── Step1BusinessProfile.jsx
│   │       ├── Step2AgentSetup.jsx
│   │       ├── Step3LeadFields.jsx
│   │       └── Step4Integration.jsx
│   ├── api/
│   │   └── client.js
│   ├── styles/
│   │   ├── App.css
│   │   ├── Dashboard.css
│   │   ├── LeadManagement.css
│   │   ├── TestConsole.css
│   │   └── OnboardingSteps.css
│   └── index.js
└── package.json
```

### 3.4 Create API Client (`src/api/client.js`)

```javascript
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8001';

export const apiClient = {
  // Business endpoints
  createBusiness: (data) =>
    fetch(`${API_BASE_URL}/business/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()),

  getBusiness: (businessId) =>
    fetch(`${API_BASE_URL}/business/${businessId}`).then(r => r.json()),

  // Lead endpoints
  getLeads: (businessId, filters) => {
    const params = new URLSearchParams(filters);
    return fetch(`${API_BASE_URL}/business/${businessId}/leads?${params}`)
      .then(r => r.json());
  },

  // Call endpoints
  startCall: (businessId, data) =>
    fetch(`${API_BASE_URL}/business/${businessId}/call/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json())
};
```

### 3.5 Environment Setup

Create `.env` in `web_ui/`:

```env
REACT_APP_API_URL=http://localhost:8001
```

---

## Phase 4: Twilio Integration (Days 16-17)

### 4.1 Configure Twilio

1. **Create Twilio Account**: https://www.twilio.com
2. **Get credentials**:
   - Account SID
   - Auth Token
   - Buy/Initialize Phone Number

3. **Set Webhook URL** in Twilio Console:
   - Voice URL: `{ngrok_url}/twilio/connect`
   - Status Callback URL: `{ngrok_url}/twilio/call-ended`
   - Recording Callback URL: `{ngrok_url}/twilio/recording-status`

### 4.2 Test Twilio Integration

```python
# test_twilio_integration.py
import asyncio
from local_setup.telephony_server.twilio_business_api_server import app

async def test_start_call():
    """Test making a call"""
    from fastapi.testclient import TestClient
    client = TestClient(app)
    
    response = client.post("/business/test-business-id/call/start", json={
        "recipient_phone_number": "+1234567890",  # Use your number
        "agent_id": "test-agent",
        "customer_name": "Test Customer"
    })
    
    print(response.json())

if __name__ == "__main__":
    asyncio.run(test_start_call())
```

### 4.3 Recording Setup

Ensure Twilio recording is enabled in `.env`:

```env
TWILIO_RECORDING_ENABLED=true
TWILIO_TRANSCRIPTION_ENABLED=true
```

---

## Phase 5: Lead Extraction & Sentiment Analysis (Days 18-19)

### 5.1 Initialize Lead Extraction

```python
# In your main Bolna server
from bolna.business_manager.lead_extraction import LeadExtractor
from bolna.business_manager.sentiment_analyzer import SentimentAnalyzer
from bolna.llms import LiteLLM

# Initialize with LLM
extraction_llm = LiteLLM(model="gpt-4o-mini", max_tokens=1000)
lead_extractor = LeadExtractor(llm=extraction_llm)
sentiment_analyzer = SentimentAnalyzer(llm=extraction_llm)
```

### 5.2 Add Lead Processing Hook

When call completes, process the transcript:

```python
async def on_call_complete(lead_id, transcript, agent_config):
    # Extract lead fields
    extracted_fields = await lead_extractor.extract_lead_info(
        transcript,
        agent_config['lead_fields']
    )
    
    # Analyze sentiment
    sentiment = await sentiment_analyzer.analyze_transcript(transcript)
    
    # Update lead
    await lead_manager.enrich_lead(
        lead_id,
        transcript,
        call_duration,
        extracted_fields,
        sentiment['sentiment_score']
    )
```

---

## Phase 6: Testing (Days 20-21)

### 6.1 Unit Tests

```python
# tests/test_business_manager.py
import pytest
from bolna.business_manager import BusinessManager

@pytest.mark.asyncio
async def test_create_business():
    manager = BusinessManager()
    business = await manager.create_business({
        'business_name': 'Test Business',
        'industry': 'dental',
        'contact_email': 'test@example.com'
    })
    assert business['business_id']
    assert business['status'] == 'active'

@pytest.mark.asyncio
async def test_create_agent():
    manager = BusinessManager()
    agent = await AgentCustomizer().create_custom_agent(
        'business-123',
        'dental',
        {'agent_name': 'Test Agent'}
    )
    assert agent['agent_id']
    assert agent['status'] == 'testing'
```

### 6.2 Integration Tests

```python
# tests/test_twilio_integration.py
@pytest.mark.asyncio
async def test_call_flow():
    # 1. Create business
    business = await create_business()
    
    # 2. Create agent
    agent = await create_agent(business['business_id'])
    
    # 3. Start call
    call = await start_call(
        business['business_id'],
        agent['agent_id'],
        '+1234567890'
    )
    
    assert call['call_sid']
    assert call['lead_id']
    
    # 4. Verify lead created
    lead = await get_lead(call['lead_id'])
    assert lead['business_id'] == business['business_id']
```

### 6.3 Manual Testing Checklist

- [ ] Onboarding wizard works (all 4 steps)
- [ ] Can create business profile
- [ ] Can select agent template
- [ ] Can set up lead fields
- [ ] Can add API keys
- [ ] Dashboard loads correctly
- [ ] Can make test call
- [ ] Lead is created automatically
- [ ] Transcript is recorded
- [ ] Sentiment is calculated
- [ ] Lead quality is assigned
- [ ] Can view lead details
- [ ] Can export leads as CSV

---

## Deployment Checklist

### Pre-Launch
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] Redis connection working
- [ ] Twilio credentials verified
- [ ] HTTPS/SSL configured
- [ ] Rate limiting enabled
- [ ] Error logging configured

### Launch
- [ ] Monitor API response times
- [ ] Monitor error rates
- [ ] Monitor database performance
- [ ] Test all endpoints under load
- [ ] Verify Twilio call quality

### Post-Launch
- [ ] Setup alerts for errors
- [ ] Daily backups enabled
- [ ] Performance monitoring
- [ ] User feedback collection

---

## Known  Limitations & Future Enhancements

### Current Limitations
1. **Transcript Quality**: Depends on recording quality and ASR provider
2. **Real-time Extraction**: Lead data extracted post-call, not in real-time
3. **Multi-language Persistence**: Prompts need per-language customization
4. **Call Recording**: Limited to Twilio's 1-hour recording window

### Future Enhancements
1. **Real-time Lead Scoring**: Update lead scores during call
2. **Advanced Analytics**: Conversion funnel, pipeline management
3. **CRM Integration**: Sync leads to Salesforce, HubSpot, etc.
4. **A/B Testing**: Compare different agent prompts/strategies
5. **Call Transfer**: Transfer to human agents if needed
6. **IVR Integration**: Build complex call flows
7. **API Rate Limiting**: Tier-based pricing
8. **Team Collaboration**: Multi-user accounts, permissions

---

## Support & Resources

### Documentation
- Bolna Docs: https://docs.bolna.ai
- Twilio Docs: https://www.twilio.com/docs
- OpenAI API: https://platform.openai.com/docs

### Troubleshooting

**Issue**: Calls not connecting
- Check Twilio credentials in .env
- Verify ngrok tunnels are active
- Check webhook URL callbacks

**Issue**: Lead fields not extracting
- Increase LLM max_tokens
- Use gpt-4 instead of gpt-3.5
- Check transcript quality

**Issue**: Sentiment always 0.5
- Ensure LLM is initialized
- Check transcript contains enough content
- Verify sentiment model is running

---

## Cost Estimation

### Monthly Costs (per 1000 calls)

| Service | Cost/Month | Notes |
|---------|-----------|-------|
| Twilio | $20-50 | $.01-05 per call |
| Deepgram | $1-10 | $.0022 per minute |
| ElevenLabs | $10-30 | $0.30 per 1k chars |
| OpenAI | $5-20 | ~$0.05 per call |
| AWS/GCP | $50-100 | Server hosting |
| Total | ~$100-250 | Estimate |

---

## Success Metrics

Track these KPIs after launch:

1. **Conversion Rate**: Calls → Qualified Leads
2. **Lead Quality**: % Hot leads
3. **Call Completion Rate**: % Calls that complete
4. **Average Call Duration**: Target 3-5 minutes
5. **System Uptime**: Target 99.9%
6. **Lead Response Time**: Time to follow up
7. **Cost per Lead**: Total cost / Number of leads
