# Live Demo Setup Guide
## Showcase Butterflybot to Hospitals & Schools

This guide will help you deploy a production-ready live demo that prospects can interact with via phone calls.

---

## 🎯 What You'll Get

- **Public web dashboard**: Accessible URL like `https://butterflybot-demo.vercel.app`
- **Real phone number**: Prospects can call and talk to your AI agent
- **Industry-specific demos**: Pre-configured for healthcare and education
- **Lead capture**: All conversations automatically captured in your dashboard

---

## 📋 Prerequisites & Costs

### Required Services (Quick Setup)

| Service | Purpose | Cost | Free Tier |
|---------|---------|------|-----------|
| **Vercel** | Frontend hosting | Free | ✅ Unlimited (hobby) |
| **Railway** | Backend + Redis | ~$5/mo | ✅ $5 credit |
| **Twilio** | Phone numbers & calls | ~$1/mo + usage | ✅ $15 trial credit |
| **OpenAI** | AI responses | ~$0.002/call | Pay-as-go |
| **Deepgram** | Speech-to-text | ~$0.004/min | ✅ 200 hrs free |
| **ElevenLabs** | Text-to-speech | ~$0.18/1k chars | ✅ 10k chars free |

**Total estimated cost for demo**: $6-10/month (after free trials: ~50-100 calls)

