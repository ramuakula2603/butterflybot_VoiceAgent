# Testing Guide - Bolna Business Voice Agent Platform

## Quick Test (15 Minutes)

This guide walks you through testing the complete system locally.

---

## Prerequisites

Before testing, ensure you have:

- [ ] Python 3.8+ installed
- [ ] Node.js 16+ installed
- [ ] Docker & Docker Compose installed
- [ ] Twilio account (free trial works)
- [ ] OpenAI API key
- [ ] A phone number you can call for testing

---

## Step 1: Environment Setup (3 minutes)

### 1.1 Create `.env` file

Navigate to `local_setup/` folder and create `.env`:

```powershell
cd c:\Users\ramua\bolna-master\local_setup

# Create .env file
New-Item -Path .env -ItemType File -Force

# Add this content:
@"
TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890

REDIS_URL=redis://localhost:6379
DATABASE_URL=postgresql://bolna_user:bolna_pass@localhost:5432/bolna_db

OPENAI_API_KEY=sk-your-key-here
DEEPGRAM_API_KEY=your-deepgram-key
ELEVENLABS_API_KEY=your-elevenlabs-key

TELEPHONY_URL=http://localhost:8001
BOLNA_URL=ws://localhost:8000
"@ | Out-File -FilePath .env -Encoding utf8
```

### 1.2 Get Twilio Credentials

1. Go to https://www.twilio.com/console
2. Copy your **Account SID** and **Auth Token**
3. Get a phone number from: https://www.twilio.com/console/phone-numbers
4. Update the `.env` file with your credentials

### 1.3 Get OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Create new API key
3. Add to `.env` file

---

## Step 2: Test Backend Components (5 minutes)

### 2.1 Test Business Manager

Create `test_business_manager.py`:

```powershell
cd c:\Users\ramua\bolna-master

# Create test file
@"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import BusinessManager

async def test_business_creation():
    print('Testing Business Manager...')
    
    manager = BusinessManager()
    
    # Create business
    business = await manager.create_business({
        'business_name': 'Test Dental Practice',
        'industry': 'dental',
        'contact_email': 'test@example.com',
        'country': 'US',
        'timezone': 'America/New_York',
        'languages': ['en']
    })
    
    print(f'✅ Business created: {business[\"business_id\"]}')
    print(f'   Name: {business[\"business_name\"]}')
    print(f'   Industry: {business[\"industry\"]}')
    
    return business['business_id']

if __name__ == '__main__':
    asyncio.run(test_business_creation())
"@ | Out-File -FilePath test_business_manager.py -Encoding utf8

# Run test
python test_business_manager.py
```

**Expected Output:**
```
Testing Business Manager...
✅ Business created: 550e8400-e29b-41d4-a716-446655440000
   Name: Test Dental Practice
   Industry: dental
```

### 2.2 Test Agent Customization

Create `test_agent_customization.py`:

```powershell
@"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import AgentCustomizer

async def test_agent_templates():
    print('Testing Agent Customizer...')
    
    customizer = AgentCustomizer()
    
    # List templates
    templates = await customizer.list_templates()
    print(f'✅ Found {len(templates)} templates:')
    for template in templates:
        print(f'   - {template[\"name\"]}')
    
    # Create custom agent
    agent = await customizer.create_custom_agent(
        business_id='test-business-123',
        agent_template='dental',
        customizations={
            'agent_name': 'Dental Bot',
            'language': 'en',
            'voice_preference': 'professional_female'
        }
    )
    
    print(f'\n✅ Agent created: {agent[\"agent_id\"]}')
    print(f'   Name: {agent[\"agent_name\"]}')
    print(f'   Type: {agent[\"agent_type\"]}')
    print(f'   Status: {agent[\"status\"]}')
    
    return agent['agent_id']

if __name__ == '__main__':
    asyncio.run(test_agent_templates())
"@ | Out-File -FilePath test_agent_customization.py -Encoding utf8

python test_agent_customization.py
```

**Expected Output:**
```
Testing Agent Customizer...
✅ Found 5 templates:
   - dental
   - real_estate
   - restaurant
   - saas_sales
   - support_survey

✅ Agent created: 660e8400-e29b-41d4-a716-446655440001
   Name: Dental Bot
   Type: dental
   Status: testing
```

### 2.3 Test Lead Management

Create `test_lead_manager.py`:

