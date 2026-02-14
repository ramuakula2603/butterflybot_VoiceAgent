# 🧪 Demo Mode Guide

## What is Demo Mode?

**Demo Mode** allows you to explore the entire Bolna Voice Agent UI with **dummy API keys** - no real credentials needed! It's perfect for:

✅ Testing the UI and workflows  
✅ Learning how the system works  
✅ Demonstrating to stakeholders  
✅ Exploring features before purchasing API subscriptions

---

## How to Use Demo Mode

### During Onboarding (Step 4 - Integration)

1. **Demo Mode is ON by default** (Blue toggle)
2. You'll see pre-filled test API keys:
   - 🧪 Twilio: `demo_twilio_sid_12345`
   - 🧪 Deepgram: `demo_deepgram_key_abcdef`
   - 🧪 ElevenLabs: `demo_elevenlabs_key_xyz123`
   - 🧪 OpenAI: `demo_openai_key_sk-test999`

3. Click **"Continue with Demo Mode →"** to proceed with test data

### What Works in Demo Mode

✅ **Full UI Access** - All pages and features visible  
✅ **Mock Statistics** - See sample call & lead data  
✅ **Knowledge Base UI** - Upload interface (files won't process)  
✅ **Agent Configuration** - Edit prompts and settings  
✅ **Lead Management** - View sample leads  
✅ **Test Console** - UI works (calls won't connect)

### What Doesn't Work

❌ **Actual Phone Calls** - Can't make/receive real calls  
❌ **Voice Transcription** - No real audio processing  
❌ **Document Processing** - Knowledge base won't process uploads  
❌ **Live Call Analytics** - No real-time data

---

## Switching to Production Mode

### Option 1: During Onboarding

1. On **Step 4 (Integration)**, toggle demo mode **OFF** (Green)
2. Enter your **real API keys**:
   - [Get Twilio Keys](https://www.twilio.com/console) →
   - [Get Deepgram Keys](https://console.deepgram.com/) →
   - [Get ElevenLabs Keys](https://elevenlabs.io/app/settings/api-keys) →
   - [Get OpenAI Keys](https://platform.openai.com/api-keys) →

3. Click **"Complete Setup ✓"**

### Option 2: After Setup (Settings Page)

1. Go to **Settings** in the sidebar
2. Navigate to **API Keys** section
3. Update keys for each provider
4. Save changes
5. Restart to apply changes

---

## Visual Indicators

### Demo Mode Banner (Dashboard)

When in demo mode, you'll see a yellow banner at the top:

```
🧪 Demo Mode Active
You're exploring with test data. To make real calls, go to 
Settings → API Keys and switch to Production Mode.
```

### Toggle Switch (Onboarding)

- **Blue** = Demo Mode (test keys)
- **Green** = Production Mode (real keys)

---

## Quick Start Examples

### 🎯 Full Demo Experience (5 minutes)

```bash
# 1. Start the server
cd web_ui
npm start

# 2. Open http://localhost:3000

# 3. Complete onboarding with Demo Mode ON

# 4. Explore all features with mock data
```

### 🚀 Production Setup (10 minutes)

```bash
# 1. Get your API keys first:
#    - Twilio: https://www.twilio.com/console
#    - Deepgram: https://console.deepgram.com/
#    - ElevenLabs: https://elevenlabs.io/app/settings/api-keys
#    - OpenAI: https://platform.openai.com/api-keys

# 2. Start onboarding with Demo Mode OFF

# 3. Enter real credentials

# 4. Make your first test call!
```

---

## FAQ

**Q: Can I switch from Demo to Production later?**  
A: Yes! Go to Settings → API Keys and update your credentials.

**Q: Will demo mode data be saved?**  
A: Demo mode data is stored locally in your browser. It won't persist if you clear browser data.

**Q: Can I test calls in demo mode?**  
A: No, demo mode is UI-only. You need real API keys for actual voice calls.

**Q: Is demo mode secure?**  
A: Yes! No data leaves your local machine in demo mode.

**Q: How do I know if I'm in demo mode?**  
A: Look for the yellow 🧪 banner on the Dashboard page.

---

## Cost Comparison

| Mode | Setup Time | Cost | Use Case |
|------|-----------|------|----------|
| **Demo Mode** | 2 minutes | $0 | Testing UI, demos, exploration |
| **Production Mode** | 10 minutes | Pay-as-you-go | Real customer calls |

### Production Costs (Estimated per call)

- Twilio: ~$0.02/minute
- Deepgram: ~$0.0043/minute
- ElevenLabs: ~$0.18/1000 chars
- OpenAI: ~$0.002/1000 tokens

**Average 5-minute call:** ~$0.25-0.40

---

## Next Steps

1. ✅ **Try Demo Mode** - Explore the UI risk-free
2. 📚 **Read Documentation** - Check `QUICK_START.md` and `LOCAL_TESTING_GUIDE.md`
3. 🔑 **Get API Keys** - Sign up for services when ready
4. 🚀 **Go Production** - Switch to real mode and make calls!

---

**Happy Testing! 🎉**
