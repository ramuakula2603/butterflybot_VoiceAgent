# Contabo VPS Deployment Guide
## Deploy Butterflybot Live Demo on Contabo Cloud

This guide shows you how to deploy the complete Butterflybot system (frontend + backend + Redis) on a single Contabo VPS server.

---

## 🎯 Why Contabo?

- **Cost-effective**: €6-8/month for 4GB RAM server
- **Full control**: Root access to your server
- **Simple setup**: Everything on one machine
- **Better performance**: Dedicated resources vs shared hosting

---

## 📋 Prerequisites

### 1. Contabo VPS Account
- Sign up at [Contabo.com](https://contabo.com/)
- Recommended plan: **Cloud VPS M** (4GB RAM, 2 vCPU) - €6.99/month
- OS: Ubuntu 22.04 LTS (select during order)

### 2. Domain Name (Optional but recommended)
- Register at Namecheap, GoDaddy, or Cloudflare
- Example: `butterflybot-demo.com`
- You'll point this to your Contabo server IP

### 3. API Keys (Same as before)
- OpenAI API key
- Deepgram API key
- ElevenLabs API key
- Twilio account + phone number

---

## 🚀 Step-by-Step Deployment

### Step 1: Setup Contabo VPS (10 minutes)

1. **Order your VPS**:
   - Go to Contabo account panel
   - Select Cloud VPS M (4GB RAM recommended)
   - Choose Ubuntu 22.04 LTS
   - Select nearest datacenter
   - Complete purchase

2. **Get VPS credentials**:
   - Wait for setup email (~10-30 minutes)
   - You'll receive:
     - IP address: `XX.XX.XX.XX`
     - Root password
     - SSH port (default: 22)

3. **Connect via SSH**:
   ```powershell
   # From Windows PowerShell
   ssh root@YOUR_VPS_IP
   
   # Enter password when prompted
   ```

   **Alternative**: Use PuTTY if you prefer GUI
   - Download: https://putty.org/
   - Host: Your VPS IP
   - Port: 22
   - Click "Open" and login as root

---

### Step 2: Initial Server Setup (15 minutes)

Once connected to your server:

```bash
# Update system packages
apt update && apt upgrade -y

# Install essential tools
apt install -y curl git nano ufw

# Setup firewall
ufw allow 22/tcp      # SSH
ufw allow 80/tcp      # HTTP
ufw allow 443/tcp     # HTTPS
ufw allow 8001/tcp    # API (temporary, will remove later)
ufw allow 3000/tcp    # Frontend (temporary)
ufw --force enable

# Create a non-root user (security best practice)
adduser butterflybot
usermod -aG sudo butterflybot

# Setup SSH key for new user (optional but recommended)
mkdir -p /home/butterflybot/.ssh
cp /root/.ssh/authorized_keys /home/butterflybot/.ssh/ 2>/dev/null || true
chown -R butterflybot:butterflybot /home/butterflybot/.ssh
chmod 700 /home/butterflybot/.ssh
chmod 600 /home/butterflybot/.ssh/authorized_keys 2>/dev/null || true

# Switch to new user
su - butterflybot
```

---

### Step 3: Install Docker & Docker Compose (10 minutes)

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group (avoid needing sudo)
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version

# Log out and back in for group changes to take effect
exit
exit  # This logs out of SSH

# SSH back in as butterflybot user
ssh butterflybot@YOUR_VPS_IP
```

---

### Step 4: Install Node.js & Build Frontend (10 minutes)

```bash
# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should be v18.x
npm --version

# Install PM2 for process management
sudo npm install -g pm2
```

---

### Step 5: Clone and Configure Application (10 minutes)

```bash
# Create app directory
cd ~
git clone https://github.com/bolna-ai/bolna.git butterflybot
cd butterflybot

# Or upload your customized version via SCP from Windows:
# Open PowerShell on your local machine:
# scp -r c:\Users\ramua\bolna-master butterflybot@YOUR_VPS_IP:~/butterflybot
```

**Create environment file**:

```bash
cd ~/butterflybot
nano .env
```

Paste your configuration:

```env
# OpenAI
OPENAI_API_KEY=sk-proj-your-key-here
OPENAI_MODEL=gpt-4o-mini

# Speech Recognition
DEEPGRAM_AUTH_TOKEN=your-deepgram-token

# Text-to-Speech
ELEVENLABS_API_KEY=your-elevenlabs-key

# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Redis
REDIS_URL=redis://redis:6379

# Ambient noise
AMBIENT_NOISE_PRESETS_DIR=presets/ambient_noise

# Server config
HOST=0.0.0.0
PORT=8001
```

**Save and exit**: Press `Ctrl+X`, then `Y`, then `Enter`

---

### Step 6: Build Frontend (5 minutes)

```bash
cd ~/butterflybot/web_ui

# Install dependencies
npm install

# Create production environment file
nano .env.production
```

Add:
```env
REACT_APP_API_BASE_URL=http://YOUR_VPS_IP:8001
```

**Important**: Replace `YOUR_VPS_IP` with your actual Contabo server IP

```bash
# Build production frontend
npm run build

# The build folder now contains static files ready to serve
ls -la build/
```

---

### Step 7: Setup Docker Services (5 minutes)

```bash
cd ~/butterflybot/local_setup

# Review docker-compose configuration
cat docker-compose.yml

# Start only the services we need (Redis + Bolna API)
# We'll run frontend separately with nginx

# Start Redis
docker-compose up -d redis

# Verify Redis is running
docker ps
docker logs local_setup_redis_1
```

---

### Step 8: Run Backend API (5 minutes)

```bash
cd ~/butterflybot

# Install Python dependencies
sudo apt install -y python3-pip python3-venv
python3 -m venv venv
source venv/bin/activate

# Install requirements
pip install -r requirements.txt

# Test the API server
python local_setup/quickstart_server.py

# You should see: "Uvicorn running on http://0.0.0.0:8001"
# Press Ctrl+C to stop

# Now run it with PM2 for production (auto-restart)
pm2 start "python local_setup/quickstart_server.py" --name bolna-api
pm2 save
pm2 startup  # Follow the instructions printed
```

---

### Step 9: Install & Configure Nginx (15 minutes)

```bash
# Install Nginx
sudo apt install -y nginx

# Create nginx configuration
sudo nano /etc/nginx/sites-available/butterflybot
```

Paste this configuration:

```nginx
# Frontend server
server {
    listen 80;
    server_name YOUR_VPS_IP;  # Replace with your domain or IP
    
    # Frontend static files
    location / {
        root /home/butterflybot/butterflybot/web_ui/build;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Proxy API requests to backend
    location /api/ {
        rewrite ^/api/(.*) /$1 break;
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # WebSocket support for real-time features
    location /ws/ {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # Twilio webhook endpoint
    location /twilio/ {
        proxy_pass http://127.0.0.1:8001/twilio/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Save and exit**: `Ctrl+X`, `Y`, `Enter`

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/butterflybot /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test nginx configuration
sudo nginx -t

# If test passes, restart nginx
sudo systemctl restart nginx
sudo systemctl enable nginx

# Check status
sudo systemctl status nginx
```

---

### Step 10: Update Frontend API URL (5 minutes)

Now that nginx is proxying API requests, update frontend to use relative URLs:

```bash
cd ~/butterflybot/web_ui

# Update .env.production to use relative API path
nano .env.production
```

Change to:
```env
REACT_APP_API_BASE_URL=/api
```

```bash
# Rebuild frontend with new API URL
npm run build

# Restart nginx to pick up new files
sudo systemctl restart nginx
```

---

### Step 11: Setup SSL Certificate (Optional - 10 minutes)

**Only if you have a domain name pointing to your server**

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate (replace with your domain)
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow prompts:
# - Enter email
# - Agree to terms
# - Choose redirect (option 2)

# Auto-renewal test
sudo certbot renew --dry-run

# Certificate will auto-renew every 90 days
```

**Update nginx config** to use your domain:
```bash
sudo nano /etc/nginx/sites-available/butterflybot
# Change server_name from IP to: yourdomain.com www.yourdomain.com
sudo nginx -t
sudo systemctl restart nginx
```

---

### Step 12: Configure Twilio Webhook (5 minutes)

1. **Go to Twilio Console**: https://console.twilio.com/
2. **Navigate to**: Phone Numbers → Active Numbers
3. **Click your phone number**
4. **Under "Voice & Fax" section**:
   - **A CALL COMES IN**: Webhook
   - **URL**: 
     - With domain: `https://yourdomain.com/twilio/incoming`
     - Without domain: `http://YOUR_VPS_IP/twilio/incoming`
   - **HTTP Method**: POST
5. **Click "Save"**

---

### Step 13: Test Your Deployment (10 minutes)

#### Test 1: Check Services Running
```bash
# Check API
pm2 status

# Check Redis
docker ps

# Check Nginx
sudo systemctl status nginx

# Test API endpoint
curl http://localhost:8001/health
```

#### Test 2: Access Dashboard
- Open browser: `http://YOUR_VPS_IP` (or `https://yourdomain.com`)
- You should see the Butterflybot dashboard
- Try navigating between pages

#### Test 3: Make a Phone Call
- Call your Twilio number
- AI agent should answer
- Check dashboard → Leads page for transcript

#### Test 4: Check Logs
```bash
# API logs
pm2 logs bolna-api

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Redis logs
docker logs local_setup_redis_1
```

---

## 🔐 Security Hardening

### Change SSH Port (Recommended)
```bash
sudo nano /etc/ssh/sshd_config
# Change: Port 22 → Port 2222 (or any other port)
# Save and exit

sudo systemctl restart sshd

# Update firewall
sudo ufw allow 2222/tcp
sudo ufw delete allow 22/tcp

# Next time connect with:
ssh -p 2222 butterflybot@YOUR_VPS_IP
```

### Disable Root Login
```bash
sudo nano /etc/ssh/sshd_config
# Change: PermitRootLogin yes → PermitRootLogin no
sudo systemctl restart sshd
```

### Setup Fail2Ban (Block brute force attacks)
```bash
sudo apt install -y fail2ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### Regular Updates
```bash
# Setup auto-updates
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

---

## 📊 Monitoring & Maintenance

### Check Resource Usage
```bash
# CPU and memory
htop  # (install: sudo apt install htop)

# Disk space
df -h

# Docker resources
docker stats
```

### PM2 Monitoring
```bash
# View all processes
pm2 list

# Monitor in real-time
pm2 monit

# View logs
pm2 logs bolna-api

# Restart service
pm2 restart bolna-api

# Stop service
pm2 stop bolna-api
```

### Nginx Commands
```bash
# Test config
sudo nginx -t

# Reload (no downtime)
sudo systemctl reload nginx

# Restart
sudo systemctl restart nginx

# View logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Database Backup
```bash
# Backup Redis data
docker exec local_setup_redis_1 redis-cli SAVE
docker cp local_setup_redis_1:/data/dump.rdb ~/redis-backup.rdb

# Restore
docker cp ~/redis-backup.rdb local_setup_redis_1:/data/dump.rdb
docker restart local_setup_redis_1
```

---

## 🔄 Updating Your Application

### Update Code
```bash
cd ~/butterflybot

# Pull latest changes (if using git)
git pull origin main

# Or upload new files via SCP from Windows:
# scp -r c:\Users\ramua\bolna-master\web_ui butterflybot@YOUR_VPS_IP:~/butterflybot/
```

### Update Frontend
```bash
cd ~/butterflybot/web_ui
npm install  # If package.json changed
npm run build
sudo systemctl reload nginx
```

### Update Backend
```bash
cd ~/butterflybot
source venv/bin/activate
pip install -r requirements.txt
pm2 restart bolna-api
```

---

## 🆘 Troubleshooting

### Problem: "Can't connect to dashboard"
**Solution**:
```bash
# Check nginx
sudo systemctl status nginx
sudo nginx -t

# Check firewall
sudo ufw status

# View nginx error logs
sudo tail -50 /var/log/nginx/error.log
```

### Problem: "API requests failing"
**Solution**:
```bash
# Check API is running
pm2 status
pm2 logs bolna-api

# Test API directly
curl http://localhost:8001/health

# Restart API
pm2 restart bolna-api
```

### Problem: "Phone calls not working"
**Solution**:
```bash
# Check Twilio logs in their console
# Verify webhook URL is correct
# Check API logs for incoming requests
pm2 logs bolna-api | grep twilio

# Test webhook endpoint
curl -X POST http://localhost:8001/twilio/incoming -d "test=true"
```

### Problem: "Out of memory"
**Solution**:
```bash
# Check memory usage
free -h

# Upgrade Contabo plan to 8GB RAM
# Or optimize:
# - Reduce Redis memory
# - Add swap space:
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### Problem: "Disk space full"
**Solution**:
```bash
# Check disk usage
df -h
du -sh ~/* | sort -h

# Clean up
sudo apt autoremove -y
sudo apt clean
docker system prune -a  # Remove unused Docker images

# Clear old logs
sudo journalctl --vacuum-time=7d
pm2 flush  # Clear PM2 logs
```

---

## 💰 Contabo Costs

| Item | Monthly Cost |
|------|--------------|
| VPS M (4GB RAM) | €6.99 (~$7.50) |
| Domain (optional) | $1-2/month |
| Twilio Phone | $1/month |
| Twilio Calls | ~$0.02/min |
| **Total** | **~$10-12/month** |

**Much cheaper than Vercel + Railway!**

---

## 📞 Production Deployment URLs

After setup, your demo will be available at:

- **With Domain**: 
  - Dashboard: `https://yourdomain.com`
  - API: `https://yourdomain.com/api/`
  - WebSocket: `wss://yourdomain.com/ws/`

- **Without Domain** (IP only):
  - Dashboard: `http://YOUR_VPS_IP`
  - API: `http://YOUR_VPS_IP/api/`
  - WebSocket: `ws://YOUR_VPS_IP/ws/`

- **Twilio Webhook**: 
  - `https://yourdomain.com/twilio/incoming` (with SSL)
  - `http://YOUR_VPS_IP/twilio/incoming` (without SSL)

---

## 🎉 You're Live!

Your production demo is now running on Contabo:
- ✅ Dashboard accessible via browser
- ✅ API responding to requests
- ✅ Phone calls routing to AI agent
- ✅ Auto-restart on crashes (PM2)
- ✅ Secure with firewall
- ✅ Production-ready

### Show It Off!
Share with prospects:
- **Dashboard**: `https://yourdomain.com`
- **Demo phone**: `[Your Twilio Number]`

Call the number during demos to showcase live AI conversations!

---

## 📚 Quick Reference Commands

```bash
# Service Status
pm2 status                    # Backend API
docker ps                     # Redis
sudo systemctl status nginx   # Web server

# View Logs
pm2 logs bolna-api                        # API logs
sudo tail -f /var/log/nginx/access.log    # Web traffic
docker logs local_setup_redis_1           # Redis logs

# Restart Services
pm2 restart bolna-api         # Restart API
sudo systemctl restart nginx  # Restart web server
docker restart local_setup_redis_1  # Restart Redis

# System Health
htop                  # CPU/Memory usage
df -h                 # Disk space
sudo ufw status       # Firewall status
pm2 monit            # Real-time monitoring
```

---

## 🔗 Helpful Resources

- **Contabo Panel**: https://my.contabo.com/
- **SSH Tutorial**: https://www.digitalocean.com/community/tutorials/how-to-use-ssh-to-connect-to-a-remote-server
- **Nginx Docs**: https://nginx.org/en/docs/
- **PM2 Docs**: https://pm2.keymetrics.io/docs/usage/quick-start/
- **Docker Docs**: https://docs.docker.com/

---

## 🆘 Need Help?

Common issues and solutions are in the Troubleshooting section above. 

For Contabo-specific support:
- Support ticket: https://my.contabo.com/support
- Emergency: Check Contabo status page

**Happy Deploying! 🚀**
