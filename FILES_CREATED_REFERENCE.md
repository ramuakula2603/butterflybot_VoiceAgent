# Butterflybot Inbound System - Files Created & Reference

## 📁 File Inventory

### **Frontend Components** (React JSX)

#### 1. Step2PhoneValidation.jsx
**Purpose**: Phone number validation and Twilio provisioning UI component  
**Location**: `frontend/components/onboarding/` or `src/components/`  
**Size**: ~250 lines  
**Imports**: React, axios for API calls  
**Key Functions**:
- `handlePhoneChange()` - Validates format as user types
- `handleValidatePhone()` - Calls backend validation endpoint
- `handleContinue()` - Advances to next step

**State Variables**:
```javascript
const [phoneNumber, setPhoneNumber] = useState('')
const [validationStatus, setValidationStatus] = useState(null) // null, 'validating', 'success', 'error'
const [twilioNumber, setTwilioNumber] = useState(null)
const [whatsappNumber, setWhatsappNumber] = useState(null)
const [errors, setErrors] = useState({})
```

**Key Constants**:
```javascript
const COUNTRY_WHATSAPP = {
  'US': { code: '+1', whatsapp_example: '+1 (555) 123-4567', description: 'United States' },
  'CA': { code: '+1', whatsapp_example: '+1 (416) 555-0123', description: 'Canada' },
  // ... 8 more countries
}
```

**API Endpoint Called**:
```
POST /api/business/validate-phone
Input: { phone_number, country, business_name }
Output: { twilio_number, whatsapp_capable, message, is_valid }
```

---

#### 2. Step3DocumentUpload.jsx
**Purpose**: Multi-file document upload for agent training  
**Location**: `frontend/components/onboarding/` or `src/components/`  
**Size**: ~350 lines  
**Imports**: React, axios, react-icons  
**Key Functions**:
- `handleDragEnter/Over/Leave()` - Drag-drop UI feedback
- `handleFileDrop()` - Process dropped files
- `handleFileSelect()` - Process selected files
- `updateDocumentType()` - Change file document type
- `removeDocument()` - Delete file before upload
- `handleUpload()` - Upload all files
- `handleSkip()` - Skip document upload

**State Variables**:
```javascript
const [documents, setDocuments] = useState([]) // Array of {id, name, file, type, description, status}
const [uploading, setUploading] = useState(false)
const [uploadProgress, setUploadProgress] = useState({}) // {doc_id: percentage}
const [errors, setErrors] = useState({})
```

**Key Constants**:
```javascript
const DOCUMENT_TYPES = [
  { value: 'faq', label: 'FAQ', description: 'Frequently Asked Questions' },
  { value: 'policies', label: 'Policies', description: 'Company Policies' },
  { value: 'products', label: 'Products', description: 'Product Information' },
  { value: 'prices', label: 'Pricing', description: 'Pricing Information' },
  { value: 'handbooks', label: 'Handbooks', description: 'Employee/Operations Handbooks' },
  { value: 'training', label: 'Training', description: 'Training Materials' },
  { value: 'compliance', label: 'Compliance', description: 'Compliance & Legal' },
  { value: 'other', label: 'Other', description: 'Other Documents' }
]

const ACCEPTED_FILE_TYPES = ['.pdf', '.txt', '.docx', '.md']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
```

**API Endpoint Called**:
```
POST /api/knowledge-base/upload
FormData {
  file: File,
  document_type: string,
  description: string,
  business_id: uuid
}
Output: { success, document_id, file_size, document_type }
```

---

#### 3. OnboardingWizard.jsx (Updated)
**Purpose**: Main orchestrator for 5-step onboarding flow  
**Location**: `frontend/components/onboarding/` or `src/components/`  
**Size**: ~250 lines (updated from previous 4-step version)  
**Key Functions**:
- `handleStepData()` - Merges step data and advances
- `handleBack()` - Goes to previous step
- `handleComplete()` - Saves business (demo or production)
- `renderStepComponent()` - Renders current step UI

