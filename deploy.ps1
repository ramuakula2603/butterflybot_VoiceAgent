# Quick Deploy Script for Windows PowerShell
# This script helps you deploy Butterflybot for live hospital/school demos

Write-Host "🦋 Butterflybot Live Demo Deployment" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Check if Vercel CLI is installed
if (!(Get-Command vercel -ErrorAction SilentlyContinue)) {
    Write-Host "📦 Installing Vercel CLI..." -ForegroundColor Yellow
    npm install -g vercel
}

# Check if Railway CLI is installed
if (!(Get-Command railway -ErrorAction SilentlyContinue)) {
    Write-Host "📦 Installing Railway CLI..." -ForegroundColor Yellow
    npm install -g @railway/cli
}

Write-Host ""
Write-Host "Choose deployment option:"
Write-Host "1. Deploy Frontend only (Vercel)"
Write-Host "2. Deploy Backend only (Railway)"
Write-Host "3. Deploy Both (Full Setup)"
Write-Host ""
$choice = Read-Host "Enter choice (1-3)"

if ($choice -eq "1" -or $choice -eq "3") {
    Write-Host ""
    Write-Host "📱 Deploying Frontend to Vercel..." -ForegroundColor Green
    Write-Host "==================================" -ForegroundColor Green
    
    Set-Location web_ui
    
    # Check if .env.production exists
    if (!(Test-Path .env.production)) {
        Write-Host "⚠️  .env.production not found!" -ForegroundColor Yellow
        $api_url = Read-Host "Enter your backend API URL"
        "REACT_APP_API_BASE_URL=$api_url" | Out-File .env.production -Encoding utf8
    }
    
    Write-Host "Logging into Vercel..."
    vercel login
    
    Write-Host "Deploying to production..."
    vercel --prod
    
    Set-Location ..
    Write-Host "✅ Frontend deployed!" -ForegroundColor Green
}

if ($choice -eq "2" -or $choice -eq "3") {
    Write-Host ""
    Write-Host "🚂 Deploying Backend to Railway..." -ForegroundColor Green
    Write-Host "==================================" -ForegroundColor Green
    
    # Check if .env exists
    if (!(Test-Path .env)) {
        Write-Host "⚠️  .env file not found!" -ForegroundColor Yellow
        Write-Host "Creating .env from template..."
        Copy-Item .env.sample .env
        Write-Host ""
        Write-Host "❗ IMPORTANT: Edit .env file with your API keys before continuing!" -ForegroundColor Red
        Write-Host "Required keys:"
        Write-Host "  - OPENAI_API_KEY"
        Write-Host "  - DEEPGRAM_AUTH_TOKEN"
        Write-Host "  - ELEVENLABS_API_KEY"
        Write-Host "  - TWILIO_ACCOUNT_SID"
        Write-Host "  - TWILIO_AUTH_TOKEN"
        Write-Host "  - TWILIO_PHONE_NUMBER"
        Write-Host ""
        Read-Host "Press Enter after you've edited .env file"
    }
    
    Write-Host "Logging into Railway..."
    railway login
    
    Write-Host "Initializing Railway project..."
    railway init
    
    Write-Host "Deploying to Railway..."
    railway up
    
    Write-Host "✅ Backend deployed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📋 Next steps:" -ForegroundColor Yellow
    Write-Host "1. Go to Railway dashboard and copy your backend URL"
    Write-Host "2. Add environment variables in Railway dashboard"
    Write-Host "3. Update Vercel environment variable: REACT_APP_API_BASE_URL"
    Write-Host "4. Configure Twilio webhook to: https://your-backend.railway.app/twilio/incoming"
}

Write-Host ""
Write-Host "🎉 Deployment complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📖 Next steps:"
Write-Host "1. Read LIVE_DEMO_SETUP.md for full instructions"
Write-Host "2. Configure Twilio webhooks"
Write-Host "3. Upload knowledge base documents"
Write-Host "4. Test with a phone call!"
Write-Host ""
Write-Host "📞 For help: Check LIVE_DEMO_SETUP.md" -ForegroundColor Cyan