```powershell
@"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import LeadManager

async def test_lead_creation():
    print('Testing Lead Manager...')
    
    manager = LeadManager()
    
    # Create lead
    lead = await manager.create_lead(
        business_id='test-business-123',
        agent_id='test-agent-123',
        customer_phone='+1234567890',
        customer_name='John Smith'
    )
    
    print(f'✅ Lead created: {lead[\"lead_id\"]}')
    print(f'   Customer: {lead[\"customer_name\"]}')
    print(f'   Phone: {lead[\"customer_phone\"]}')
    print(f'   Quality: {lead[\"lead_quality\"]}')
    
    # Enrich lead with transcript
    enriched = await manager.enrich_lead(
        lead_id=lead['lead_id'],
        transcript='Agent: Hello! Customer: Hi, I need an appointment.',
        call_duration=120,
        extracted_fields={
            'patient_name': 'John Smith',
            'phone': '+1234567890',
            'visit_reason': 'checkup'
        },
        sentiment_score=0.85
    )
    
    print(f'\n✅ Lead enriched:')
    print(f'   Sentiment: {enriched[\"sentiment_score\"]}')
    print(f'   Quality: {enriched[\"lead_quality\"]}')
    print(f'   Duration: {enriched[\"call_duration_seconds\"]}s')
    
    return lead['lead_id']

if __name__ == '__main__':
    asyncio.run(test_lead_creation())
"@ | Out-File -FilePath test_lead_manager.py -Encoding utf8

python test_lead_manager.py
```

**Expected Output:**
```
Testing Lead Manager...
✅ Lead created: 770e8400-e29b-41d4-a716-446655440002
   Customer: John Smith
   Phone: +1234567890
   Quality: warm

✅ Lead enriched:
   Sentiment: 0.85
   Quality: hot
   Duration: 120s
```

---

## Step 3: Test Twilio API Server (5 minutes)

### 3.1 Start Redis (Required)

```powershell
# If you have Docker:
docker run -d -p 6379:6379 redis:latest

# Or install Redis locally:
# Download from: https://github.com/microsoftarchive/redis/releases
```

### 3.2 Start Twilio API Server

```powershell
cd c:\Users\ramua\bolna-master\local_setup\telephony_server

# Install dependencies
pip install fastapi uvicorn redis pydantic twilio python-dotenv aiohttp

# Start server
python twilio_business_api_server.py
```

**Expected Output:**
```
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001
```

### 3.3 Test API Endpoints

Open a **new PowerShell window** and test:

```powershell
# Test health check
Invoke-RestMethod -Uri http://localhost:8001/health

# Expected:
# status    : healthy
# service   : Bolna Business Voice Agent API
# timestamp : 2026-02-13T...

# Test create business
$body = @{
    business_name = "Test Business"
    industry = "dental"
    contact_email = "test@example.com"
    country = "US"
    timezone = "UTC"
    languages = @("en")
} | ConvertTo-Json

Invoke-RestMethod -Uri http://localhost:8001/business/create -Method POST -Body $body -ContentType "application/json"

# Expected:
# business_id : <uuid>
# status      : created
# message     : Business 'Test Business' created successfully
```

---

## Step 4: Test Complete Call Flow (Mock) (3 minutes)

### 4.1 Test Call Initiation (Without Real Call)

Create `test_call_flow.py`:

```powershell
@"
import asyncio
import aiohttp
import json

async def test_call_flow():
    base_url = 'http://localhost:8001'
    
    print('🧪 Testing Complete Call Flow...\n')
    
    # Step 1: Create business
    print('Step 1: Creating business...')
    async with aiohttp.ClientSession() as session:
        business_data = {
            'business_name': 'Test Dental Practice',
            'industry': 'dental',
            'contact_email': 'test@example.com',
            'country': 'US',
            'timezone': 'America/New_York',
            'languages': ['en']
        }
        
        async with session.post(f'{base_url}/business/create', json=business_data) as resp:
            business = await resp.json()
            business_id = business['business_id']
            print(f'   ✅ Business ID: {business_id}')
    
    # Step 2: Get business stats
    print('\nStep 2: Getting stats...')
    async with aiohttp.ClientSession() as session:
        async with session.get(f'{base_url}/business/{business_id}/stats') as resp:
            stats = await resp.json()
            print(f'   ✅ Stats retrieved')
            print(f'   Total leads: {stats.get(\"lead_stats\", {}).get(\"total_leads\", 0)}')
    
    print('\n✅ All tests passed!')
    print(f'\n📝 Your test business ID: {business_id}')
    print('   Use this ID to test the frontend dashboard.')

if __name__ == '__main__':
    asyncio.run(test_call_flow())
"@ | Out-File -FilePath test_call_flow.py -Encoding utf8

python test_call_flow.py
```

---

## Step 5: Test Frontend Dashboard (5 minutes)

### 5.1 Setup React App

