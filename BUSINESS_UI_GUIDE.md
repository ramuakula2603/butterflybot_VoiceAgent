# Butterflybot Business Voice Agent Customization Platform

## Executive Summary
This document outlines the strategy to create a **minimal-setup business customization UI** for Butterflybot voice agents that allows businesses to:
- Create voice agents in minutes (3-5 steps)
- Support multiple languages
- Start conversations with customers
- Collect lead information automatically
- Integrate seamlessly with Twilio for phone calls

---

## Current Architecture Analysis

### 1. **Butterflybot Framework Overview**
The Butterflybot platform orchestrates voice conversations through:
- **Input**: Telephony providers (Twilio, Plivo) or text
- **Processing**: ASR (Transcriber) → LLM → TTS (Synthesizer)
- **Output**: Back to caller via telephony

### 2. **Current Components**
- ✅ **Transcribers**: Deepgram, Azure, Google, Sarvam, etc.
- ✅ **LLMs**: OpenAI, Deepseek, Cohere, etc.
- ✅ **Synthesizers**: ElevenLabs, Polly, Azure, Deepgram, etc.
- ✅ **Telephony**: Twilio (via `/local_setup/telephony_server/twilio_api_server.py`)
- ❌ **Missing**: Business customization UI
- ❌ **Missing**: Lead management system
- ❌ **Missing**: Multi-language templates
- ❌ **Missing**: Business-specific customization flow

---

## Key Findings: Twilio Integration Points

### Current Twilio Implementation
**Location**: `local_setup/telephony_server/twilio_api_server.py`

```python
# 1. Initiate Call
POST /call
├── Input: agent_id, recipient_phone_number
├── Uses: Twilio SDK to create call
└── Redirects to: /twilio_connect endpoint

# 2. Connect to Butterflybot
/twilio_connect
├── Creates VoiceResponse (TwiML)
├── Connects to WebSocket: /chat/v1/{agent_id}
└── Streams audio bidirectionally
```

### Data Flow
```
Twilio Phone Call
    ↓
/call endpoint (creates call)
    ↓
/twilio_connect (handles incoming)
    ↓
TwiML Connect → WebSocket
    ↓
Butterflybot Agent ↔ LLM/ASR/TTS
    ↓
Audio Stream Back to Caller
```

---

## What Needs to Be Built

### 1. **Frontend Business Dashboard** (React/Vue)
A 4-step setup wizard:
- **Step 1**: Business Profile (name, industry, language)
- **Step 2**: Agent Configuration (voice, personality, goals)
- **Step 3**: Lead Collection Setup (fields to capture)
- **Step 4**: Integration & Testing (API keys, start testing)

### 2. **Backend Changes** (New Endpoints)

#### A. Business Management
```
POST /business/create
- business_name
- industry
- contact_email
- timezone
- languages: [en, es, fr, ...]
→ Returns: business_id

PUT /business/{business_id}/settings
- Stores business customizations
```

#### B. Agent Customization
```
POST /business/{business_id}/agent/create
- agent_type: consultation, sales, support, etc.
- system_prompt: Auto-generated from templates
- industry_context
- target_language
- voice_preference
- lead_fields: Custom fields to capture
→ Returns: agent_id + suggested_system_prompt
```

#### C. Lead Management
```
POST /business/{business_id}/leads
- agent_id
- customer_phone
- customer_name
- conversation_data: {field1, field2, ...}
- sentiment_score
- lead_quality: hot/warm/cold

GET /business/{business_id}/leads
- Returns all leads with filtering/pagination
```

#### D. Call Initiation  
```
POST /business/{business_id}/call/start
- recipient_phone_number
- agent_id
- campaign_id (optional)
→ Uses Twilio to make call
→ Auto-populates lead record
```

### 3. **Database Schema for Business Leads**

```sql
-- Businesses Table
CREATE TABLE businesses (
    business_id UUID PRIMARY KEY,
    business_name VARCHAR(255),
    industry VARCHAR(100),
    contact_email VARCHAR(255),
    country VARCHAR(50),
    timezone VARCHAR(50),
    languages JSON, -- ["en", "es", "fr"]
    api_keys JSON,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

-- Voice Agents Table
CREATE TABLE voice_agents (
    agent_id UUID PRIMARY KEY,
    business_id UUID,
    agent_name VARCHAR(255),
    agent_type VARCHAR(100), -- consultation, sales, support
    system_prompt TEXT,
    voice_id VARCHAR(100),
    language VARCHAR(10),
    greeting_message TEXT,
    lead_fields JSON,
    status VARCHAR(20), -- active, inactive, testing
    created_at TIMESTAMP
);

-- Leads Table
CREATE TABLE leads (
    lead_id UUID PRIMARY KEY,
    business_id UUID,
    agent_id UUID,
    customer_phone VARCHAR(20),
    customer_name VARCHAR(255),
    customer_email VARCHAR(255),
    conversation_transcript TEXT,
    lead_fields JSON, -- Custom captured fields
    call_duration_seconds INT,
    sentiment_score FLOAT, -- 0-1
    lead_quality VARCHAR(20), -- hot, warm, cold
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    status VARCHAR(20) -- new, contacted, qualified, closed
);

-- Conversations Table
CREATE TABLE conversations (
    conversation_id UUID PRIMARY KEY,
    lead_id UUID,
    agent_id UUID,
    messages JSON, -- [{role, content, timestamp}, ...]
    full_transcript TEXT,
    key_topics ARRAY,
    created_at TIMESTAMP
);
```

