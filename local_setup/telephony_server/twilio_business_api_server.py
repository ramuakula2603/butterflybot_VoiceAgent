"""Enhanced Twilio API Server with Business Lead Management."""

import os
import json
import uuid
import asyncio
from datetime import datetime
from typing import Optional, Dict

import redis.asyncio as redis
from fastapi import FastAPI, HTTPException, Query, Request, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel
from twilio.twiml.voice_response import VoiceResponse, Connect
from twilio.rest import Client
from dotenv import load_dotenv

import sys
sys.path.insert(0, str(__file__).split('\\bolna\\')[0] + 'bolna')

from bolna.business_manager import BusinessManager, LeadManager, KnowledgeBaseManager, RAGService
from bolna.business_manager.lead_extraction import LeadExtractor
from bolna.business_manager.sentiment_analyzer import SentimentAnalyzer

load_dotenv()

app = FastAPI(title="Bolna Business Voice Agent API")
port = 8001

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Initialize Twilio
twilio_account_sid = os.getenv('TWILIO_ACCOUNT_SID')
twilio_auth_token = os.getenv('TWILIO_AUTH_TOKEN')
twilio_phone_number = os.getenv('TWILIO_PHONE_NUMBER')
twilio_client = Client(twilio_account_sid, twilio_auth_token)

# Initialize Redis
redis_pool = redis.ConnectionPool.from_url(
    os.getenv('REDIS_URL', 'redis://redis:6379'),
    decode_responses=True
)
redis_client = redis.Redis.from_pool(redis_pool)

# Initialize managers
business_manager = BusinessManager(redis_client=redis_client)
lead_manager = LeadManager(redis_client=redis_client)
lead_extractor = LeadExtractor()
sentiment_analyzer = SentimentAnalyzer()
kb_manager = KnowledgeBaseManager(redis_client=redis_client)
rag_service = RAGService(knowledge_base_manager=kb_manager)


# ============================================================================
# PYDANTIC MODELS
# ============================================================================

class BusinessCreateRequest(BaseModel):
    """Create business request."""
    business_name: str
    industry: str
    contact_email: str
    country: str = "US"
    timezone: str = "UTC"
    languages: list = ["en"]


class CallStartRequest(BaseModel):
    """Start call request."""
    recipient_phone_number: str
    agent_id: str
    customer_name: Optional[str] = None
    campaign_id: Optional[str] = None


class LeadUpdateRequest(BaseModel):
    """Update lead status."""
    status: str


# ============================================================================
# BUSINESS MANAGEMENT ENDPOINTS
# ============================================================================

@app.post("/business/create")
async def create_business(request: BusinessCreateRequest):
    """Create a new business profile."""
    try:
        business = await business_manager.create_business(request.model_dump())
        return {
            "business_id": business['business_id'],
            "status": "created",
            "message": f"Business '{business['business_name']}' created successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}")
async def get_business(business_id: str):
    """Get business profile."""
    business = await business_manager.get_business(business_id)
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")
    return business


@app.post("/business/{business_id}/api-keys")
async def add_api_key(
    business_id: str,
    provider: str = Query(...),
    api_key: str = Query(...),
    api_secret: Optional[str] = None
):
    """Add API key for a provider."""
    try:
        business = await business_manager.add_api_key(
            business_id, provider, api_key, api_secret
        )
        return {
            "status": "success",
            "message": f"API key for {provider} added successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}/stats")
async def get_business_stats(business_id: str):
    """Get business statistics."""
    stats = await business_manager.get_business_stats(business_id)
    lead_stats = await lead_manager.get_business_lead_stats(business_id)
    
    return {
        "business_stats": stats,
        "lead_stats": lead_stats
    }


# ============================================================================
# CALL INITIATION ENDPOINTS
# ============================================================================

@app.post("/business/{business_id}/call/start")
async def start_call_with_context(
    business_id: str,
    request: CallStartRequest,
    background_tasks: BackgroundTasks
):
    """
    Start a call with business context - creates lead record first.
    
    This endpoint:
    1. Creates a lead record in the database
    2. Initiates a Twilio call
    3. Passes lead_id to Bolna via query parameters
    4. Returns call SID and lead ID for tracking
    """
    try:
        # Validate business exists
        business = await business_manager.get_business(business_id)
        if not business:
            raise HTTPException(status_code=404, detail="Business not found")

        # Create lead record
        lead = await lead_manager.create_lead(
            business_id=business_id,
            agent_id=request.agent_id,
            customer_phone=request.recipient_phone_number,
            customer_name=request.customer_name
        )

        # Get URLs from ngrok
        telephony_host, bolna_host = await get_ngrok_urls()

        # Initiate Twilio call with context
        try:
            call = twilio_client.calls.create(
                to=request.recipient_phone_number,
                from_=twilio_phone_number,
                url=f"{telephony_host}/twilio/connect?"
                    f"bolna_host={bolna_host}&"
                    f"agent_id={request.agent_id}&"
                    f"lead_id={lead['lead_id']}&"
                    f"business_id={business_id}",
                method="POST",
                record=True,
                recordingStatusCallback=f"{telephony_host}/twilio/recording-status",
                recordingStatusCallbackMethod="POST"
            )

            # Store call association
            await redis_client.set(
                f"call:{call.sid}",
                json.dumps({
                    'lead_id': lead['lead_id'],
                    'business_id': business_id,
                    'agent_id': request.agent_id,
                    'campaign_id': request.campaign_id
                }),
                ex=86400  # 24 hours
            )

            return {
                "call_sid": call.sid,
                "lead_id": lead['lead_id'],
                "status": "initiated",
                "timestamp": datetime.utcnow().isoformat()
            }

        except Exception as e:
            # Delete the lead if call creation failed
            await lead_manager.delete_lead(lead['lead_id'])
            raise HTTPException(
                status_code=500,
                detail=f"Failed to create call: {str(e)}"
            )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# TWILIO WEBHOOK ENDPOINTS