```powershell
cd c:\Users\ramua\bolna-master\web_ui

# Initialize if needed
if (!(Test-Path package.json)) {
    npx create-react-app .
}

# Install dependencies
npm install react-router-dom

# Create .env file
@"
REACT_APP_API_URL=http://localhost:8001
"@ | Out-File -FilePath .env -Encoding utf8
```

### 5.2 Start Development Server

```powershell
npm start
```

Browser should open at `http://localhost:3000`

### 5.3 Test Onboarding Wizard

1. **Step 1: Business Profile**
   - Enter business name: "My Test Business"
   - Select industry: "Dental"
   - Enter email: "test@mybusiness.com"
   - Keep default timezone
   - Select languages: English ✅
   - Click "Next Step →"

2. **Step 2: Agent Setup**
   - Agent name: "Reception Bot"
   - Voice: Professional Female
   - Language: English
   - Click "Next Step →"

3. **Step 3: Lead Fields**
   - Default fields should be pre-filled
   - Add custom field: "Insurance Provider" (Text, Optional)
   - Click "Next Step →"

4. **Step 4: Integration**
   - Enter Twilio credentials (from your Twilio console)
   - Enter OpenAI API key
   - Click "Complete Setup ✓"

**Expected Result:** You should see the Dashboard page

### 5.4 Test Dashboard

Check that you see:
- ✅ Total Calls widget (showing 0)
- ✅ Total Leads widget (showing 0)
- ✅ Hot Leads widget (showing 0)
- ✅ Average Call Duration widget
- ✅ Lead Quality Distribution chart
- ✅ Quick Actions buttons

---

## Step 6: Test Real Call with Twilio (Optional - Costs Money)

⚠️ **Warning:** This will use Twilio credits (approximately $0.01-0.05 per minute)

### 6.1 Configure Twilio Webhooks

1. Go to your Twilio Console: https://www.twilio.com/console/phone-numbers
2. Click on your phone number
3. Under "Voice & Fax", set:
   - **A CALL COMES IN**: Webhook → `http://your-ngrok-url/twilio/connect`
   - **METHOD**: HTTP POST
   - **CALL STATUS CHANGES**: `http://your-ngrok-url/twilio/call-ended`

### 6.2 Setup Ngrok

```powershell
# Download ngrok: https://ngrok.com/download
# Or install via Chocolatey:
choco install ngrok

# Start ngrok
ngrok http 8001
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

### 6.3 Make Test Call

In the dashboard:
1. Click "Test Console" in sidebar
2. Enter **your own phone number**
3. Click "Make Test Call"

**What Should Happen:**
1. ✅ Your phone rings within 5-10 seconds
2. ✅ You answer and hear the agent greeting
3. ✅ Agent asks questions based on template
4. ✅ You respond naturally
5. ✅ Call ends gracefully
6. ✅ After 30-60 seconds, lead appears in "Leads" tab
7. ✅ Lead shows extracted information
8. ✅ Sentiment score is calculated

---

## Step 7: Verify Lead Capture (2 minutes)

### 7.1 Check Lead Dashboard

1. Go to "Leads" tab in dashboard
2. You should see your test call listed
3. Click the lead to see:
   - ✅ Full transcript
   - ✅ Extracted fields (name, phone, etc.)
   - ✅ Sentiment score (0-1)
   - ✅ Lead quality (hot/warm/cold)
   - ✅ Call duration

### 7.2 Export Leads

1. Click "Export as CSV" button
2. File downloads: `leads-[business-id].csv`
3. Open in Excel/Google Sheets
4. Verify all fields are present

---

## Automated Test Suite

### Run All Tests

Create `run_all_tests.py`:

```powershell
@"
import asyncio
import subprocess
import sys

tests = [
    'test_business_manager.py',
    'test_agent_customization.py',
    'test_lead_manager.py',
    'test_call_flow.py'
]

