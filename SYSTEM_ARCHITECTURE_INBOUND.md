# Butterflybot Inbound Call System - Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     COMPLETE BUTTERFLYBOT FLOW                         │
└─────────────────────────────────────────────────────────────────────────┘

                    ONBOARDING PHASE (One-time setup)
                    ═══════════════════════════════════

    ┌──────────────────────────────────────────────────────────────┐
    │              5-STEP WIZARD (OnboardingWizard.jsx)            │
    └──────────────────────────────────────────────────────────────┘
            
        STEP 1                  STEP 2                STEP 3
    ┌──────────────┐      ┌──────────────┐     ┌──────────────┐
    │   PROFILE    │ ───> │    PHONE     │ ──> │  DOCUMENTS   │
    ├──────────────┤      ├──────────────┤     ├──────────────┤
    │• Business    │      │• Phone input │     │• Multi-upload│
    │• Industry    │      │• Validation  │     │• 8 doc types │
    │• Location    │      │• Twilio #    │     │• PDF/Word/TXT│
    │• Languages   │      │• WhatsApp ✓  │     │• Training    │
    └──────────────┘      └──────────────┘     └──────────────┘
            │                    │                      │
            │                    ▼                      │
            │          ┌─────────────────────┐          │
            │          │ Phone Validation:   │          │
            │          ├─────────────────────┤          │
            │          │ 1. Parse(phone)     │          │
            │          │ 2. Validate format  │          │
            │          │ 3. Check WhatsApp   │          │
            │          │ 4. Provision Twilio │          │
            │          │ 5. Return new #     │          │
            │          └─────────────────────┘          │
            │                    │                      │
            │                    ▼                      │
            │          ┌─────────────────────┐          │
            │          │  DATABASE UPDATE:   │          │
            │          ├─────────────────────┤          │
            │          │ business_id: uuid   │          │
            │          │ twilio_number: NEW  │          │
            │          │ whatsapp_capable: ✓ │          │
            │          └─────────────────────┘          │
            │                    │                      │
            └────────────────────┼──────────────────────┘
                                 │
                                 ▼
        STEP 4                  STEP 5
    ┌──────────────┐      ┌──────────────┐
    │   AGENT      │ ───> │ INTEGRATION  │
    ├──────────────┤      ├──────────────┤
    │• Agent name  │      │• API keys    │
    │• Persona     │      │• Demo mode   │
    │• Tone        │      │• Optional    │
    └──────────────┘      └──────────────┘


             RUNTIME PHASE (Operational)
             ═════════════════════════════


    ┌──────────────────────────────────────────────────────────────┐
    │                  INCOMING CALL FLOW                          │
    └──────────────────────────────────────────────────────────────┘


    ┌────────────┐         (1)            ┌──────────────┐
    │  CUSTOMER  │ ══════════════════════> │    TWILIO    │
    │            │   Dials Twilio #       │   NETWORK    │
    │   +1-XXX   │         (2)            │              │
    └────────────┘ <══════════────════════│   Forwards   │
                   Ring tone, connection   │   webhook    │
                                           └──────────────┘
                                                  │
                                                  │ (3) POST /twilio/webhook
                                                  │
                                                  ▼
                    ┌──────────────────────────────────────┐
                    │  TWILIO WEBHOOK HANDLER              │
                    │  (inbound_call_handler.py)           │
                    ├──────────────────────────────────────┤
                    │ 1. Extract: From, To, CallSid        │
                    │ 2. Look up business by twilio_number │
                    │ 3. Get agent_id from config          │
                    │ 4. Create lead record (UUID)         │
                    │ 5. Store in Redis (temporary)        │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  REDIS STORAGE (temporary)           │
                    ├──────────────────────────────────────┤
                    │ lead:{lead_id}                       │
                    │ {                                    │
                    │   business_id: uuid,                 │
                    │   agent_id: uuid,                    │
                    │   phone: +1-9999,                    │
                    │   call_sid: CA...,                   │
                    │   status: active,                    │
                    │   start_time: 2024-02-13T19:00:00Z   │
                    │ }                                    │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  WEBSOCKET CONNECTION                │
                    │  ws://localhost:8000/chat/v1/{id}    │
                    │  ?lead_id=...                        │
                    │  ?business_id=...                    │
                    │  ?call_type=inbound                  │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  BUTTERFLYBOT AGENT                  │
                    ├──────────────────────────────────────┤
                    │ Speech recognition (Deepgram)        │
                    │         ↓                            │
                    │ "What's your hours?"                 │
                    │         ↓                            │
                    │ Query knowledge base (ChromaDB)      │
                    │         ↓                            │
                    │ Find: "Hours: Mon-Fri 10-6"          │
                    │         ↓                            │
                    │ LLM generates response (OpenAI)      │
                    │         ↓                            │
                    │ "We're open Mon-Fri 10am to 6pm"     │
                    │         ↓                            │
                    │ Text-to-speech (ElevenLabs)          │
                    │         ↓                            │
                    │ [Plays audio back to customer]       │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  RECORDING & TRANSCRIPTION           │
                    ├──────────────────────────────────────┤
                    │ Twilio auto-records call             │
                    │ On completion:                       │
                    │ POST /twilio/recording-complete      │
                    │       ↓                              │
                    │ Extract: RecordingUrl, RecordingSid  │
                    │       ↓                              │
                    │ Transcribe async:                    │
                    │ speech_to_text(recording_url)        │
                    │       ↓                              │
                    │ Sentiment analysis:                  │
                    │ sentiment(transcript)                │
                    │       ↓                              │
                    │ Post-processing...                   │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  DATABASE FINAL STORAGE              │
                    │  (inbound_leads table)               │
                    ├──────────────────────────────────────┤
                    │ INSERT INTO inbound_leads:           │
                    │ {                                    │
                    │   lead_id: uuid,                     │
                    │   business_id: uuid,                 │
                    │   agent_id: uuid,                    │
                    │   caller_phone: +1-9999,             │
                    │   call_duration: 272 sec,            │
                    │   transcript: "...",                 │
                    │   recording_url: "...",              │
                    │   sentiment: "positive",             │
                    │   topics: ["hours", "products"],     │
                    │   created_at: now,                   │
                    │   status: "completed"                │
                    │ }                                    │
                    └──────────────────────────────────────┘
                                  │
                                  ▼
                    ┌──────────────────────────────────────┐
                    │  ADMIN DASHBOARD (Next day)          │
                    ├──────────────────────────────────────┤
                    │  Incoming Leads:                     │
                    │  ┌──────────────────────────────┐    │
                    │  │ John Smith | +1(415)555-9999 │    │
                    │  │ Duration: 4:32                │    │
                    │  │ Sentiment: 😊 Positive        │    │
                    │  │ Topics: Pricing, Hours        │    │
                    │  │ [Play Recording]              │    │
                    │  │ [View Transcript]             │    │
                    │  │ [Mark High Quality]           │    │
                    │  │ [Add Notes]                   │    │
                    │  └──────────────────────────────┘    │
                    └──────────────────────────────────────┘