---

## Implementation Plan

### Phase 1: Backend Infrastructure (1-2 weeks)
- [ ] Create business management endpoints
- [ ] Create lead management endpoints
- [ ] Create database schema with Redis + PostgreSQL
- [ ] Create agent customization endpoints
- [ ] Add lead extraction from transcripts using LLM

### Phase 2: Frontend Dashboard (2-3 weeks)
- [ ] Create React/Vue dashboard
- [ ] Build 4-step wizard UI
- [ ] Create agent testing interface
- [ ] Create lead management dashboard
- [ ] Add call history and analytics

### Phase 3: Twilio & Lead Integration (1 week)
- [ ] Enhance Twilio API server to capture call context
- [ ] Add automatic lead creation on call completion
- [ ] Extract lead information from conversation
- [ ] Add sentiment analysis to calls
- [ ] Create lead export functionality

### Phase 4: Multi-Language Support (1 week)
- [ ] Create language-specific prompts
- [ ] Add translated templates
- [ ] Support for non-English TTS/ASR

### Phase 5: Testing & Documentation (1 week)

---

## Twilio Integration Enhancements Needed

### Current Gap
The current Twilio server only initiates calls and connects to Butterflybot. It doesn't:
1. Track lead information during calls
2. Capture call metadata
3. Extract lead data from conversations
4. Store results in a database

### Required Changes to `twilio_api_server.py`

```python
# NEW ENDPOINT: Start call with context
@app.post('/business/{business_id}/call/start')
async def start_business_call(
    business_id: str,
    agent_id: str,
    recipient_phone_number: str,
    customer_name: Optional[str] = None,
    campaign_id: Optional[str] = None
):
    """
    1. Create lead record in DB
    2. Initiate Twilio call
    3. Pass lead_id to Butterflybot via query param
    4. Track call for lead enrichment
    """
    # Create lead record
    lead_id = await create_lead_record(
        business_id, agent_id, recipient_phone_number, customer_name
    )
    
    # Initiate call with lead context
    call = twilio_client.calls.create(
        to=recipient_phone_number,
        from_=twilio_phone_number,
        url=f"{telephony_host}/twilio_connect?"
            f"bolna_host={bolna_host}&"
            f"agent_id={agent_id}&"
            f"lead_id={lead_id}",  # NEW
        record=True
    )
    
    return {"call_sid": call.sid, "lead_id": lead_id}

# NEW ENDPOINT: Handle call completion
@app.post('/webhook/call-ended')
async def handle_call_ended(call_data: dict):
    """
    1. Fetch call transcript from Twilio
    2. Extract lead information using LLM
    3. Update lead record
    4. Calculate lead quality score
    """
    lead_id = call_data.get('lead_id')
    call_sid = call_data.get('call_sid')
    
    # Get recording
    recording = await fetch_call_recording(call_sid)
    
    # Transcribe (if not already done)
    transcript = recording['transcript']
    
    # Extract lead info
    lead_info = await extract_lead_info(transcript, agent_config)
    
    # Update lead
    await update_lead_record(lead_id, {
        'transcript': transcript,
        'lead_fields': lead_info,
        'call_duration': call_data['duration'],
        'sentiment': calculate_sentiment(transcript)
    })
```

---

## Business Template Examples

### 1. **Dental Practice - Appointment Booking**
```json
{
  "industry": "dental",
  "system_prompt": "You are a friendly dental receptionist. Greet the caller warmly, ask for their name and check availability for appointments. Be professional and empathetic.",
  "greeting": "Hello! Welcome to [Practice Name]. How can we help you today?",
  "lead_fields": {
    "patient_name": "string",
    "phone": "string",
    "email": "string",
    "preferred_date": "date",
    "preferred_time": "time",
    "visit_reason": "string",
    "insurance": "string"
  },
  "voice_preference": "professional_female",
  "language": "en",
  "call_goal": "appointment_booking"
}
```

### 2. **Real Estate - Property Inquiry**
```json
{
  "industry": "real_estate",
  "system_prompt": "You are an enthusiastic real estate agent. Help customers learn about available properties, answer their questions, and collect contact information for follow-up.",
  "greeting": "Welcome! I'm calling about the beautiful property on [Address]. Can I ask what brings you to our community?",
  "lead_fields": {
    "buyer_name": "string",
    "budget_range": "string",
    "property_preference": "string",
    "timeline": "string",
    "location_preference": "array",
    "contact_phone": "string"
  },
  "voice_preference": "professional_male",
  "language": "en",
  "call_goal": "lead_qualification"
}
```

