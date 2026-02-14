#!/bin/bash

# Quick Deploy Script for Live Demo
# This script helps you deploy Butterflybot for live hospital/school demos

echo "🦋 Butterflybot Live Demo Deployment"
echo "===================================="
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "📦 Installing Vercel CLI..."
    npm install -g vercel
fi

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "📦 Installing Railway CLI..."
    npm install -g @railway/cli
fi

echo ""
echo "Choose deployment option:"
echo "1. Deploy Frontend only (Vercel)"
echo "2. Deploy Backend only (Railway)"
echo "3. Deploy Both (Full Setup)"
echo ""
read -p "Enter choice (1-3): " choice

case $choice in
    1|3)
        echo ""
        echo "📱 Deploying Frontend to Vercel..."
        echo "=================================="
        cd web_ui
        
        # Check if .env.production exists
        if [ ! -f .env.production ]; then
            echo "⚠️  .env.production not found!"
            read -p "Enter your backend API URL: " api_url
            echo "REACT_APP_API_BASE_URL=$api_url" > .env.production
        fi
        
        echo "Logging into Vercel..."
        vercel login
        
        echo "Deploying to production..."
        vercel --prod
        
        cd ..
        echo "✅ Frontend deployed!"
        ;;
esac

case $choice in
    2|3)
        echo ""
        echo "🚂 Deploying Backend to Railway..."
        echo "=================================="
        
        # Check if .env exists
        if [ ! -f .env ]; then
            echo "⚠️  .env file not found!"
            echo "Creating .env from template..."
            cp .env.sample .env
            echo ""
            echo "❗ IMPORTANT: Edit .env file with your API keys before continuing!"
            echo "Required keys:"
            echo "  - OPENAI_API_KEY"
            echo "  - DEEPGRAM_AUTH_TOKEN"
            echo "  - ELEVENLABS_API_KEY"
            echo "  - TWILIO_ACCOUNT_SID"
            echo "  - TWILIO_AUTH_TOKEN"
            echo "  - TWILIO_PHONE_NUMBER"
            echo ""
            read -p "Press Enter after you've edited .env file..."
        fi
        
        echo "Logging into Railway..."
        railway login
        
        echo "Initializing Railway project..."
        railway init
        
        echo "Deploying to Railway..."
        railway up
        
        echo "Setting environment variables..."
        railway vars set $(cat .env | xargs)
        
        echo "✅ Backend deployed!"
        echo ""
        echo "📋 Next steps:"
        echo "1. Get your backend URL from Railway dashboard"
        echo "2. Update Vercel environment variable: REACT_APP_API_BASE_URL"
        echo "3. Configure Twilio webhook to point to: https://your-backend.railway.app/twilio/incoming"
        ;;
esac

echo ""
echo "🎉 Deployment complete!"
echo ""
echo "📖 Next steps:"
echo "1. Read LIVE_DEMO_SETUP.md for full instructions"
echo "2. Configure Twilio webhooks"
echo "3. Upload knowledge base documents"
echo "4. Test with a phone call!"
echo ""
echo "📞 For help: Check LIVE_DEMO_SETUP.md"