┌─────────────────────────────────────────────────────────────────────────┐
│                      COMPONENT ARCHITECTURE                            │
└─────────────────────────────────────────────────────────────────────────┘


FRONTEND LAYER
──────────────

  React Components
  ├── OnboardingWizard.jsx ⭐ (Main orchestrator)
  │   ├── Step1BusinessProfile.jsx (Profile)
  │   ├── Step2PhoneValidation.jsx ⭐ NEW (Phone validation UI)
  │   ├── Step3DocumentUpload.jsx ⭐ NEW (Document upload ui)
  │   ├── Step3AgentConfig.jsx (Agent configuration)
  │   └── Step4Integration.jsx (API keys)
  │
  └── Dashboard Components
      ├── LeadsTable.jsx (List all leads)
      ├── LeadDetail.jsx (Full lead view)
      ├── LeadAnalytics.jsx (Charts & metrics)
      └── ExportLeads.jsx (CSV export)


API/BACKEND LAYER
─────────────────

  FastAPI Routes
  ├── phone_validation_service.py ⭐ NEW
  │   ├── POST /api/business/validate-phone
  │   ├── GET /api/business/phone/{id}/info
  │   ├── PUT /api/business/phone/{id}/update-webhook
  │   └── POST /api/business/phone/{id}/test
  │
  ├── inbound_call_handler.py ⭐ NEW
  │   ├── POST /twilio/webhook
  │   ├── POST /twilio/webhook-gather
  │   ├── POST /twilio/recording-complete
  │   └── POST /twilio/call-status
  │
  └── existing_handlers.py
      ├── business_handler
      ├── knowledge_base_handler
      ├── agent_handler
      └── integration_handler


