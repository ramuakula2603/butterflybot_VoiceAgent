# Contabo Quick Start - TL;DR Version

Too long? Here's the express version to get running in 30 minutes.

## Step 1: Get Contabo VPS (5 min)
1. Go to [Contabo.com](https://contabo.com/)
2. Order **Cloud VPS M** (4GB RAM) - €6.99/month
3. Choose **Ubuntu 22.04 LTS**
4. Wait for setup email with IP & password

## Step 2: Connect via SSH (2 min)
```powershell
# From Windows PowerShell
ssh root@YOUR_VPS_IP
# Enter password from email
```

## Step 3: Run Auto-Install Script (20 min)
```bash
# Create user
adduser butterflybot
usermod -aG sudo butterflybot
su - butterflybot

# Download and run deployment script
curl -fsSL https://raw.githubusercontent.com/bolna-ai/bolna/main/deploy_contabo.sh -o deploy.sh
chmod +x deploy.sh
./deploy.sh

# Follow prompts to enter API keys
```

## Step 4: Configure Twilio (3 min)
1. Go to [Twilio Console](https://console.twilio.com/)
2. Click your phone number
3. Set webhook: `http://YOUR_VPS_IP/twilio/incoming`
4. Save

## Done! 🎉
- Dashboard: `http://YOUR_VPS_IP`
- Call your Twilio number to test

---

## If Auto-Script Doesn't Work

**Upload files manually:**
```powershell
# From Windows PowerShell (your local machine)
cd c:\Users\ramua\bolna-master

# Upload to server (replace YOUR_VPS_IP)
scp -r . butterflybot@YOUR_VPS_IP:~/butterflybot
```

**Then on server:**
```bash
cd ~/butterflybot
source deploy_contabo.sh
```

---

## Alternative: Manual Commands

If script fails, run these:

```bash
# 1. Update & install
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -
sudo apt install -y nodejs nginx python3-pip python3-venv
sudo npm install -g pm2

# 2. Setup app
cd ~
# Upload your files here via SCP
cd butterflybot

# 3. Configure
cp .env.sample .env
nano .env  # Add your API keys

# 4. Build frontend
cd web_ui
npm install
echo "REACT_APP_API_BASE_URL=/api" > .env.production
npm run build

# 5. Start backend
cd ~/butterflybot
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pm2 start "python local_setup/quickstart_server.py" --name bolna-api

# 6. Start Redis
cd local_setup
docker-compose up -d redis

# 7. Configure Nginx (copy from CONTABO_DEPLOYMENT.md)
sudo nano /etc/nginx/sites-available/butterflybot
# Paste config, save
sudo ln -s /etc/nginx/sites-available/butterflybot /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo systemctl restart nginx
```

---

## Troubleshooting

**Can't SSH?**
- Check email for correct IP
- Try PuTTY instead: https://putty.org/

**Services not starting?**
```bash
pm2 logs bolna-api  # Check API errors
docker logs local_setup_redis_1  # Check Redis
sudo nginx -t  # Check Nginx config
```

**Need detailed guide?**
See [CONTABO_DEPLOYMENT.md](CONTABO_DEPLOYMENT.md) for step-by-step with explanations.

---

## What Contabo VPS to Choose?

| Plan | RAM | CPU | Storage | Price | Recommendation |
|------|-----|-----|---------|-------|----------------|
| VPS S | 2GB | 1 | 50GB SSD | €4.99 | ❌ Too small |
| **VPS M** | **4GB** | **2** | **100GB** | **€6.99** | **✅ Perfect** |
| VPS L | 8GB | 4 | 200GB | €9.99 | ✅ Heavy usage |
| VPS XL | 16GB | 6 | 400GB | €16.99 | Overkill |

**Recommended: VPS M** - Best value for demos with room to grow.

---

## Total Costs

- Contabo VPS M: €6.99/month (~$7.50)
- Twilio phone: $1/month
- Twilio calls: ~$0.02/min
- Domain (optional): $1-2/month

**Total: ~$10-12/month** for complete demo system!

---

## Show to Prospects

Once deployed, share:
- **Dashboard**: `http://YOUR_VPS_IP` (or your domain)
- **Demo phone**: `+1-XXX-XXX-XXXX` (your Twilio number)

Have them call during the meeting - instant wow factor! 📞✨
