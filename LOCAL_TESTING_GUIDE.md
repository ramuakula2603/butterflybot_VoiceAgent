# 🧪 Local Testing Guide - Complete Setup Instructions

## Overview
This guide walks you through testing the entire Butterflybot Voice Agent system on your local Windows machine, from installation to making your first test call.

---

## 📋 Prerequisites Checklist

Before starting, ensure you have:

- [ ] **Windows 10/11** with PowerShell
- [ ] **Python 3.8+** installed ([Download](https://www.python.org/downloads/))
- [ ] **Node.js 16+** installed ([Download](https://nodejs.org/))
- [ ] **Docker Desktop** installed ([Download](https://www.docker.com/products/docker-desktop/))
- [ ] **Git** (optional, for cloning)

### API Keys Required:

- [ ] **Twilio Account** ([Sign up free](https://www.twilio.com/try-twilio))
  - Account SID
  -Auth Token
  - Phone Number (get free trial number)
  
- [ ] **OpenAI API Key** ([Get key](https://platform.openai.com/api-keys))
  - For LLM responses and embeddings
  
- [ ] **Deepgram API Key** ([Get key](https://deepgram.com/))
  - For speech-to-text (free $200 credit)
  
- [ ] **ElevenLabs API Key** ([Get key](https://elevenlabs.io/))
  - For text-to-speech (free tier available)

---

## 🚀 Step-by-Step Local Setup

### Step 1: Install Knowledge Base Dependencies (5 min)

```powershell
# Navigate to project folder
cd c:\Users\ramua\bolna-master

# Install Python dependencies for knowledge base
python install_knowledge_base.py

# This will install:
# - pdfplumber (PDF text extraction)
# - python-docx (Word document processing)
# - chromadb (vector database)
# - openai (embeddings generation)
```

**Expected Output:**
```
==========================================================
Installing Knowledge Base Dependencies
==========================================================
Installing pdfplumber==0.10.3...
✅ pdfplumber==0.10.3 installed successfully
Installing python-docx==1.1.0...
✅ python-docx==1.1.0 installed successfully
Installing pypdf2==3.0.1...
✅ pypdf2==3.0.1 installed successfully
Installing chromadb==0.4.22...
✅ chromadb==0.4.22 installed successfully
Installing openai>=1.10.0...
✅ openai>=1.10.0 installed successfully
==========================================================
✅ All Knowledge Base dependencies installed!
==========================================================
```

### Step 2: Configure Environment Variables (3 min)

Create a `.env` file in the project root:

```powershell
cd c:\Users\ramua\bolna-master

# Create .env file
@"
# Twilio Configuration
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# OpenAI Configuration
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Deepgram Configuration (Speech-to-Text)
DEEPGRAM_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# ElevenLabs Configuration (Text-to-Speech)
ELEVENLABS_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Redis Configuration
REDIS_URL=redis://localhost:6379

# Server Configuration
BOLNA_SERVER_PORT=8000
TWILIO_API_PORT=8001
"@ | Out-File -FilePath .env -Encoding UTF8
```

**Edit the `.env` file** and replace placeholder values with your actual API keys.

### Step 3: Start Redis (Docker) (2 min)

```powershell
# Start Redis container
docker run -d --name bolna-redis -p 6379:6379 redis:latest

# Verify Redis is running
docker ps | findstr bolna-redis

# Test Redis connection
docker exec bolna-redis redis-cli ping
# Expected: PONG
```

**Alternative (if Docker not available):**
```powershell
# Install Redis on Windows using Chocolatey
choco install redis-64

# Start Redis
redis-server
```

### Step 4: Start Twilio API Server (1 min)

```powershell
# Open new PowerShell terminal
cd c:\Users\ramua\bolna-master\local_setup\telephony_server

# Start server
python twilio_business_api_server.py
```

**Expected Output:**
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8001 (Press CTRL+C to quit)
```

**Keep this terminal open!**

### Step 5: Test API Server (2 min)

Open **another PowerShell terminal**:

```powershell
# Test health endpoint
Invoke-RestMethod http://localhost:8001/health

# Expected response:
# status    : healthy
# service   : Butterflybot Business Voice Agent API
# timestamp : 2024-01-15T10:30:00Z

# Test business creation
$body = @{
    business_name = "Test Business"
    industry = "dental_clinic"
    contact_email = "test@example.com"
    country = "US"
    timezone = "America/New_York"
    languages = @("en", "es")
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri http://localhost:8001/business/create `
    -Method POST `
    -ContentType "application/json" `
    -Body $body

# Save business ID
$businessId = $response.business_id
echo "Business ID: $businessId"
```

### Step 6: Start Frontend Dashboard (3 min)

```powershell
# Open new PowerShell terminal
cd c:\Users\ramua\bolna-master\web_ui

# Install dependencies (first time only)
npm install

# Start development server
npm start
```

**Expected Output:**
```
Compiled successfully!

You can now view butterflybot-dashboard in the browser.

  Local:            http://localhost:3000
  On Your Network:  http://192.168.1.100:3000

Note that the development build is not optimized.
To create a production build, use npm run build.
```

**Open browser:** http://localhost:3000

### Step 7: Complete Onboarding (5 min)

In the browser at http://localhost:3000:

1. **Step 1: Business Profile**
   - Business Name: "My Test Business"
   - Industry: Search for your industry (e.g., "dental", "school", "restaurant")
   - Select template
   - Contact Email: your@email.com
   - Languages: Select 1-3 languages

2. **Step 2: Agent Setup**
   - Agent Name: "Assistant"  
   - Voice: Select preferred voice
   - Review auto-filled system prompt
   - Customize greeting message

3. **Step 3: Lead Fields**
   - Review auto-configured fields
   - Add custom fields if needed
   - Mark required fields

4. **Step 4: Integration (API Keys)**
   - Twilio: Enter your credentials
   - OpenAI: Enter API key
   - Deepgram: Enter API key
   - ElevenLabs: Enter API key
   - Click "Test Connection" for each

5. **Step 5: Knowledge Base**
   - Upload test documents (Optional for first test)
   - Create a simple FAQ:
     ```
     Q: What are your hours?
     A: Monday-Friday 9am-6pm
     ```
   - Save as `faq.txt` and upload
   - Click "Complete Setup"

### Step 8: Upload Test Knowledge Document (3 min)

Create a test FAQ file:

```powershell
cd c:\Users\ramua\bolna-master

# Create test document
@"
Frequently Asked Questions

Q: What are your business hours?
A: We are open Monday through Friday from 9:00 AM to 6:00 PM. 
   Saturday from 10:00 AM to 4:00 PM. Closed on Sundays.

Q: Do you offer free consultations?
A: Yes! We offer complimentary 30-minute consultations for all new customers.
   Call us to schedule your appointment.

Q: What payment methods do you accept?
A: We accept all major credit cards (Visa, MasterCard, American Express), 
   debit cards, cash, and digital payments via PayPal and Venmo.

Q: Do you have parking available?
A: Yes, we have free parking in front of our building and a large lot in the back.

Q: What is your cancellation policy?
A: We require 24 hours notice for cancellations. Same-day cancellations may 
   incur a $25 fee.
"@ | Out-File -FilePath test_faq.txt -Encoding UTF8
```

Upload via dashboard:
- Navigate to **Knowledge Base** page (📚 in sidebar)
- Click **Upload Documents**
- Select `test_faq.txt`
- Wait for processing (status changes to "Ready")

Or upload via API:

```powershell
$businessId = "YOUR_BUSINESS_ID_FROM_STEP5"

curl -X POST "http://localhost:8001/business/$businessId/documents/upload" `
  -F "file=@test_faq.txt" `
  -F "file_type=txt"
```

### Step 9: Setup Ngrok for Webhooks (2 min)

Twilio needs a public URL to send webhooks. Use ngrok:

```powershell
# Download ngrok from https://ngrok.com/download
# Or install via Chocolatey:
choco install ngrok

# Start ngrok tunnel
ngrok http 8001

# Output:
# Forwarding  https://abc123.ngrok.io -> http://localhost:8001
```

**Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

### Step 10: Configure Twilio Webhooks (2 min)

1. Go to [Twilio Console](https://console.twilio.com/)
2. Navigate to **Phone Numbers** → **Manage** → **Active Numbers**
3. Click your phone number
4. Under **Voice & Fax**, set:
   - **A CALL COMES IN**: Webhook
   - **URL**: `https://abc123.ngrok.io/twilio/connect`
   - **HTTP**: POST
5. Under **Call Status Changes**:
   - **URL**: `https://abc123.ngrok.io/twilio/call-ended`
   - **HTTP**: POST
6. Click **Save**

---

## 🧪 Testing Scenarios

### Test 1: Make a Test Call via Dashboard (5 min)

1. Open dashboard: http://localhost:3000
2. Navigate to **Test Console** page
3. Enter:
   - **Phone Number**: Your mobile number (to receive the call)
   - **Agent**: Select your configured agent
   - **Test Scenario**: General inquiry
4. Click **Start Test Call**

**What happens:**
1. Your phone rings within 5-10 seconds
2. Answer the call
3. Agent greets you with configured greeting
4. Ask questions:
   - "What are your hours?" (tests knowledge base)
   - "Can I schedule an appointment?" (tests lead capture)
   - "Do you accept credit cards?" (tests knowledge base)
5. Agent responds with information from uploaded documents
6. Hang up

**Verify results:**
1. Go to **Dashboard** page
2. See call statistics updated
3. Go to **Leads** page
4. See new lead created with:
   - Phone number
   - Transcript of conversation
   - Extracted information (name, inquiry type, etc.)
   - Lead quality score
   - Sentiment analysis

### Test 2: Query Knowledge Base Directly (2 min)

```powershell
$businessId = "YOUR_BUSINESS_ID"

# Query 1: Hours
$response1 = Invoke-RestMethod -Uri "http://localhost:8001/business/$businessId/knowledge/query?query=what+are+your+hours" -Method POST
$response1

# Expected: Returns relevant chunk about hours from FAQ

# Query 2: Payment
$response2 = Invoke-RestMethod -Uri "http://localhost:8001/business/$businessId/knowledge/query?query=payment+methods" -Method POST
$response2

# Expected: Returns payment methods section

# Query 3: Parking
$response3 = Invoke-RestMethod -Uri "http://localhost:8001/business/$businessId/knowledge/query?query=parking" -Method POST
$response3

# Expected: Returns parking information
```

### Test 3: Multi-Language Support (3 min)

If you configured Spanish support:

1. Make another test call
2. Say "Hola" when agent answers
3. Agent should detect Spanish and continue in Spanish
4. Ask "¿Cuáles son sus horarios?"
5. Agent responds in Spanish using configured prompts

### Test 4: Lead Export (2 min)

1. Go to **Leads** page in dashboard
2. Filter leads by date/status
3. Click **Export CSV**
4. Open downloaded CSV file
5. Verify all lead data is present:
   - Name, phone, email
   - Inquiry type, urgency
   - Transcript
   - Sentiment score
   - Lead quality

### Test 5: Agent Customization (5 min)

1. Go to **Agent Config** page
2. Modify:
   - System prompt (add specific instructions)
   - Greeting message
   - Voice preference
   - Lead capture fields
3. Click **Save Changes**
4. Make another test call
5. Verify changes are reflected in agent behavior

---

## 🐛 Troubleshooting

### Issue: Redis Connection Error

**Symptoms:**
```
ConnectionError: Error connecting to Redis
```

**Solution:**
```powershell
# Check if Redis is running
docker ps | findstr bolna-redis

# If not running, start it
docker start bolna-redis

# Or restart
docker restart bolna-redis

# Test connection
docker exec bolna-redis redis-cli ping
```

### Issue: Twilio API Server Won't Start

**Symptoms:**
```
ModuleNotFoundError: No module named 'pdfplumber'
```

**Solution:**
```powershell
# Reinstall dependencies
python install_knowledge_base.py

# Or install manually
pip install pdfplumber python-docx chromadb openai
```

### Issue: Ngrok Tunnel Disconnects

**Symptoms:**
- Twilio webhooks fail
- Calls don't connect

**Solution:**
```powershell
# Restart ngrok
ngrok http 8001

# Update Twilio webhook URL with new ngrok URL
```

### Issue: Frontend Won't Load

**Symptoms:**
```
Module not found: Can't resolve 'react-router-dom'
```

**Solution:**
```powershell
cd web_ui

# Clear node_modules and reinstall
Remove-Item -Recurse -Force node_modules
npm install

# Start again
npm start
```

### Issue: Documents Stuck "Processing"

**Symptoms:**
- Documents show "processing" status forever

**Solution:**
```powershell
# Check OpenAI API key
python -c "import openai, os; openai.api_key=os.getenv('OPENAI_API_KEY'); print('API Key OK')"

# Check server logs for errors
# In Twilio API server terminal, look for errors

# Delete and re-upload document
```

### Issue: Agent Not Using Knowledge Base

**Symptoms:**
- Agent gives generic responses
- Doesn't answer from uploaded documents

**Solution:**
```powershell
# Verify document status is "ready"
curl http://localhost:8001/business/$businessId/documents

# Test knowledge query directly
curl -X POST "http://localhost:8001/business/$businessId/knowledge/query?query=test"

# Check if RAG is enabled for agent (should be automatic)
```

---

## 📊 Monitoring & Logs

### View API Server Logs

In the terminal running `twilio_business_api_server.py`, you'll see:

```
INFO: Call started: call_sid=CAxxxx, business_id=abc123
INFO: Document uploaded: doc_id=xyz789, filename=faq.txt
INFO: Lead created: lead_id=lead_123, phone=+1234567890
INFO: Knowledge query: business_id=abc123, query="what are your hours"
```

### Check Redis Data

```powershell
# Connect to Redis CLI
docker exec -it bolna-redis redis-cli

# List all keys
KEYS *

# Get business data
GET business:YOUR_BUSINESS_ID

# Get lead data
GET lead:YOUR_LEAD_ID

# Exit
exit
```

### Frontend Console

Open browser DevTools (F12), check Console for:
- API request/response logs
- Error messages
- WebSocket connections

---

## 🎯 Success Checklist

After completing all steps, verify:

- [ ] Redis running (docker ps shows bolna-redis)
- [ ] API server running on port 8001
- [ ] Frontend running on port 3000
- [ ] Business created successfully
- [ ] Agent configured with template
- [ ] Knowledge documents uploaded and "ready"
- [ ] Ngrok tunnel active
- [ ] Twilio webhooks configured
- [ ] Test call connects successfully
- [ ] Agent uses knowledge base information
- [ ] Lead captured in dashboard
- [ ] Transcript available
- [ ] Lead quality score calculated
- [ ] Multi-language support working (if configured)
- [ ] CSV export works

---

## 📈 What to Test Next

Once basic setup works:

1. **Upload More Documents**
   - Service menus (PDF)
   - Pricing sheets (Excel → CSV)
   - Company policies (Word → DOCX)
   - Team bios (TXT)

2. **Test Different Scenarios**
   - Emergency inquiries (urgent)
   - Price shopping (qualifying leads)
   - General information (knowledge base)
   - Appointment booking (lead capture)

3. **Multi-Language Testing**
   - Call and speak in Spanish
   - Call and speak in French
   - Verify language detection
   - Check transcript accuracy

4. **Lead Management**
   - Filter leads by quality
   - Filter by date range
   - Update lead status
   - Add notes to leads
   - Export to CRM

5. **Agent Customization**
   - Adjust system prompts
   - Change voice preferences
   - Add custom lead fields
   - Modify greeting messages

---

## 🚀 Moving to Production

See `IMPLEMENTATION_GUIDE.md` for:
- Production deployment (AWS/Azure/GCP)
- Database setup (PostgreSQL)
- HTTPS/SSL configuration
- Scaling considerations
- Monitoring & logging
- Backup strategies

---

## 📚 Additional Resources

- **KNOWLEDGE_BASE_FEATURE.md** - Complete knowledge base documentation
- **KNOWLEDGE_BASE_SETUP.md** - Detailed setup guide
- **BUSINESS_UI_GUIDE.md** - Architecture overview
- **TESTING_GUIDE.md** - Automated testing procedures
- **SOLUTION_SUMMARY.md** - Quick reference

---

## 🆘 Getting Help

**Common Issues:**
1. Check all terminals are running (Redis, API server, frontend)
2. Verify `.env` file has correct API keys
3. Check ngrok tunnel is active
4. Verify Twilio webhooks point to ngrok URL
5. Review server logs for errors

**Still stuck?**
- Review error messages carefully
- Check API key permissions
- Verify account credits (Twilio, OpenAI, Deepgram)
- Test each component individually

---

## ⏱️ Time Estimates

| Task | Time |
|------|------|
| Prerequisites setup | 15-30 min |
| Install dependencies | 5 min |
| Configure environment | 3 min |
| Start services | 5 min |
| Complete onboarding | 5 min |
| Upload documents | 3 min |
| Setup ngrok | 2 min |
| Configure Twilio | 2 min |
| Make test call | 5 min |
| **Total** | **40-50 min** |

---

**You're now ready to test the complete voice agent system locally!** 🎉

Make your first test call and experience how the agent uses your uploaded knowledge to provide accurate responses and capture high-quality leads.