DATA LAYER
──────────

  PostgreSQL Tables
  ├── businesses (existing)
  ├── voice_agents (existing)
  ├── knowledge_base (existing)
  ├── business_phone_mappings ⭐ NEW
  └── inbound_leads ⭐ NEW

  Redis Cache
  ├── lead:{lead_id} (temporary during call)
  └── call:{call_sid} (call context)


EXTERNAL SERVICES
─────────────────

  Twilio
  ├── Incoming voice calls
  ├── Phone number provisioning
  ├── Call recording
  └── Webhook callbacks

  OpenAI/LLM
  ├── Agent response generation
  └── Context understanding

  Speech Recognition
  ├── Deepgram (speech-to-text)
  └── Transcription

  Text-to-Speech
  ├── ElevenLabs (voice synthesis)
  └── Natural sounding responses

  Knowledge Base
  ├── ChromaDB (embeddings)
  └── RAG retrieval


┌─────────────────────────────────────────────────────────────────────────┐
│                       DATA FLOW SUMMARY                                 │
└─────────────────────────────────────────────────────────────────────────┘

SETUP PHASE:
Business Profile Data
    ↓
Phone Number + Validation
    ↓
Documents Upload (Training)
    ↓
Agent Configuration
    ↓
Integration Keys (optional)
    ↓
Stored in: businesses, business_phone_mappings, knowledge_base


RUNTIME PHASE:
Incoming Call
    ↓
Twilio Webhook
    ↓
Business Lookup
    ↓
Agent Assignment
    ↓
WebSocket Connection
    ↓
Voice Processing (speech→text→LLM→speech)
    ↓
Recording + Transcription
    ↓
Stored in: inbound_leads


REVIEW PHASE:
Admin Views Dashboard
    ↓
Sees: All incoming calls as leads
    ↓
Details: Caller, duration, sentiment, transcript, recording
    ↓
Actions: Add notes, mark quality, export to CRM


┌─────────────────────────────────────────────────────────────────────────┐
│                    INTEGRATION CHECKLIST                                │
└─────────────────────────────────────────────────────────────────────────┘

API Server Updates:
☐ import phone_validation_service
☐ import inbound_call_handler
☐ app.include_router(phone_router)
☐ app.include_router(inbound_router)

Database Setup:
☐ CREATE TABLE business_phone_mappings
☐ CREATE TABLE inbound_leads
☐ CREATE INDICES on twilio_number, business_id
☐ Add foreign keys to businesses and voice_agents

Python Dependencies:
☐ pip install phonenumbers
☐ pip install twilio  (ensure >= 9.0)
☐ Verify redis installed
☐ Verify fastapi installed

Configuration:
☐ Set TWILIO_ACCOUNT_SID env var
☐ Set TWILIO_AUTH_TOKEN env var
☐ Set BOLNA_HOST env var
☐ Set TELEPHONY_HOST env var
☐ Configure database connection string

Twilio Setup:
☐ Create Twilio account
☐ Get Account SID and Auth Token
☐ Whitelist webhook URLs

Testing:
☐ Test phone validation with demo mode
☐ Test Twilio provisioning
☐ Make test call to provisioned number
☐ Verify call routes to agent
☐ Check recording is saved
☐ Verify lead appears in dashboard
☐ Test with multiple calls
☐ Test transcript accuracy
☐ Test sentiment detection

Deployment:
☐ Deploy updated API server
☐ Run database migrations
☐ Test in production environment
☐ Monitor webhook logs
☐ Configure backup recording storage