async def run_tests():
    print('🧪 Running All Tests...\n')
    print('=' * 60)
    
    passed = 0
    failed = 0
    
    for test in tests:
        print(f'\n▶️  Running {test}...')
        try:
            result = subprocess.run(
                [sys.executable, test],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                print(f'✅ {test} PASSED')
                print(result.stdout)
                passed += 1
            else:
                print(f'❌ {test} FAILED')
                print(result.stderr)
                failed += 1
        except Exception as e:
            print(f'❌ {test} ERROR: {str(e)}')
            failed += 1
    
    print('\n' + '=' * 60)
    print(f'📊 Test Results:')
    print(f'   ✅ Passed: {passed}')
    print(f'   ❌ Failed: {failed}')
    print(f'   Total:  {len(tests)}')
    
    if failed == 0:
        print('\n🎉 All tests passed!')
    else:
        print(f'\n⚠️  {failed} test(s) failed. Check logs above.')

if __name__ == '__main__':
    asyncio.run(run_tests())
"@ | Out-File -FilePath run_all_tests.py -Encoding utf8

python run_all_tests.py
```

---

## Troubleshooting

### Issue: Redis connection failed

**Solution:**
```powershell
# Check if Redis is running
docker ps | Select-String redis

# Start Redis if not running
docker run -d -p 6379:6379 redis:latest

# Test connection
redis-cli ping
# Expected: PONG
```

### Issue: Twilio webhook not receiving calls

**Solution:**
1. Verify ngrok is running: `ngrok http 8001`
2. Copy the HTTPS URL (not HTTP)
3. Update Twilio webhook URL in console
4. Ensure no firewall blocks port 8001

### Issue: Frontend can't connect to backend

**Solution:**
```powershell
# Check backend is running
Invoke-RestMethod http://localhost:8001/health

# Check CORS settings in twilio_business_api_server.py
# Should have:
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For testing only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)
```

### Issue: Lead extraction returns empty fields

**Solution:**
- Ensure OpenAI API key is valid
- Check transcript has meaningful content (>50 words)
- Lower temperature in LLM config to 0.1 for better accuracy
- Use gpt-4 instead of gpt-3.5-turbo for better extraction

### Issue: Sentiment always returns 0.5

**Solution:**
- Ensure LLM is initialized with API key
- Check transcript contains emotional language
- Verify sentiment analyzer is using LLM mode (not keyword mode)

---

## Performance Testing

### Load Test Call Endpoint

```powershell
# Install Apache Bench or use Python
pip install locust

# Create locustfile.py
@"
from locust import HttpUser, task, between

class BusinessUser(HttpUser):
    wait_time = between(1, 3)
    
    @task
    def get_health(self):
        self.client.get('/health')
    
    @task
    def get_business_stats(self):
        # Replace with actual business ID
        self.client.get('/business/test-business-id/stats')

# Run with: locust -f locustfile.py --host=http://localhost:8001
"@ | Out-File -FilePath locustfile.py -Encoding utf8
```

---

## Test Checklist

### Backend Tests
- [ ] Business creation works
- [ ] Agent customization works
- [ ] Templates load correctly
- [ ] Lead creation works
- [ ] Lead enrichment works
- [ ] Sentiment analysis works
- [ ] Redis caching works
- [ ] API endpoints respond

### Frontend Tests
- [ ] Onboarding wizard loads
- [ ] All 4 steps complete
- [ ] Dashboard displays stats
- [ ] Leads page loads
- [ ] Filtering works
- [ ] CSV export works
- [ ] Test console loads

### Integration Tests
- [ ] Business → Agent → Lead flow works
- [ ] API calls from frontend succeed
- [ ] Data persists correctly
- [ ] Lead quality calculated correctly
- [ ] Sentiment scores accurate

### Twilio Tests (Optional)
- [ ] Outbound call initiates
- [ ] Call connects to agent
- [ ] Two-way audio works
- [ ] Recording captures audio
- [ ] Webhook triggers on completion
- [ ] Lead auto-created
- [ ] Transcript extracted

---

## Test Data Cleanup

After testing, clean up:

```powershell
# If using Redis
redis-cli FLUSHALL

# If using database
# psql -c "TRUNCATE TABLE leads, voice_agents, businesses CASCADE;"

# Remove test files
Remove-Item test_*.py
Remove-Item run_all_tests.py
```

---

## Next Steps After Testing

1. ✅ Tests pass → Ready for deployment
2. ❌ Tests fail → Check troubleshooting section
3. 📊 Performance issues → Optimize database queries
4. 🐛 Bugs found → Create issues and fix

---

## Production Testing Checklist

Before deploying to production:

- [ ] All automated tests pass
- [ ] Manual test call completes successfully
- [ ] Lead extraction accuracy >80%
- [ ] Sentiment analysis accuracy >70%
- [ ] API response time <200ms
- [ ] Database queries optimized
- [ ] Error logging configured
- [ ] Monitoring alerts set up
- [ ] Backup strategy tested
- [ ] Security audit completed

---

## Getting Help

If tests fail:

1. Check server logs: `local_setup/logs/`
2. Check browser console (F12)
3. Verify all environment variables set
4. Ensure all services running (Redis, API server)
5. Review [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md) troubleshooting section

---

**Happy Testing! 🎉**

For detailed implementation, see [IMPLEMENTATION_GUIDE.md](IMPLEMENTATION_GUIDE.md)
