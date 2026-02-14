#!/bin/bash

# Automated Contabo Deployment Script for Butterflybot
# Run this script on your Contabo VPS after initial SSH connection

set -e  # Exit on error

echo "🦋 Butterflybot - Contabo VPS Deployment"
echo "========================================"
echo ""

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
    echo "⚠️  Please don't run as root. Create a regular user first."
    echo "Run: adduser butterflybot"
    echo "Then: usermod -aG sudo butterflybot"
    echo "Then: su - butterflybot"
    exit 1
fi

echo "📋 Pre-deployment Checklist:"
echo "  ✓ Contabo VPS with Ubuntu 22.04"
echo "  ✓ Non-root user created"
echo "  ✓ API keys ready (OpenAI, Deepgram, ElevenLabs, Twilio)"
echo ""
read -p "Ready to proceed? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
fi

# Update system
echo ""
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install essential tools
echo ""
echo "🔧 Installing essential tools..."
sudo apt install -y curl git nano ufw htop

# Setup firewall
echo ""
echo "🔥 Configuring firewall..."
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# Install Docker
echo ""
echo "🐳 Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker $USER
    rm get-docker.sh
    echo "✓ Docker installed"
else
    echo "✓ Docker already installed"
fi

# Install Docker Compose
echo ""
echo "🐳 Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    echo "✓ Docker Compose installed"
else
    echo "✓ Docker Compose already installed"
fi

# Install Node.js
echo ""
echo "📦 Installing Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
    echo "✓ Node.js installed: $(node --version)"
else
    echo "✓ Node.js already installed: $(node --version)"
fi

# Install PM2
echo ""
echo "📦 Installing PM2..."
if ! command -v pm2 &> /dev/null; then
    sudo npm install -g pm2
    echo "✓ PM2 installed"
else
    echo "✓ PM2 already installed"
fi

# Install Python
echo ""
echo "🐍 Installing Python dependencies..."
sudo apt install -y python3-pip python3-venv

# Install Nginx
echo ""
echo "🌐 Installing Nginx..."
if ! command -v nginx &> /dev/null; then
    sudo apt install -y nginx
    echo "✓ Nginx installed"
else
    echo "✓ Nginx already installed"
fi

# Clone or check repository
echo ""
echo "📥 Setting up application..."
if [ ! -d "$HOME/butterflybot" ]; then
    read -p "Clone from GitHub or upload manually? (github/manual): " deploy_method
    if [ "$deploy_method" = "github" ]; then
        git clone https://github.com/bolna-ai/bolna.git $HOME/butterflybot
    else
        echo "Please upload your butterflybot folder via SCP:"
        echo "From Windows PowerShell run:"
        echo "  scp -r c:\Users\ramua\bolna-master $USER@$(curl -s ifconfig.me):~/butterflybot"
        read -p "Press Enter after upload is complete..."
    fi
else
    echo "✓ Application folder exists"
fi

cd $HOME/butterflybot

# Create .env file
echo ""
echo "🔐 Configuring environment variables..."
if [ ! -f .env ]; then
    cp .env.sample .env 2>/dev/null || touch .env
    echo ""
    echo "Please enter your API keys:"
    read -p "OpenAI API Key: " openai_key
    read -p "Deepgram Auth Token: " deepgram_key
    read -p "ElevenLabs API Key: " elevenlabs_key
    read -p "Twilio Account SID: " twilio_sid
    read -p "Twilio Auth Token: " twilio_token
    read -p "Twilio Phone Number: " twilio_phone
    
    cat > .env << EOF
OPENAI_API_KEY=$openai_key
OPENAI_MODEL=gpt-4o-mini
DEEPGRAM_AUTH_TOKEN=$deepgram_key
ELEVENLABS_API_KEY=$elevenlabs_key
TWILIO_ACCOUNT_SID=$twilio_sid
TWILIO_AUTH_TOKEN=$twilio_token
TWILIO_PHONE_NUMBER=$twilio_phone
REDIS_URL=redis://redis:6379
AMBIENT_NOISE_PRESETS_DIR=presets/ambient_noise
HOST=0.0.0.0
PORT=8001
EOF
    echo "✓ Environment configured"
else
    echo "✓ .env file exists"
fi

# Get server IP
SERVER_IP=$(curl -s ifconfig.me)
echo ""
echo "📍 Your server IP: $SERVER_IP"

# Build frontend
echo ""
echo "🎨 Building frontend..."
cd $HOME/butterflybot/web_ui
npm install

# Create production env
echo "REACT_APP_API_BASE_URL=/api" > .env.production

npm run build
echo "✓ Frontend built"

# Start Redis
echo ""
echo "🗄️  Starting Redis..."
cd $HOME/butterflybot/local_setup
docker-compose up -d redis
echo "✓ Redis started"

# Setup Python environment
echo ""
echo "🐍 Setting up Python environment..."
cd $HOME/butterflybot
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
echo "✓ Python dependencies installed"

# Start API with PM2
echo ""
echo "🚀 Starting API server..."
pm2 delete bolna-api 2>/dev/null || true
pm2 start "$HOME/butterflybot/venv/bin/python $HOME/butterflybot/local_setup/quickstart_server.py" --name bolna-api --interpreter none
pm2 save
pm2 startup | tail -n 1 | sudo bash || true
echo "✓ API server started"

# Configure Nginx
echo ""
echo "🌐 Configuring Nginx..."
sudo tee /etc/nginx/sites-available/butterflybot > /dev/null << EOF
server {
    listen 80;
    server_name $SERVER_IP;
    
    location / {
        root $HOME/butterflybot/web_ui/build;
        try_files \$uri \$uri/ /index.html;
        
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)\$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    location /api/ {
        rewrite ^/api/(.*) /\$1 break;
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    location /ws/ {
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
    }
    
    location /twilio/ {
        proxy_pass http://127.0.0.1:8001/twilio/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/butterflybot /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
sudo systemctl enable nginx
echo "✓ Nginx configured and started"

# Test services
echo ""
echo "🧪 Testing services..."
sleep 3
curl -s http://localhost:8001/health > /dev/null && echo "✓ API responding" || echo "⚠️  API not responding"
curl -s http://localhost > /dev/null && echo "✓ Frontend accessible" || echo "⚠️  Frontend not accessible"
docker ps | grep redis > /dev/null && echo "✓ Redis running" || echo "⚠️  Redis not running"

# Summary
echo ""
echo "🎉 Deployment Complete!"
echo "======================="
echo ""
echo "📊 Service Status:"
pm2 list
echo ""
docker ps
echo ""
echo "🌐 Access your application:"
echo "  Dashboard: http://$SERVER_IP"
echo ""
echo "📞 Configure Twilio webhook:"
echo "  URL: http://$SERVER_IP/twilio/incoming"
echo "  Method: POST"
echo ""
echo "📚 Useful commands:"
echo "  pm2 status              # Check API status"
echo "  pm2 logs bolna-api      # View API logs"
echo "  docker ps               # Check Docker containers"
echo "  sudo systemctl status nginx  # Check Nginx"
echo ""
echo "📖 For SSL setup with domain, see CONTABO_DEPLOYMENT.md"
echo ""
echo "✨ Ready for demos! Call your Twilio number to test."
