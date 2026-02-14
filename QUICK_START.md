# 🚀 Quick Start - Test Locally in 10 Minutes

## What You'll Need

✅ **Windows 10/11**
✅ **Python 3.8+** ([Download](https://python.org))
✅ **Docker Desktop** ([Download](https://docker.com))
✅ **API Keys** (get free trials):
- [Twilio](https://twilio.com/try-twilio)
- [OpenAI](https://platform.openai.com)
- [Deepgram](https://deepgram.com) ($200 free credit)
- [ElevenLabs](https://elevenlabs.io) (free tier)

---

## 🎯 10-Minute Setup

### 1. Install Knowledge Base (1 min)

```powershell
cd c:\Users\ramua\bolna-master
python install_knowledge_base.py
```

### 2. Setup Environment (2 min)

Create `.env` file:

```bash
# Copy your actual keys here
TWILIO_ACCOUNT_SID=ACxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=+1234567890

OPENAI_API_KEY=sk-proj-xxx

DEEPGRAM_API_KEY=xxx

ELEVENLABS_API_KEY=xxx

REDIS_URL=redis://localhost:6379
```

### 3. Start Redis (30 sec)

```powershell
docker run -d --name bolna-redis -p 6379:6379 redis:latest
```

### 4. Start API Server (30 sec)

```powershell
cd local_setup\telephony_server
python twilio_business_api_server.py
```

**Keep this terminal open!**

### 5. Start Frontend (3 min)

Open new terminal:

```powershell
cd web_ui
npm install  # First time only
npm start
```

Opens: http://localhost:3000

---

##  Complete Onboarding (5 min)

### Step 1: Choose Your Industry

Pick from **20+ templates**:

**Education:**
- 🏫 School (K-12)
- 🎓 College/University

**Healthcare:**
- 🏥 Hospital/Medical
- 🦷 Dental Practice

**Retail:**
- 💎 Jewelry Store
- 🏘️ Real Estate

**Professional:**
- ⚖️ Law Firm
- 🧾 Accounting Firm
- 💻 IT Services

**Hospitality:**
- 🏨 Hotel/Resort
- 🍽️ Restaurant

**Industrial:**
- ⛏️ Mining Services

**And more:** Gym, Spa, Car Dealership, Insurance, SaaS, etc.

### Step 2: Select Languages

Choose 1-5 languages from 12 supported:

🇺🇸 English | 🇪🇸 Spanish | 🇫🇷 French | 🇩🇪 German | 🇵🇹 Portuguese
🇨🇳 Chinese | 🇮🇳 Hindi | 🇸🇦 Arabic | 🇯🇵 Japanese | 🇮🇹 Italian | 🇷🇺 Russian | 🇰🇷 Korean

**Auto-detection:** Agent automatically detects and responds in customer's language!

### Step 3: Configure Agent

- **Pre-filled prompts** based on your industry
- Choose **voice** (male/female, professional/friendly)
- Customize **greeting**
- All auto-configured!

### Step 4: Lead Fields

- **Auto-generated** fields for your industry
- Custom fields if needed
- Mark required fields

### Step 5: Upload Knowledge

Upload documents (optional but recommended):
- 📄 FAQ (txt, pdf)
- 💰 Pricing (docx, csv)
- 📋 Services (pdf)
- ⏰ Hours/Location (txt)

Agent learns from these instantly!

---

## 🧪 Make Your First Test Call

### Quick Test (Browser)

1. Go to **Test Console** in dashboard
2. Enter your mobile number
3. Click **Start Call**
4. **Your phone rings in 10 seconds!**

### What to Ask

Try these questions:

✅ "What are your hours?"
✅ "How much does [service] cost?"
✅ "Can I schedule an appointment?"
✅ "What payment methods do you accept?"

Agent responds with info from uploaded documents!

### Check Results

Go to **Dashboard** → See:
- ✅ Call completed
- ✅ Transcript available
- ✅ Lead captured with details
- ✅ Quality score calculated
- ✅ Sentiment analyzed

---

## 📚 Upload Knowledge (Optional - 2 min)

Create quick FAQ:

```powershell
@"
Q: What are your hours?
A: Monday-Friday 9am-6pm,  Saturday 10am-4pm

Q: Do you offer free consultations?
A: Yes! 30-minute free consultation for new customers.

Q: What payment methods do you accept?
A: Credit cards, debit, cash, PayPal, Venmo
"@ | Out-File -FilePath faq.txt

# Upload
curl -X POST http://localhost:8001/business/YOUR_BIZ_ID/documents/upload `
  -F "file=@faq.txt" -F "file_type=txt"
```

Or use **Knowledge Base** page in dashboard!

---

## 🌐 Multi-Language Test

If you enabled Spanish:

1. Call again
2. Say **"Hola"** when agent answers
3. Agent detects Spanish and continues in Spanish!
4. Ask: "¿Cuáles son sus horarios?"
5. Agent responds in Spanish

Works with all 12 supported languages!

---

## 💡 What Makes This Special?

### ✨ Any Business Type

**20+ pre-built templates** covering:
- Education (schools, colleges)
- Healthcare (hospitals, dental, med centers)
- Retail (jewelry, real estate, cars)
- Professional (law, accounting, IT)
- Hospitality (hotels, restaurants)
- Industrial (mining, manufacturing)
- Services (HVAC, fitness, spa, insurance)
- Technology (SaaS, support)

### 🌍 True Multi-Language

**12 languages** with auto-detection:
- Your customer speaks ANY language
- Agent detects it automatically
- Responds in their language
- All from same number!

### 📚 Document Training

- Upload **PDFs, Word docs, TXT files**
- Agent **learns instantly**
- Answers with **your actual info**
- Update anytime by re-uploading

### 🎯 Smart Lead Capture

- **Auto-configured** for your industry
- Captures relevant info during conversation
- **Quality scoring** (hot/warm/cold)
- **Sentiment analysis**
- Export to CRM (CSV)

### ⚡ 5-Minute Setup

- No coding required
- Visual wizard
- Industry templates
- Test in minutes

---

## 🐛 Common Issues

### Redis Error?

```powershell
docker start bolna-redis
```

### Module Not Found?

```powershell
python install_knowledge_base.py
```

### Frontend Won't Load?

```powershell
cd web_ui
npm install
npm start
```

### Ngrok for Real Calls?

```powershell
ngrok http 8001
# Update Twilio webhook with ngrok URL
```

---

## 📊 What You Get

### Dashboard Features

✅ **Real-time stats** - Calls, leads, conversion rates
✅ **Lead management** - Filter, sort, export
✅ **Knowledge base** - Upload, manage documents
✅ **Agent config** - Customize prompts, voice
✅ **Multi-language** - 12 languages supported
✅ **Analytics** - Sentiment, quality scores
✅ **Testing** - Built-in test console

### Industry Templates Include:

- ✅ Optimized system prompts
- ✅ Industry-specific lead fields
- ✅ Multi-language support
- ✅ Voice preferences
- ✅ Sample scenarios
- ✅ Best practices

### Knowledge Base Features:

- ✅ Upload PDFs, Word, TXT, CSV
- ✅ Auto text extraction
- ✅ Semantic search (AI-powered)
- ✅ Real-time updates
- ✅ Multi-document support
- ✅ Cost: ~$0.30/month

---

## 🚀 Next Steps

1. ✅ Complete onboarding (5 min)
2. ✅ Upload knowledge docs (2 min)
3. ✅ Make test call (1 min)
4. ✅ Review captured lead
5. ✅ Test multi-language
6. ✅ Customize agent
7. ✅ Go live!

---

## 📚 Full Documentation

- **LOCAL_TESTING_GUIDE.md** - Detailed testing (40 min)
- **KNOWLEDGE_BASE_FEATURE.md** - Complete KB docs
- **BUSINESS_UI_GUIDE.md** - Architecture overview
- **IMPLEMENTATION_GUIDE.md** - Production deployment

---

## 💰 Cost Breakdown

### One-Time Setup:
- Knowledge base processing: ~$0.10 per 100 pages

### Per Call:
- Transcription (Deepgram): $0.0043/min
- TTS (ElevenLabs): $0.18/1K chars
- LLM (OpenAI): $0.002/call
- **Total: ~$0.05-0.15 per call**

### Monthly (1000 calls):
- ~$50-150/month
- **Compare to:** Human receptionist $3000+/month
- **ROI:** 95%+ savings

---

## ✅ Success Checklist

After setup, verify:

- [ ] Redis running
- [ ] API server on port 8001
- [ ] Frontend on port 3000
- [ ] Business created
- [ ] Agent configured
- [ ] Documents uploaded (optional)
- [ ] Test call successful
- [ ] Lead captured
- [ ] Dashboard shows stats

---

## 🎉 You're Ready!

Your voice agent can now:

✅ Handle calls in **12 languages**
✅ Answer from **uploaded documents**
✅ Capture **qualified leads**
✅ Work 24/7 for **any business type**
✅ Provide **detailed analytics**

**Start testing now at:** http://localhost:3000

---

**Questions?** See full documentation or check troubleshooting section above.