# ============================================================================

@app.post("/twilio/connect")
async def twilio_connect(
    bolna_host: str = Query(...),
    agent_id: str = Query(...),
    lead_id: str = Query(...),
    business_id: str = Query(...)
):
    """Handle incoming Twilio call and connect to Bolna WebSocket."""
    try:
        response = VoiceResponse()
        connect = Connect()

        # Connect to Bolna with lead context
        websocket_url = (
            f"{bolna_host}/chat/v1/{agent_id}?"
            f"lead_id={lead_id}&"
            f"business_id={business_id}"
        )

        connect.stream(url=websocket_url)
        response.append(connect)

        print(f"Connecting to WebSocket: {websocket_url}")
        return PlainTextResponse(str(response), status_code=200, media_type='text/xml')

    except Exception as e:
        print(f"Error in twilio_connect: {e}")
        response = VoiceResponse()
        response.say("Sorry, we encountered an error. Please try again later.")
        return PlainTextResponse(str(response), status_code=200, media_type='text/xml')


@app.post("/twilio/recording-status")
async def recording_status(request: Request, background_tasks: BackgroundTasks):
    """
    Handle recording status callback from Twilio.
    Triggered when call recording is complete.
    """
    try:
        form_data = await request.form()
        call_sid = form_data.get('CallSid')
        recording_sid = form_data.get('RecordingSid')
        recording_url = form_data.get('RecordingUrl')

        # Get call context
        call_context = await redis_client.get(f"call:{call_sid}")
        if call_context:
            context = json.loads(call_context)
            lead_id = context['lead_id']
            business_id = context['business_id']

            # Process call asynchronously
            background_tasks.add_task(
                process_call_recording,
                call_sid=call_sid,
                recording_sid=recording_sid,
                recording_url=recording_url,
                lead_id=lead_id,
                business_id=business_id
            )

        return {"status": "received"}

    except Exception as e:
        print(f"Error in recording_status: {e}")
        return {"status": "error", "message": str(e)}


@app.post("/twilio/call-ended")
async def call_ended(request: Request, background_tasks: BackgroundTasks):
    """Handle call completion webhook."""
    try:
        form_data = await request.form()
        call_sid = form_data.get('CallSid')
        call_duration = int(form_data.get('CallDuration', 0))
        call_status = form_data.get('CallStatus')

        # Get call context
        call_context = await redis_client.get(f"call:{call_sid}")
        if call_context:
            context = json.loads(call_context)
            lead_id = context['lead_id']

            # Update lead with call metadata
            await lead_manager.update_lead(
                lead_id,
                {
                    'call_duration_seconds': call_duration,
                    'call_status': call_status
                }
            )

        return {"status": "processed"}

    except Exception as e:
        print(f"Error in call_ended: {e}")
        return {"status": "error", "message": str(e)}


# ============================================================================
# LEAD MANAGEMENT ENDPOINTS
# ============================================================================

