# Inbound Call & Phone Validation System - Setup Guide

## 🎯 Overview

This system enables businesses to:
1. **Add their business phone number** with validation
2. **Get a unique Twilio number** for receiving calls
3. **Configure voice agents** trained on business documents
4. **Receive incoming calls** routed to the trained agent
5. **Track all leads and inquiries** in the dashboard

---

## 📊 System Architecture

```
Customer calls Twilio number
         ↓
Inbound Call Handler receives call
         ↓
Lookup business & agent by phone number
         ↓
Create lead record
         ↓
Route to Butterflybot voice agent via WebSocket
         ↓
Agent answers questions using trained documents
         ↓
Call recorded, transcribed, lead saved
         ↓
Admin sees in dashboard:
- Caller info
- What they asked
- Agent's responses
- Call duration & sentiment
```

---

## 🔧 Setup Instructions

### Step 1: Database Schema

Add these tables to your database:

```sql
-- Store business phone configurations
CREATE TABLE business_phone_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(business_id),
    agent_id UUID NOT NULL REFERENCES voice_agents(agent_id),
    business_phone_number VARCHAR(20),              -- Customer's existing number
    twilio_phone_number VARCHAR(20) UNIQUE,        -- Generated Twilio number
    whatsapp_capable BOOLEAN DEFAULT FALSE,
    phone_status VARCHAR(50) DEFAULT 'pending',    -- pending, verified, active, inactive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(business_id, agent_id)
);

-- Store incoming call leads
CREATE TABLE inbound_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(business_id),
    agent_id UUID NOT NULL REFERENCES voice_agents(agent_id),
    caller_phone_number VARCHAR(20),
    caller_name VARCHAR(255),
    twilio_call_sid VARCHAR(100) UNIQUE,
    call_type VARCHAR(50) DEFAULT 'inbound',       -- inbound, outbound
    call_status VARCHAR(50) DEFAULT 'active',      -- active, completed, failed, no-answer
    call_duration_seconds INT DEFAULT 0,
    transcript TEXT,
    recording_url TEXT,
    recording_sid VARCHAR(100),
    sentiment VARCHAR(50),                          -- positive, neutral, negative
    topics TEXT[],                                  -- Array of topics discussed
    follow_up_needed BOOLEAN DEFAULT FALSE,
    lead_quality VARCHAR(50),                       -- high, medium, low
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast lookups
CREATE INDEX idx_business_phone_twilio ON business_phone_mappings(twilio_phone_number);
CREATE INDEX idx_inbound_leads_status ON inbound_leads(business_id, call_status);
```

### Step 2: Environment Variables

Add to your `.env`:

```bash
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_PHONE=+1XXXXXXXXXX  # Your Twilio master number

# Server URLs
BOLNA_HOST=ws://localhost:8000          # Butterflybot WebSocket
TELEPHONY_HOST=http://localhost:8001    # This server's public URL
SERVER_URL=http://localhost:8001

# Phone Validation
PHONENUMBERS_LIBRARY=phonenumbers
```

### Step 3: Install Dependencies

```bash
pip install phonenumbers twilio
```

### Step 4: Update Main API Server

In `twilio_business_api_server.py`, add:

```python
from phone_validation_service import router as phone_router
from inbound_call_handler import router as inbound_router

# Include routers
app.include_router(phone_router)
app.include_router(inbound_router)
```

### Step 5: Update Onboarding Workflow

In `OnboardingWizard.jsx`, update the steps order:

```javascript
// New step order:
1. Step1BusinessProfile    // Business info + location
2. Step2PhoneValidation    // Phone number + Twilio provisioning
3. Step3DocumentUpload     // Training documents
4. Step4AgentConfig        // Agent name/persona
5. Step5Integration        // API keys (optional for incoming calls)
```

---

## 📱 Onboarding Flow Explained

### Step 1: Business Profile
- Business name, industry, location
- Contact email, country, state, city
- Languages supported

### Step 2: Phone Number Validation ⭐ NEW
- Enter business phone number
- System validates number format using `phonenumbers` library
- Tests if number supports WhatsApp in their country
- **Provisions unique Twilio number automatically**
- Shows: ✅ Twilio number + WhatsApp capability

### Step 3: Document Upload ⭐ NEW
- Upload PDFs, Word docs, FAQs, policies, price lists
- Categorize documents (FAQ, Policies, Products, Prices, etc.)
- Agent learns from these documents to answer calls

### Step 4: Agent Configuration
- Agent name (e.g., "Sarah - Customer Support")
- Agent persona/tone (professional, friendly, etc.)
- Response style preferences

### Step 5: Integration (Optional)
- Only needed for outbound calls
- Configure Twilio, Deepgram, ElevenLabs keys
- Demo mode available for testing

---

## 🔄 Incoming Call Flow

### 1. Customer Calls Twilio Number

```
Customer dials: +1 (555) 123-4567 (Twilio number assigned to business)
```

### 2. Twilio Routes to Webhook

```
POST /twilio/webhook
  From: +1XXXXXXXXXX (caller)
  To: +1 (555) 123-4567 (Twilio number)
  CallSid: CA1234567890abcdef
  CallStatus: ringing
```

### 3. System Identifies Business