### Sign Up Links
1. [Vercel](https://vercel.com/signup) - Deploy frontend
2. [Railway](https://railway.app/) - Deploy backend
3. [Twilio](https://www.twilio.com/try-twilio) - Get phone number
4. [OpenAI](https://platform.openai.com/signup) - AI responses
5. [Deepgram](https://console.deepgram.com/signup) - Speech recognition
6. [ElevenLabs](https://elevenlabs.io/sign-up) - Voice synthesis

---

## 🚀 Deployment Steps

### Step 1: Deploy Backend (Railway) - 10 minutes

1. **Create Railway account** and new project:
   ```
   https://railway.app/new
   ```

2. **Add Redis service**:
   - Click "New" → "Database" → "Add Redis"
   - Wait for deployment (2 min)
   - Copy `REDIS_URL` from Variables tab

3. **Deploy Bolna API**:
   - Click "New" → "GitHub Repo"
   - Connect your forked repository
   - Select `bolna-master` folder
   - Set **Root Directory**: `./`
   - Click "Add variables" and paste:

   ```env
   # API Keys
   OPENAI_API_KEY=sk-proj-your-key-here
   DEEPGRAM_AUTH_TOKEN=your-deepgram-key
   ELEVENLABS_API_KEY=your-elevenlabs-key
   
   # Redis (from Redis service you created)
   REDIS_URL=redis://default:xxx@xxx.railway.internal:6379
   
   # Twilio (get these next)
   TWILIO_ACCOUNT_SID=ACxxxxxxxxxx
   TWILIO_AUTH_TOKEN=your-auth-token
   TWILIO_PHONE_NUMBER=+1234567890
   
   # App Config
   PORT=8001
   HOST=0.0.0.0
   ```

4. **Get your backend URL**:
   - Go to Settings → Networking → Generate Domain
   - Copy URL: `https://your-project.up.railway.app`

### Step 2: Setup Twilio Phone Number - 5 minutes

1. **Get phone number**:
   - Go to [Twilio Console](https://console.twilio.com/)
   - Phone Numbers → Buy a Number
   - Choose a local number ($1/month)
   - Purchase with trial credit

2. **Configure webhook**:
   - Click your phone number
   - Under "Voice & Fax", set:
     - **A CALL COMES IN**: Webhook
     - **URL**: `https://your-project.up.railway.app/twilio/incoming`
     - **HTTP**: POST
   - Save

3. **Get credentials**:
   - Dashboard → Account Info
   - Copy `Account SID` and `Auth Token`
   - Add to Railway environment variables

### Step 3: Deploy Frontend (Vercel) - 5 minutes

1. **Install Vercel CLI** (optional, or use web interface):
   ```powershell
   npm install -g vercel
   ```

2. **Deploy via web** (easier):
   - Go to [Vercel Dashboard](https://vercel.com/new)
   - Import your Git repository
   - Set **Root Directory**: `web_ui`
   - Add environment variable:
     ```
     REACT_APP_API_BASE_URL=https://your-project.up.railway.app
     ```
   - Click "Deploy"
   - Wait 2 minutes

3. **Get your URL**:
   - Copy production URL: `https://butterflybot-demo.vercel.app`

**OR deploy via CLI**:
```powershell
cd c:\Users\ramua\bolna-master\web_ui

# Login to Vercel
vercel login

# Deploy
vercel --prod

# Set environment variable
vercel env add REACT_APP_API_BASE_URL production
# Enter: https://your-project.up.railway.app
```

### Step 4: Configure Demo Agents - 10 minutes

Create two agent configurations for your industries:

#### Healthcare Agent Configuration

Create a file `demo_configs/healthcare_agent.json`:
```json
{
  "agent_name": "HealthCare Assistant",
  "agent_type": "receptionist",
  "persona": {
    "name": "Sarah",
    "role": "Medical Receptionist",
    "tone": "Professional, warm, and empathetic",
    "personality": "Knowledgeable about healthcare services, patient-focused, HIPAA-conscious"
  },
  "tasks": [
    {
      "task_type": "conversation",
      "task_persona": "You are Sarah, a professional medical receptionist. Help callers with appointment scheduling, general health inquiries, and direct urgent matters appropriately. Always be warm, professional, and respectful of patient privacy."
    }
  ],
  "llm_config": {
    "provider": "openai",
    "model": "gpt-4o-mini",
    "temperature": 0.3,
    "max_tokens": 200
  },
  "synthesizer_config": {
    "provider": "elevenlabs",
    "voice": "Rachel",
    "voice_id": "21m00Tcm4TlvDq8ikWAM",
    "model": "eleven_turbo_v2_5"
  },
  "transcriber_config": {
    "provider": "deepgram",
    "model": "nova-2",
    "language": "en"
  }
}
```

#### Education Agent Configuration

Create a file `demo_configs/education_agent.json`:
```json
{
  "agent_name": "Education Assistant",
  "agent_type": "admissions_counselor",
  "persona": {
    "name": "Michael",
    "role": "Admissions Counselor",
    "tone": "Friendly, informative, and encouraging",
    "personality": "Knowledgeable about programs, admission process, enthusiastic about helping students"
  },
  "tasks": [
    {
      "task_type": "conversation",
      "task_persona": "You are Michael, an admissions counselor. Assist prospective students and parents with information about programs, admission requirements, campus tours, and financial aid. Be encouraging and informative."
    }
  ],
  "llm_config": {
    "provider": "openai",
    "model": "gpt-4o-mini",
    "temperature": 0.4,
    "max_tokens": 250
  },
  "synthesizer_config": {
    "provider": "elevenlabs",
    "voice": "Adam",
    "voice_id": "pNInz6obpgDQGcFmaJgB",
    "model": "eleven_turbo_v2_5"
  },
  "transcriber_config": {
    "provider": "deepgram",
    "model": "nova-2",
    "language": "en"
  }
}
```

#### Upload via Dashboard

1. Go to your deployed dashboard: `https://butterflybot-demo.vercel.app`
2. Navigate to **Agent Config** page
3. Create agents with the configurations above
4. Upload relevant documents to **Knowledge Base**:
   - Healthcare: Services offered, insurance accepted, hours, locations
   - Education: Programs, admission requirements, tuition, campus info

---

## 📞 Testing Your Live Demo

### 1. Test the Phone Number
```
Call: [Your Twilio Number]
Expected: AI agent answers and starts conversation
```

### 2. Monitor on Dashboard
```
URL: https://butterflybot-demo.vercel.app
Login: [Your credentials]
Check: Leads page shows the call + transcript
```

### 3. Test Console (Browser)
```
Navigate to: Test Console
Click: Start Test Call
Speak: Through your microphone
Verify: Real-time transcription + responses
```

---

## 🎨 Branding for Demos

### Remove "Demo Mode" Banner
Edit `c:\Users\ramua\bolna-master\web_ui\src\pages\Dashboard.jsx`:

```jsx
// Comment out or remove the demo banner section
{/* isDemoMode && (
  <div className="demo-banner">
    ...
  </div>
) */}
```

### Customize for Each Industry

**For Healthcare Demo:**
```jsx
// web_ui/src/App.jsx - Update brand name
<Navigation 
  businessId="HealthCare Solutions" 
  ...
/>

// Update colors in web_ui/src/styles/Dashboard.css
:root {
  --accent: #00a8e1; /* Medical blue */
  --highlight: #00d4aa; /* Healthcare green */
}
```

**For Education Demo:**
```jsx
<Navigation 
  businessId="EduConnect Solutions" 
  ...
/>

// Update colors
:root {
  --accent: #f59e0b; /* Academic gold */
  --highlight: #8b5cf6; /* Education purple */
}
```

---

## 📊 Demo Presentation Tips

### 1. **Show Live Call**
- Have prospect call the number during meeting
- Show real-time transcription on dashboard
- Display how lead is captured immediately

### 2. **Highlight Key Features**
- **Knowledge Base**: Upload their documents → Agent learns instantly
- **Multi-language**: Agent speaks 20+ languages
- **Lead Quality**: Hot/Warm/Cold classification
- **Analytics**: Call duration, success rates, trends

### 3. **Customize on the Fly**
- Edit agent persona during demo
- Add sample documents from their industry
- Show how fast changes go live

### 4. **Address Concerns**
- **HIPAA Compliance** (Healthcare): Mention encryption, no data storage
- **FERPA Compliance** (Education): Student data protection
- **Cost**: Show pricing calculator (calls vs. human receptionist)
- **Integration**: API available for CRM/EHR systems

---

## 🔒 Security Checklist

Before going live:

- [ ] Remove any test API keys from code
- [ ] Set strong authentication on dashboard
- [ ] Enable HTTPS only (automatic on Vercel/Railway)
- [ ] Configure CORS properly in backend
- [ ] Add rate limiting on API endpoints
- [ ] Review Twilio security settings
- [ ] Set up call recording (if needed for demos)
- [ ] Add privacy policy link in dashboard
- [ ] Configure Redis password (Railway auto-generates)
- [ ] Enable 2FA on all service accounts

---

## 💰 Cost Optimization

### After Free Trials End:

**Per-Call Cost Breakdown:**
- Twilio: $0.013/min incoming + $0.0085/min outgoing
- Deepgram: $0.0043/min
- ElevenLabs: ~$0.003/min (at 150 words/min)
- OpenAI: ~$0.002/call (gpt-4o-mini)

**Average 3-minute demo call**: ~$0.08

**100 demo calls**: ~$8 + $6 hosting = **$14/month**

### Tips to Reduce Costs:
1. Use **Deepgram's free tier** (200 hours = 12,000 mins)
2. Use **gpt-4o-mini** instead of gpt-4 (20x cheaper)
3. Limit call duration to 5 minutes for demos
4. Use **Railway's free tier** initially ($5 credit)

---

## 🎬 Going Live Checklist

### Before Your First Demo:
- [ ] Backend deployed on Railway
- [ ] Frontend deployed on Vercel  
- [ ] Twilio number configured
- [ ] Made test call successfully
- [ ] Agent responds appropriately
- [ ] Dashboard shows call data
- [ ] Knowledge base loaded with docs
- [ ] Removed "demo mode" indicators
- [ ] Branded for target industry
- [ ] Prepared talking points

### Demo Day:
- [ ] Test call 30 mins before meeting
- [ ] Dashboard open and ready
- [ ] Backup plan if WiFi fails (mobile hotspot)
- [ ] Calculator ready for cost comparison
- [ ] Sample reports/exports ready

---

## 🆘 Troubleshooting

### "Agent doesn't answer calls"
**Fix:**
1. Check Railway logs: `railway logs`
2. Verify Twilio webhook URL is correct
3. Test webhook: `curl https://your-backend/health`
4. Check TWILIO_ACCOUNT_SID in Railway env vars

### "Dashboard shows loading forever"
**Fix:**
1. Check browser console for errors
2. Verify REACT_APP_API_BASE_URL is set in Vercel
3. Test API: `curl https://your-backend/health`
4. Check CORS settings in backend

### "No speech recognition"
**Fix:**
1. Verify DEEPGRAM_AUTH_TOKEN in Railway
2. Check Deepgram quota: [console.deepgram.com](https://console.deepgram.com)
3. Test with different microphone
4. Check browser permissions for mic access

### "Agent voice not working"
**Fix:**
1. Verify ELEVENLABS_API_KEY in Railway
2. Check ElevenLabs quota: [elevenlabs.io](https://elevenlabs.io)
3. Try different voice_id from ElevenLabs library
4. Check audio format in synthesizer config

---

## 🔄 Quick Deploy Commands

```powershell
# Backend (Railway)
cd c:\Users\ramua\bolna-master
railway login
railway init
railway up

# Frontend (Vercel)
cd web_ui
vercel login
vercel --prod

# Test locally before deploying
cd c:\Users\ramua\bolna-master
python local_setup\quickstart_server.py

# Test frontend locally
cd web_ui
npm start
```

---

## 📞 Support & Next Steps

**After successful demo:**
1. **Collect feedback**: What features does prospect need?
2. **Custom setup**: Offer tailored agent configuration  
3. **Integration**: Discuss CRM/EHR/SIS integration
4. **Pricing**: Provide quote based on expected call volume
5. **Contract**: Offer pilot program (30-day trial at 50% off)

**Need help?**
- Railway docs: https://docs.railway.app
- Vercel docs: https://vercel.com/docs
- Twilio docs: https://www.twilio.com/docs

---

## 🎉 You're Ready!

Your live demo is now accessible at:
- **Dashboard**: `https://butterflybot-demo.vercel.app`
- **Demo Phone**: `+1-XXX-XXX-XXXX`

Schedule your first demo and showcase how AI voice agents can transform healthcare and education operations!