**State Variables**:
```javascript
const [currentStep, setCurrentStep] = useState(1)
const [demoMode, setDemoMode] = useState(true)
const [formData, setFormData] = useState({
  // Step 1
  business_name: '',
  industry: '',
  country: '',
  state: '',
  city: '',
  zip_code: '',
  timezone: '',
  languages: [],
  // Step 2 (NEW)
  phone_number: '',
  twilio_number: '',
  whatsapp_capable: false,
  // Step 3 (NEW)
  documents: [],
  // Step 4
  agent_name: '',
  agent_persona: '',
  agent_tone: '',
  // Step 5
  apiKeys: {}
})
```

**Step Order**:
```
1. Step1BusinessProfile - Business info & location
2. Step2PhoneValidation ⭐ NEW - Phone + Twilio provisioning
3. Step3DocumentUpload ⭐ NEW - Document training
4. Step3AgentConfig - Agent personality (renamed from Step4)
5. Step4Integration - API keys (renamed from Step5)
```

---

### **Backend Services** (Python)

#### 4. phone_validation_service.py
**Purpose**: Phone validation and Twilio number provisioning backend service  
**Location**: `bolna/phone_validation/` or `backend/services/`  
**Size**: ~300 lines  
**Framework**: FastAPI  
**Key Endpoints**:

**POST /api/business/validate-phone**
```python
@app.post("/api/business/validate-phone")
async def validate_phone(request: PhoneValidationRequest):
    """
    Validates phone number and provisions Twilio number
    
    Input:
    - phone_number: str (e.g., "+1 (555) 123-4567")
    - country: str (e.g., "US", "CA", "UK")
    - business_name: str
    
    Output:
    {
      twilio_number: str,
      whatsapp_capable: bool,
      message: str,
      is_valid: bool
    }
    """
```

**GET /api/business/phone/{business_id}/info**
```python
@app.get("/api/business/phone/{business_id}/info")
async def get_phone_info(business_id: str):
    """
    Retrieves phone configuration for a business
    
    Output:
    {
      twilio_number: str,
      business_phone: str,
      whatsapp_capable: bool,
      status: str ('active', 'inactive', 'pending')
    }
    """
```

**PUT /api/business/phone/{business_id}/update-webhook**
```python
@app.put("/api/business/phone/{business_id}/update-webhook")
async def update_phone_webhook(business_id: str, webhook_url: str):
    """
    Updates the incoming call webhook URL in Twilio
    """
```

**POST /api/business/phone/{business_id}/test**
```python
@app.post("/api/business/phone/{business_id}/test")
async def test_phone_number(business_id: str):
    """
    Makes a test call to the phone number to verify it works
    """
```

**Key Helper Functions**:
```python
def provision_twilio_number(country: str, business_name: str) -> str:
    """
    Provisions a new Twilio number for the business
    
    Logic:
    1. Get area codes for country
    2. Loop through area codes
    3. Check available numbers
    4. Create incoming phone number
    5. Configure voice webhook
    6. Return phone number
    """

def get_phone_info(business_id: str) -> dict:
    """
    Retrieves phone config from database (stub - implement database query)
    """

def update_phone_webhook(business_id: str, webhook_url: str):
    """
    Updates webhook in Twilio for incoming calls
    """
```

**Key Constants**:
```python
AREA_CODES_BY_COUNTRY = {
    'US': ['201', '646', '212', '415', '510', '650', '408', '503'],
    'CA': ['416', '647', '905', '613', '780', '403'],
    'UK': ['20', '121', '161', '113'],
    # ... 5 more countries
}

WHATSAPP_SUPPORTED_COUNTRIES = [
    'US', 'CA', 'UK', 'AU', 'IN', 'DE', 'FR', 
    'JP', 'SG', 'NZ', 'BR', 'MX', 'ZA', 'NG', 
    'PK', 'BD', 'ID', 'PH', 'TH', 'MY'
]
```

**Pydantic Models**:
```python
class PhoneValidationRequest(BaseModel):
    phone_number: str
    country: str
    business_name: str

class PhoneValidationResponse(BaseModel):
    twilio_number: str
    whatsapp_capable: bool
    message: str
    is_valid: bool
```

**Dependencies**:
```python
import phonenumbers
from twilio.rest import Client
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
```

---

#### 5. inbound_call_handler.py
**Purpose**: Handles incoming call webhooks and routes to agents  
**Location**: `bolna/inbound/` or `backend/phone/`  
**Size**: ~400 lines  
**Framework**: FastAPI  
**Key Endpoints**:

**POST /twilio/webhook** (Main handler)
```python
@app.post("/twilio/webhook")
async def handle_incoming_call(request: Request):
    """
    Main webhook for incoming Twilio calls
    
    Twilio sends:
    - From: Caller phone number
    - To: Twilio number being called
    - CallSid: Unique call ID
    - CallStatus: current status
    
    Process:
    1. Extract call details
    2. Look up business by Twilio number
    3. Create lead record
    4. Connect to agent WebSocket
    5. Enable call recording
    6. Return TwiML response
    
    Output: TwiML XML response
    """
```

**POST /twilio/recording-complete**
```python
@app.post("/twilio/recording-complete")
async def handle_recording_complete(request: Request):
    """
    Called when Twilio finishes recording a call
    
    Receives:
    - CallSid: Call identifier
    - RecordingSid: Recording identifier
    - RecordingUrl: URL to the recording file
    
    Process:
    1. Look up lead by CallSid
    2. Get recording details
    3. Update lead with recording_url and recording_sid
    4. Trigger transcription async task
    5. Move lead from Redis to database
    
    Output: { status: 'success' }
    """
```

**POST /twilio/call-status**
```python
@app.post("/twilio/call-status")
async def handle_call_status(request: Request):
    """
    Called when call status changes
    
    Receives:
    - CallSid
    - CallStatus: 'completed', 'failed', 'no-answer', 'busy'
    - CallDuration: duration in seconds
    
    Process:
    1. Look up lead
    2. Update call_status and duration
    3. Save to database
    
    Output: { status: 'ok' }
    """
```

**POST /twilio/webhook-gather** (Optional)
```python
@app.post("/twilio/webhook-gather")
async def handle_gather_response(request: Request):
    """
    Optional: Handles IVR digit selections
    
    If business has multiple agents:
    - Press 1 for Sales
    - Press 2 for Support
    - Press 3 for Billing
    
    Routes call to selected agent
    """
```

**Key Helper Functions**:
```python
def get_business_by_twilio_number(twilio_number: str) -> dict:
    """
    Looks up business by Twilio number (IMPLEMENT DATABASE QUERY)
    
    Returns: { business_id, agent_id, agent_name }
    """

def create_lead_record(lead_data: dict) -> str:
    """
    Creates lead record in Redis temporarily
    
    lead_data = {
        lead_id: uuid,
        business_id: uuid,
        agent_id: uuid,
        phone_number: string,
        call_sid: string,
        status: 'active',
        start_time: timestamp,
        transcript: '',
        sentiment: 'neutral',
        topics: []
    }
    
    Returns: lead_id
    """

def save_lead_to_database(lead_data: dict):
    """
    Saves lead data from Redis to PostgreSQL (async)
    """

async def transcribe_recording(recording_url: str) -> str:
    """
    Transcribes the recording using Deepgram/OpenAI
    """
```

**WebSocket Connection Pattern**:
```python
# Built WebSocket URL for agent:
ws_url = f"ws://localhost:8000/chat/v1/{agent_id}?lead_id={lead_id}&business_id={business_id}&call_type=inbound&caller_phone={from_number}"

# Passed to Twilio:
response = VoiceResponse()
response.connect.stream(url=ws_url)
response.record(recording_status_callback='/twilio/recording-complete', method='POST')
```

**Dependencies**:
```python
from twilio.twiml.voice_response import VoiceResponse, Connect
from twilio.rest import Client
from fastapi import APIRouter, Request
import redis
import json
import uuid
```

---

### **Database Schemas** (SQL)

#### 6. business_phone_mappings (Table)
**Purpose**: Maps business phone to Twilio provisioned number and agent  
**Location**: PostgreSQL database  

**Columns**:
```sql
CREATE TABLE business_phone_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    agent_id UUID NOT NULL REFERENCES voice_agents(id),
    business_phone_number VARCHAR(20) NOT NULL,
    twilio_phone_number VARCHAR(20) NOT NULL UNIQUE,
    whatsapp_capable BOOLEAN DEFAULT true,
    phone_status VARCHAR(20) DEFAULT 'active', -- pending, verified, active, inactive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_business_phone_twilio_number ON business_phone_mappings(twilio_phone_number);
CREATE INDEX idx_business_phone_business_id ON business_phone_mappings(business_id);
```