```python
# Look up business by Twilio number
SELECT business_id, agent_id 
FROM business_phone_mappings 
WHERE twilio_phone_number = '+1 (555) 123-4567'
```

### 4. Create Lead Record

```python
lead = {
    'lead_id': UUID(),
    'business_id': 'business_123',
    'agent_id': 'agent_456',
    'caller_phone': '+1XXXXXXXXXX',
    'call_type': 'inbound',
    'status': 'active',
    'call_sid': 'CA1234567890abcdef'
}
```

### 5. Connect to Voice Agent

```python
websocket_url = "ws://localhost:8000/chat/v1/agent_456?lead_id=lead_123&business_id=business_123"

# Butterflybot receives connection and:
# 1. Loads agent configuration
# 2. Loads trained documents from knowledge base
# 3. Starts conversation
# 4. Uses agent's voice to greet caller
```

### 6. Agent Answers Questions

Agent is trained on:
- FAQs from uploaded documents
- Business policies
- Product/service information
- Pricing
- Procedures

If customer asks "What are your hours?", agent answers based on document knowledge.

### 7. Call Recorded & Transcribed

```python
# Twilio records the call
# On completion, callback triggers:
/twilio/recording-complete
  - Extracts recording URL
  - Triggers transcription
  - Saves to inbound_leads table
```

### 8. Lead Appears in Dashboard

Admin sees:
```
Incoming Leads
├── John Smith called from +1 (555) 789-1234
│   ├── Duration: 3:45 minutes
│   ├── Sentiment: positive
│   ├── Topic: "Hours of operation"
│   ├── Transcript: [Full conversation]
│   ├── Recording: [Play button]
│   └── Follow-up: Not needed
│
└── Sarah Johnson called from +1 (555) 456-7890
    ├── Duration: 1:12 minutes
    ├── Sentiment: neutral
    ├── Topic: "Product pricing"
    └── Follow-up: Mark as high-quality lead
```

---

## 📊 Dashboard Features

### Lead Management
- List all inbound calls
- Filter by date range, sentiment, topic
- Search by caller phone number
- Mark as follow-up needed
- Add manual notes

### Analytics
- Total calls this month
- Average call duration
- Sentiment distribution (positive/neutral/negative)
- Topics discussed (auto-extracted)
- Lead quality breakdown
- Call completion rate

### Audio Playback
- Play call recording
- View full transcript
- Download recording

### Export
- Export leads to CSV
- Export with transcripts
- Track converted leads

---

## 🛠️ API Endpoints

### Phone Validation

**POST /api/business/validate-phone**
```json
{
  "phone_number": "+1 (555) 123-4567",
  "country": "US",
  "business_name": "Acme Corp"
}
```

Response:
```json
{
  "twilio_number": "+1 (555) 987-6543",
  "whatsapp_capable": true,
  "message": "✅ Successfully validated...",
  "is_valid": true
}
```

**GET /api/business/phone/{business_id}/info**

Returns phone configuration for the business.

**PUT /api/business/phone/{business_id}/update-webhook**

Updates the webhook URL when agent is configured.

### Incoming Call Webhooks

**POST /twilio/webhook**

Main webhook for incoming calls.

**POST /twilio/recording-complete**

Called when recording finishes.

**POST /twilio/call-status**

Called for call status updates.

---

## 🚀 Demo Mode

For testing without real Twilio numbers:

```javascript
// In Step 2 Phone Validation
if (demoMode) {
  setTwilioNumber("+1 (202) 555-0123");  // Mock number
  setWhatsappNumber("+1 (202) 555-0123");
}
```

---

## ✅ Implementation Checklist

- [ ] Install phonenumbers library
- [ ] Add database tables
- [ ] Configure Twilio credentials
- [ ] Create phone_validation_service.py
- [ ] Create inbound_call_handler.py
- [ ] Update main API server
- [ ] Create Step2PhoneValidation.jsx component
- [ ] Create Step3DocumentUpload.jsx component
- [ ] Update OnboardingWizard routing
- [ ] Add endpoint for lead dashboard
- [ ] Test with demo mode
- [ ] Test with real Twilio account
- [ ] Update documentation

---

## 🐛 Troubleshooting

**Q: Twilio number provisioning fails**
```
A: Check if you have sufficient Twilio account balance and that 
   the area code is available in that region.
```

**Q: Calls not routing to agent**
```
A: Verify:
   - business_phone_mappings record exists
   - WebSocket URL is correct
   - Butterflybot server is running
   - Agent ID is valid
```

**Q: Recording not saved**
```
A: Check /twilio/recording-complete is accessible from internet
   and inbound_leads table exists with correct schema.
```

---

## 📞 Next Steps

1. Complete setup above
2. Test with demo mode
3. Provision real Twilio number
4. Configure business phone number
5. Upload training documents
6. Make test call
7. Review lead in dashboard
8. Enable for other businesses

---

## 🎉 You're Ready!

Your business voice agent now:
- ✅ Receives incoming calls
- ✅ Answers based on trained documents
- ✅ Records all conversations
- ✅ Tracks leads in dashboard
- ✅ Supports WhatsApp in many countries
- ✅ Shows sentiment and topics automatically

Customers call once, get instant answers, and all leads are tracked for follow-up!