@app.get("/business/{business_id}/leads")
async def get_business_leads(
    business_id: str,
    status: Optional[str] = None,
    quality: Optional[str] = None,
    limit: int = 100,
    offset: int = 0
):
    """Get leads for a business."""
    try:
        result = await lead_manager.list_business_leads(
            business_id=business_id,
            status=status,
            quality=quality,
            limit=limit,
            offset=offset
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/lead/{lead_id}")
async def get_lead(lead_id: str):
    """Get specific lead details."""
    lead = await lead_manager.get_lead(lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@app.put("/lead/{lead_id}/status")
async def update_lead_status(lead_id: str, request: LeadUpdateRequest):
    """Update lead status."""
    try:
        lead = await lead_manager.update_lead_status(lead_id, request.status)
        return lead
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}/leads/export/csv")
async def export_leads_csv(business_id: str):
    """Export leads as CSV."""
    try:
        csv_data = await lead_manager.export_leads_csv(business_id)
        return PlainTextResponse(
            csv_data,
            status_code=200,
            media_type='text/csv',
            headers={"Content-Disposition": f"attachment; filename=leads-{business_id}.csv"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

async def get_ngrok_urls() -> tuple:
    """Get ngrok tunnel URLs from ngrok API."""
    import aiohttp

    try:
        async with aiohttp.ClientSession() as session:
            async with session.get("http://ngrok:4040/api/tunnels") as response:
                if response.status == 200:
                    data = await response.json()
                    telephony_url, bolna_url = None, None

                    for tunnel in data['tunnels']:
                        if tunnel['name'] == 'twilio-app':
                            telephony_url = tunnel['public_url']
                        elif tunnel['name'] == 'bolna-app':
                            bolna_url = tunnel['public_url'].replace('https:', 'wss:')

                    if telephony_url and bolna_url:
                        return telephony_url, bolna_url

    except Exception as e:
        print(f"Error fetching ngrok URLs: {e}")

    # Fallback to environment variables
    return (
        os.getenv('TELEPHONY_URL', 'http://localhost:8001'),
        os.getenv('BOLNA_URL', 'ws://localhost:8000')
    )


async def process_call_recording(
    call_sid: str,
    recording_sid: str,
    recording_url: str,
    lead_id: str,
    business_id: str
):
    """
    Process call recording:
    1. Fetch and transcribe recording
    2. Extract lead information
    3. Analyze sentiment
    4. Update lead record
    """
    try:
        # Get lead and agent config
        lead = await lead_manager.get_lead(lead_id)
        business = await business_manager.get_business(business_id)

        if not lead or not business:
            print(f"Lead or business not found: {lead_id}, {business_id}")
            return

        # TODO: Implement actual transcript fetching
        # For now, create a placeholder
        transcript = f"[Call Recording: {recording_sid}]\nTranscript will be fetched from Twilio."

        # Analyze sentiment
        sentiment_data = await sentiment_analyzer.analyze_transcript(transcript)

        # Extract lead info
        agent_config = await redis_client.get(f"agent:{lead['agent_id']}")
        if agent_config:
            agent_cfg = json.loads(agent_config)
            lead_fields = agent_cfg.get('lead_fields', {})
            extracted_info = await lead_extractor.extract_lead_info(
                transcript,
                lead_fields,
                agent_cfg
            )
        else:
            extracted_info = {}

        # Update lead
        await lead_manager.enrich_lead(
            lead_id=lead_id,
            transcript=transcript,
            call_duration=lead.get('call_duration_seconds', 0),
            extracted_fields=extracted_info,
            sentiment_score=sentiment_data.get('sentiment_score', 0.5)
        )

        print(f"Lead {lead_id} enriched with conversation data")

    except Exception as e:
        print(f"Error processing call recording: {e}")


# ============================================================================
# KNOWLEDGE BASE ENDPOINTS
# ============================================================================

@app.post("/business/{business_id}/documents/upload")
async def upload_document(
    business_id: str,
    request: Request
):
    """Upload a document to the knowledge base."""
    try:
        form = await request.form()
        file = form.get('file')
        file_type = form.get('file_type', 'txt')

        if not file:
            raise HTTPException(status_code=400, detail="No file provided")

        # Read file content
        content = await file.read()
        filename = file.filename

        # Upload document
        document = await kb_manager.upload_document(
            business_id=business_id,
            filename=filename,
            file_content=content,
            file_type=file_type
        )

        return {
            "document_id": document['document_id'],
            "filename": document['filename'],
            "status": document['status'],
            "message": "Document uploaded successfully"
        }

    except Exception as e:
        print(f"Error uploading document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}/documents")
async def list_documents(business_id: str):
    """List all documents for a business."""
    try:
        documents = await kb_manager.list_documents(business_id)
        return {"documents": documents}
    except Exception as e:
        print(f"Error listing documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}/documents/{document_id}")
async def get_document(business_id: str, document_id: str):
    """Get a specific document."""
    try:
        document = await kb_manager.get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        return document
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/business/{business_id}/documents/{document_id}")
async def delete_document(business_id: str, document_id: str):
    """Delete a document."""
    try:
        success = await kb_manager.delete_document(document_id)
        if not success:
            raise HTTPException(status_code=404, detail="Document not found")
        return {"message": "Document deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting document: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/business/{business_id}/knowledge/stats")
async def get_knowledge_stats(business_id: str):
    """Get knowledge base statistics."""
    try:
        stats = await kb_manager.get_knowledge_summary(business_id)
        return stats
    except Exception as e:
        print(f"Error getting stats: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/business/{business_id}/knowledge/query")
async def query_knowledge(business_id: str, query: str = Query(...)):
    """Query the knowledge base."""
    try:
        results = await kb_manager.query_knowledge_base(
            business_id=business_id,
            query=query,
            top_k=5
        )
        return {"results": results}
    except Exception as e:
        print(f"Error querying knowledge base: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# HEALTH CHECK
# ============================================================================

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "Bolna Business Voice Agent API",
        "timestamp": datetime.utcnow().isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "twilio_business_api_server:app",
        host="0.0.0.0",
        port=port,
        reload=False
    )