**Usage Example**:
```sql
-- Insert when phone is validated
INSERT INTO business_phone_mappings (
    business_id, agent_id, business_phone_number, 
    twilio_phone_number, whatsapp_capable
) VALUES (
    'uuid-123', 'uuid-456', '+1(415)555-0123',
    '+1(408)555-9999', true
);

-- Look up business by Twilio number (fast lookup for incoming calls)
SELECT business_id, agent_id 
FROM business_phone_mappings 
WHERE twilio_phone_number = '+1(408)555-9999';
```

---

#### 7. inbound_leads (Table)
**Purpose**: Stores all incoming call data for dashboard  
**Location**: PostgreSQL database  

**Columns**:
```sql
CREATE TABLE inbound_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL REFERENCES businesses(id),
    agent_id UUID NOT NULL REFERENCES voice_agents(id),
    call_type VARCHAR(20) NOT NULL, -- 'inbound', 'outbound'
    caller_phone_number VARCHAR(20) NOT NULL,
    caller_name VARCHAR(255),
    twilio_call_sid VARCHAR(100) NOT NULL UNIQUE,
    call_status VARCHAR(20) NOT NULL DEFAULT 'active', -- active, completed, failed, no-answer, busy
    call_duration_seconds INTEGER DEFAULT 0,
    transcript TEXT,
    recording_url TEXT,
    recording_sid VARCHAR(100),
    sentiment VARCHAR(20), -- positive, neutral, negative
    topics TEXT[], -- array of topics discussed
    follow_up_needed BOOLEAN DEFAULT false,
    lead_quality VARCHAR(20), -- high, medium, low
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_inbound_leads_status (business_id, call_status),
    INDEX idx_inbound_leads_created (business_id, created_at DESC)
);
```

**Usage Example**:
```sql
-- Insert lead after call completes
INSERT INTO inbound_leads (
    business_id, agent_id, call_type, caller_phone_number,
    twilio_call_sid, call_status, call_duration_seconds,
    transcript, recording_url, sentiment, topics
) VALUES (
    'uuid-123', 'uuid-456', 'inbound', '+1(415)555-9999',
    'CA...', 'completed', 272,
    'Customer: How much?...', 'https://...mp3',
    'positive', ARRAY['pricing', 'hours']
);

-- Get all leads for dashboard
SELECT * FROM inbound_leads 
WHERE business_id = 'uuid-123' 
ORDER BY created_at DESC 
LIMIT 50;

-- Get positive sentiment leads
SELECT * FROM inbound_leads 
WHERE business_id = 'uuid-123' 
AND sentiment = 'positive' 
ORDER BY created_at DESC;
```

---

### **Documentation Files**

#### 8. INBOUND_PHONE_SETUP_GUIDE.md
**Purpose**: Comprehensive setup and implementation guide  
**Size**: ~500 lines  
**Contents**:
- System architecture diagram
- SQL schema reference
- Environment variable configuration
- Step-by-step setup instructions
- Onboarding flow explanation
- Incoming call flow (12 steps)
- Dashboard features
- API documentation
- Demo mode usage
- Troubleshooting
- Implementation checklist

---

#### 9. IMPLEMENTATION_COMPLETE_INBOUND_CALLS.md
**Purpose**: Complete feature summary with examples  
**Size**: ~400 lines  
**Contents**:
- What was built overview
- Complete user journey example
- Feature checklist
- API usage examples
- Deployment checklist
- Success criteria

---

#### 10. SYSTEM_ARCHITECTURE_INBOUND.md
**Purpose**: Visual architecture diagrams and component relationships  
**Size**: ~400 lines  
**Contents**:
- System overview diagram
- Complete flow walkthrough (ASCII art)
- Component architecture
- Data flow summary
- Integration checklist

---

#### 11. FILES_CREATED_REFERENCE.md (This file)
**Purpose**: Complete inventory and reference guide  
**Location**: Root directory  
**Size**: ~600 lines  

---

## 🔗 Integration Checklist

### **Where To Add Components**

1. **Frontend Components** (Copy to React project):
   ```
   src/components/onboarding/
   ├── Step1BusinessProfile.jsx (existing)
   ├── Step2PhoneValidation.jsx ← ADD
   ├── Step3DocumentUpload.jsx ← ADD
   ├── Step3AgentConfig.jsx (existing, may rename)
   ├── Step4Integration.jsx (existing, may rename)
   └── OnboardingWizard.jsx ← UPDATE
   ```