### 3. **Restaurant - Reservation & Feedback**
```json
{
  "industry": "restaurant",
  "system_prompt": "You are a warm and welcoming restaurant host. Help customers make reservations or provide feedback about their recent visit.",
  "greeting": "Hello! Thank you for calling [Restaurant Name]. How can I assist you today?",
  "lead_fields": {
    "customer_name": "string",
    "party_size": "number",
    "reservation_date": "date",
    "reservation_time": "time",
    "special_requirements": "text",
    "occasion": "string"
  },
  "voice_preference": "warmth_friendly",
  "language": "en",
  "call_goal": "reservation_booking"
}
```

---

## Multi-Language Support Strategy

### Language-Specific Configuration
```json
{
  "language_config": {
    "es": {
      "name": "Spanish",
      "transcriber": "deepgram_spanish",
      "synthesizer": "elevenlabs_spanish_voice",
      "prompts": "system_prompt_es",
      "timezone": "America/Mexico_City"
    },
    "fr": {
      "name": "French",
      "transcriber": "deepgram_french",
      "synthesizer": "elevenlabs_french_voice",
      "prompts": "system_prompt_fr",
      "timezone": "Europe/Paris"
    }
  }
}
```

### Implementation
1. Store prompts in multiple languages in Redis/DB
2. Allow auto-translation via Claude/GPT for unsupported languages
3. Use language-specific voices for better UX
4. Detect caller language and respond accordingly

---

## Lead Quality Scoring Algorithm

```
Lead Quality Score = Engagement * Response_Rate * Information_Completeness * Sentiment

Where:
- Engagement (0-1): % of call time where customer spoke
- Response_Rate (0-1): Quick responses to questions
- Information_Completeness (0-1): % of fields filled from conversation
- Sentiment (0-1): Positive sentiment analysis score

Hot Lead: Score > 0.7 + Positive Sentiment + Complete Info
Warm Lead: 0.5 < Score < 0.7
Cold Lead: Score < 0.5
```

---

## Directory Structure for New Components

```
bolna/
├── business_manager/  # NEW
│   ├── __init__.py
│   ├── business_manager.py
│   ├── agent_customization.py
│   ├── lead_manager.py
│   └── templates/
│       ├── dental.json
│       ├── real_estate.json
│       ├── restaurant.json
│       └── saas.json
│
├── lead_extraction/  # NEW
│   ├── __init__.py
│   ├── lead_extractor.py
│   └── sentiment_analyzer.py
│
└── webhooks/  # NEW
    ├── __init__.py
    └── twilio_webhooks.py

web_ui/  # NEW
├── public/
├── src/
│   ├── components/
│   │   ├── OnboardingWizard.jsx
│   │   ├── AgentTester.jsx
│   │   └── LeadDashboard.jsx
│   ├── pages/
│   ├── api/
│   └── utils/
├── package.json
└── .env.example
```

---

## Quick Start Steps for a Business

### For a Dental Practice:
1. **Sign Up**: Business name, email, location
2. **Select Template**: Choose "Dental - Appointment Booking"
3. **Customize**: Upload logo, adjust greeting message
4. **Add Twilio Credentials**: Account SID, Auth Token, Phone Number
5. **Test**: Make 1-2 test calls using UI
6. **Go Live**: Start receiving customer calls + leads

---

## Security Considerations

- [ ] API key rotation for each business
- [ ] Encrypted storage of personal data (GDPR/CCPA)
- [ ] Rate limiting on call endpoints
- [ ] Audit logs for all lead access
- [ ] IP whitelisting for webhook endpoints
- [ ] Encrypted Twilio credentials per business

---

## Success Metrics

- Number of businesses onboarded
- Calls initiated per business per week
- Lead quality distribution (hot/warm/cold)
- Average call duration
- Lead-to-customer conversion rate
- Customer satisfaction with agent quality
- System uptime and reliability

---

## Risks & Mitigation

| Risk | Mitigation |
|------|-----------|
| High latency in lead extraction | Use async processing, queue systems |
| Hallucinations in lead data extraction | Implement confidence scoring, human review |
| Twilio API limits | Implement rate limiting, queue system |
| Poor transcript quality | Fallback to manual entry, confidence threshold |
| Data privacy issues | Encryption, compliance checks, audit logs |

---

## Next Steps

1. **Immediate**: Create business management database schema
2. **Week 1-2**: Build backend API endpoints
3. **Week 3-4**: Create React dashboard UI
4. **Week 5**: Integrate Twilio enhancements
5. **Week 6**: Add lead extraction + scoring
6. **Week 7**: Multi-language support
7. **Week 8**: Testing & documentation

This roadmap enables businesses to deploy voice agents in **under 5 minutes** with minimal technical knowledge.
