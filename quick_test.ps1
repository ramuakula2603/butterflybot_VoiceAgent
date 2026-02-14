# Quick Start Test Script
# Run this to test the Bolna Business Voice Agent Platform

Write-Host "🎙️  Bolna Voice Agent Platform - Quick Test" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Check prerequisites
Write-Host "`n📋 Checking prerequisites..." -ForegroundColor Yellow

$pythonVersion = python --version 2>&1
$nodeVersion = node --version 2>&1
$dockerVersion = docker --version 2>&1

if ($pythonVersion -match "Python 3") {
    Write-Host "✅ Python installed: $pythonVersion" -ForegroundColor Green
} else {
    Write-Host "❌ Python 3.8+ required" -ForegroundColor Red
    exit 1
}

if ($nodeVersion -match "v") {
    Write-Host "✅ Node.js installed: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "⚠️  Node.js not found (optional for backend tests)" -ForegroundColor Yellow
}

if ($dockerVersion -match "Docker") {
    Write-Host "✅ Docker installed: $dockerVersion" -ForegroundColor Green
} else {
    Write-Host "⚠️  Docker not found (required for Redis)" -ForegroundColor Yellow
}

# Check .env file
Write-Host "`n🔑 Checking environment configuration..." -ForegroundColor Yellow

if (Test-Path "local_setup\.env") {
    Write-Host "✅ .env file found" -ForegroundColor Green
} else {
    Write-Host "❌ .env file not found in local_setup/" -ForegroundColor Red
    Write-Host "   Creating template .env file..." -ForegroundColor Yellow
    
    $envContent = @"
# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid_here
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890

# Redis
REDIS_URL=redis://localhost:6379

# Database
DATABASE_URL=postgresql://bolna_user:bolna_pass@localhost:5432/bolna_db

# LLM & Services
OPENAI_API_KEY=sk-your-key-here
DEEPGRAM_API_KEY=your-key-here
ELEVENLABS_API_KEY=your-key-here

# URLs
TELEPHONY_URL=http://localhost:8001
BOLNA_URL=ws://localhost:8000
"@
    
    New-Item -Path "local_setup\.env" -ItemType File -Force | Out-Null
    $envContent | Out-File -FilePath "local_setup\.env" -Encoding utf8
    Write-Host "   ✅ Template .env created. Please edit with your credentials." -ForegroundColor Green
    Write-Host "   Then run this script again." -ForegroundColor Yellow
    exit 0
}

# Start Redis
Write-Host "`n🚀 Starting Redis..." -ForegroundColor Yellow

$redisRunning = docker ps | Select-String "redis"
if ($redisRunning) {
    Write-Host "✅ Redis already running" -ForegroundColor Green
} else {
    Write-Host "   Starting Redis container..." -ForegroundColor Yellow
    docker run -d --name bolna-redis -p 6379:6379 redis:latest 2>&1 | Out-Null
    Start-Sleep -Seconds 3
    Write-Host "✅ Redis started" -ForegroundColor Green
}

# Install Python dependencies
Write-Host "`n📦 Installing Python dependencies..." -ForegroundColor Yellow
pip install -q redis pydantic fastapi aiohttp python-dotenv 2>&1 | Out-Null
Write-Host "✅ Dependencies installed" -ForegroundColor Green

# Run backend tests
Write-Host "`n🧪 Running Backend Tests..." -ForegroundColor Yellow
Write-Host "================================================" -ForegroundColor Cyan

# Test 1: Business Manager
Write-Host "`n▶️  Test 1: Business Manager" -ForegroundColor Cyan

$test1 = @"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import BusinessManager

async def test():
    try:
        manager = BusinessManager()
        business = await manager.create_business({
            'business_name': 'Quick Test Business',
            'industry': 'dental',
            'contact_email': 'test@example.com',
            'country': 'US',
            'timezone': 'UTC',
            'languages': ['en']
        })
        print(f'PASS: Business created - {business[\"business_id\"]}')
        return True
    except Exception as e:
        print(f'FAIL: {str(e)}')
        return False

result = asyncio.run(test())
sys.exit(0 if result else 1)
"@

$test1 | Out-File -FilePath "test_quick_1.py" -Encoding utf8
$result1 = python test_quick_1.py 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ $result1" -ForegroundColor Green
} else {
    Write-Host "❌ $result1" -ForegroundColor Red
}

# Test 2: Agent Customizer
Write-Host "`n▶️  Test 2: Agent Customizer" -ForegroundColor Cyan

$test2 = @"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import AgentCustomizer

async def test():
    try:
        customizer = AgentCustomizer()
        templates = await customizer.list_templates()
        print(f'PASS: Found {len(templates)} templates')
        return True
    except Exception as e:
        print(f'FAIL: {str(e)}')
        return False

result = asyncio.run(test())
sys.exit(0 if result else 1)
"@

$test2 | Out-File -FilePath "test_quick_2.py" -Encoding utf8
$result2 = python test_quick_2.py 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ $result2" -ForegroundColor Green
} else {
    Write-Host "❌ $result2" -ForegroundColor Red
}

# Test 3: Lead Manager
Write-Host "`n▶️  Test 3: Lead Manager" -ForegroundColor Cyan

$test3 = @"
import asyncio
import sys
sys.path.insert(0, '.')

from bolna.business_manager import LeadManager

async def test():
    try:
        manager = LeadManager()
        lead = await manager.create_lead(
            business_id='test-123',
            agent_id='agent-123',
            customer_phone='+1234567890',
            customer_name='Test Customer'
        )
        print(f'PASS: Lead created - {lead[\"lead_quality\"]} quality')
        return True
    except Exception as e:
        print(f'FAIL: {str(e)}')
        return False

result = asyncio.run(test())
sys.exit(0 if result else 1)
"@

$test3 | Out-File -FilePath "test_quick_3.py" -Encoding utf8
$result3 = python test_quick_3.py 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ $result3" -ForegroundColor Green
} else {
    Write-Host "❌ $result3" -ForegroundColor Red
}

# Cleanup
Remove-Item test_quick_*.py -ErrorAction SilentlyContinue

# Summary
Write-Host "`n================================================" -ForegroundColor Cyan
Write-Host "📊 Test Summary" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

$passed = 0
$failed = 0

if ($LASTEXITCODE -eq 0) { $passed++ } else { $failed++ }

Write-Host "`n✅ Tests Passed: $passed" -ForegroundColor Green
Write-Host "❌ Tests Failed: $failed" -ForegroundColor Red

if ($failed -eq 0) {
    Write-Host "`n🎉 All quick tests passed!" -ForegroundColor Green
    Write-Host "`nNext Steps:" -ForegroundColor Yellow
    Write-Host "1. Start the API server:" -ForegroundColor White
    Write-Host "   cd local_setup\telephony_server" -ForegroundColor Gray
    Write-Host "   python twilio_business_api_server.py" -ForegroundColor Gray
    Write-Host "`n2. Test the API:" -ForegroundColor White
    Write-Host "   Invoke-RestMethod http://localhost:8001/health" -ForegroundColor Gray
    Write-Host "`n3. Start the frontend (optional):" -ForegroundColor White
    Write-Host "   cd web_ui" -ForegroundColor Gray
    Write-Host "   npm install && npm start" -ForegroundColor Gray
    Write-Host "`n📖 For complete testing guide, see TESTING_GUIDE.md" -ForegroundColor Cyan
} else {
    Write-Host "`n⚠️  Some tests failed. Check the output above." -ForegroundColor Yellow
    Write-Host "   See TESTING_GUIDE.md for troubleshooting." -ForegroundColor Yellow
}

Write-Host "`n"