2. **Backend Services** (Copy to Python backend):
   ```
   bolna/
   ├── phone_validation.py ← ADD (new module or add to existing)
   ├── inbound_call_handler.py ← ADD (new module or add to existing)
   └── [Main API server file]
       - Import: from phone_validation_service import router
       - Import: from inbound_call_handler import router
       - Include: app.include_router(phone_router)
       - Include: app.include_router(inbound_router)
   ```

3. **Database**:
   ```
   PostgreSQL
   ├── Run: CREATE TABLE business_phone_mappings (...)
   ├── Run: CREATE TABLE inbound_leads (...)
   └── Create indices
   ```

### **Environment Variables To Set**

```bash
# Twilio Credentials
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token

# Server Configuration
BOLNA_HOST=localhost:8000  # or your production URL
TELEPHONY_HOST=localhost:5000  # Twilio webhook base

# Database
DATABASE_URL=postgresql://user:pass@localhost/bolna

# Redis (for temporary lead storage)
REDIS_URL=redis://localhost:6379/0
```

### **Python Dependencies To Install**

```bash
pip install phonenumbers
pip install twilio>=9.0
# Ensure these are already installed:
# - fastapi
# - pydantic
# - redis
# - psycopg2-binary (for PostgreSQL)
```

---

## 📊 Summary of Changes

| Component | Type | Status | Lines | Purpose |
|-----------|------|--------|-------|---------|
| Step2PhoneValidation.jsx | Frontend | ✅ NEW | 250 | Phone validation UI |
| Step3DocumentUpload.jsx | Frontend | ✅ NEW | 350 | Document upload UI |
| OnboardingWizard.jsx | Frontend | ✅ UPDATED | 250 | 5-step orchestrator |
| phone_validation_service.py | Backend | ✅ NEW | 300 | Phone validation service |
| inbound_call_handler.py | Backend | ✅ NEW | 400 | Incoming call handler |
| business_phone_mappings | Database | ✅ NEW | 20 | Phone mapping table |
| inbound_leads | Database | ✅ NEW | 25 | Leads tracking table |
| Documentation | Docs | ✅ NEW | 1500+ | Guides & reference |

**Total New Code**: ~2000+ lines across 7 implementation files + 1500+ lines of documentation

---

## ✅ Success Criteria

Your implementation is complete when:

1. ✅ All files copied to correct locations
2. ✅ Dependencies installed (`pip install phonenumbers`)
3. ✅ Database tables created
4. ✅ API server includes new routers
5. ✅ Phone validation endpoint works
6. ✅ Twilio number successfully provisioned
7. ✅ Incoming call routes to agent
8. ✅ Call recorded and transcribed
9. ✅ Lead appears in dashboard
10. ✅ Admin can view transcript + recording

---

## 🚀 Next Steps

1. **Review** all files in this reference
2. **Copy** frontend components to your React project
3. **Copy** backend services to your Python project
4. **Create** database tables (run SQL schemas)
5. **Update** main API server with new routers
6. **Install** phonenumbers dependency
7. **Set** environment variables
8. **Test** with demo mode first
9. **Configure** Twilio account
10. **Test** with real phone calls

---

## 📞 Key Endpoints Summary

```
Frontend API Calls:
POST /api/business/validate-phone
  → Validates phone, provisions Twilio #

POST /api/knowledge-base/upload
  → Uploads documents for training

POST /api/business/create
  → Creates business with all config

GET /api/business/{id}/leads
  → Gets all leads for dashboard


Twilio Webhooks:
POST /twilio/webhook
  → Incoming call handler

POST /twilio/recording-complete
  → Recording completion

POST /twilio/call-status
  → Call status updates
```

---

## 📖 Documentation Files Included

1. **INBOUND_PHONE_SETUP_GUIDE.md** - Full setup instructions (500+ lines)
2. **SYSTEM_ARCHITECTURE_INBOUND.md** - Visual architecture (400+ lines)
3. **IMPLEMENTATION_COMPLETE_INBOUND_CALLS.md** - Feature summary (400+ lines)
4. **FILES_CREATED_REFERENCE.md** - This inventory file (600+ lines)

Total documentation: **1900+ lines** with ASCII diagrams, database schemas, examples, checklists
