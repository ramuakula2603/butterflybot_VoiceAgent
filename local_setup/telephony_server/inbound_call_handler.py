"""
Inbound Call Handler
Routes incoming calls to the appropriate business and voice agent
"""

from fastapi import APIRouter, Request, HTTPException
from twilio.twiml.voice_response import VoiceResponse, Connect
from twilio.rest import Client
import os
import json
import redis
from datetime import datetime
import uuid

router = APIRouter(prefix="/twilio", tags=["inbound-calls"])

# Initialize clients
twilio_client = Client(os.getenv('TWILIO_ACCOUNT_SID'), os.getenv('TWILIO_AUTH_TOKEN'))
redis_client = redis.Redis(host='localhost', port=6379, decode_responses=True)


@router.post("/webhook")
async def handle_incoming_call(request: Request):
    """
    Main webhook endpoint for incoming calls.
    Triggered by Twilio when someone calls the business phone number.
    
    Flow:
    1. Receive call from Twilio
    2. Identify which business/agent this number belongs to
    3. Create a lead record
    4. Route to the agent via WebSocket
    5. Handle the conversation
    """
    try:
        form_data = await request.form()
        
        # Extract Twilio call info
        from_number = form_data.get('From')  # Caller's phone
        to_number = form_data.get('To')      # Business's Twilio number
        call_sid = form_data.get('CallSid')
        call_status = form_data.get('CallStatus')  # 'ringing', 'in-progress'
        
        print(f"Incoming call from {from_number} to {to_number} (SID: {call_sid})")

        # Step 1: Look up which business owns this Twilio number
        business_info = await get_business_by_twilio_number(to_number)
        
        if not business_info:
            # Number not found - return error message
            response = VoiceResponse()
            response.say("We're sorry, but we couldn't process your call. Please try again later.")
            return response.to_xml()

        business_id = business_info['business_id']
        agent_id = business_info.get('default_agent_id')  # Which agent handles calls
        
        if not agent_id:
            response = VoiceResponse()
            response.say("No voice agent is currently configured for this number. Please try again later.")
            return response.to_xml()

        # Step 2: Create a lead record for this call
        lead_id = str(uuid.uuid4())
        
        lead_data = {
            'lead_id': lead_id,
            'business_id': business_id,
            'agent_id': agent_id,
            'phone_number': from_number,
            'call_sid': call_sid,
            'call_type': 'inbound',
            'status': 'active',
            'start_time': datetime.utcnow().isoformat(),
            'transcript': '',
            'sentiment': 'neutral',
            'topics': [],
            'duration': 0
        }
        
        # Store lead in Redis (temporary) and would go to database after call
        await redis_client.setex(
            f"lead:{lead_id}",
            3600,  # 1 hour expiry
            json.dumps(lead_data)
        )
        
        # Store call context for later retrieval
        await redis_client.setex(
            f"call:{call_sid}",
            3600,
            json.dumps({
                'lead_id': lead_id,
                'business_id': business_id,
                'agent_id': agent_id,
                'from_number': from_number
            })
        )

        # Step 3: Route to the voice agent via WebSocket
        response = VoiceResponse()
        connect = Connect()
        
        # Get ngrok URL or production domain
        bolna_host = os.getenv('BOLNA_HOST', 'ws://localhost:8000')
        
        websocket_url = (
            f"{bolna_host}/chat/v1/{agent_id}?"
            f"lead_id={lead_id}&"
            f"business_id={business_id}&"
            f"call_type=inbound&"
            f"caller_phone={from_number}"
        )
        
        print(f"Connecting to agent: {websocket_url}")
        connect.stream(url=websocket_url)
        response.append(connect)
        
        # Enable call recording
        response.record(
            recording_status_callback=f"{os.getenv('SERVER_URL', 'http://localhost:8001')}/twilio/recording-complete",
            recording_status_callback_method="POST"
        )

        return response.to_xml()

    except Exception as e:
        print(f"Error handling incoming call: {e}")
        response = VoiceResponse()
        response.say("An error occurred. Please try your call again.")
        return response.to_xml()


@router.post("/webhook-gather")
async def handle_ivr_input(request: Request):
    """
    Optional: Handle IVR (Interactive Voice Response) for call routing.
    If business has multiple agents, caller can select which one to talk to.
    Example: "Press 1 for sales, 2 for support"
    """
    try:
        form_data = await request.form()
        digits = form_data.get('Digits')  # What key the user pressed
        call_sid = form_data.get('CallSid')
        
        # Get the call context
        call_context = await redis_client.get(f"call:{call_sid}")
        if not call_context:
            response = VoiceResponse()
            response.say("Call context lost. Please try again.")
            return response.to_xml()

        context = json.loads(call_context)
        business_id = context['business_id']
        
        # Look up which agent to route based on digit pressed
        agent_id = await get_agent_by_ivr_selection(business_id, digits)
        
        if not agent_id:
            response = VoiceResponse()
            response.say("Sorry, that option is not available. Please try again.")
            return response.to_xml()

        # Route to selected agent
        response = VoiceResponse()
        connect = Connect()
        
        bolna_host = os.getenv('BOLNA_HOST', 'ws://localhost:8000')
        lead_id = context.get('lead_id', str(uuid.uuid4()))
        
        websocket_url = (
            f"{bolna_host}/chat/v1/{agent_id}?"
            f"lead_id={lead_id}&"
            f"business_id={business_id}"
        )
        
        connect.stream(url=websocket_url)
        response.append(connect)
        
        return response.to_xml()

    except Exception as e:
        print(f"Error in IVR: {e}")
        response = VoiceResponse()
        response.say("An error occurred.")
        return response.to_xml()


@router.post("/recording-complete")
async def handle_recording_complete(request: Request):
    """
    Webhook called when recording is complete.
    Processes the call recording and finalizes the lead record.
    """
    try:
        form_data = await request.form()
        
        call_sid = form_data.get('CallSid')
        recording_sid = form_data.get('RecordingSid')
        recording_url = form_data.get('RecordingUrl')
        
        # Get call context
        call_context = await redis_client.get(f"call:{call_sid}")
        if not call_context:
            return {"status": "error", "message": "Call context not found"}

        context = json.loads(call_context)
        lead_id = context['lead_id']
        business_id = context['business_id']
        
        # Get the lead record
        lead_data_str = await redis_client.get(f"lead:{lead_id}")
        if lead_data_str:
            lead_data = json.loads(lead_data_str)
            
            # Update with recording info
            lead_data['recording_url'] = f"{recording_url}.mp3"
            lead_data['recording_sid'] = recording_sid
            lead_data['status'] = 'completed'
            
            # Move to database (pseudo code)
            # await save_lead_to_database(lead_data)
            
            # Could trigger async transcription here
            # await transcribe_recording(recording_url, lead_id)
            
            print(f"Lead {lead_id} completed. Recording: {recording_url}")

        return {"status": "success", "message": "Recording processed"}

    except Exception as e:
        print(f"Error processing recording: {e}")
        return {"status": "error", "message": str(e)}


@router.post("/call-status")
async def handle_call_status(request: Request):
    """
    Handle call status updates (completed, failed, no-answer, etc.)
    """
    try:
        form_data = await request.form()
        
        call_sid = form_data.get('CallSid')
        call_status = form_data.get('CallStatus')  # 'completed', 'failed', 'no-answer', 'busy', 'canceled'
        call_duration = form_data.get('CallDuration', '0')
        
        # Get call context
        call_context = await redis_client.get(f"call:{call_sid}")
        if not call_context:
            return {"status": "ok"}

        context = json.loads(call_context)
        lead_id = context['lead_id']
        
        # Update lead status
        lead_data_str = await redis_client.get(f"lead:{lead_id}")
        if lead_data_str:
            lead_data = json.loads(lead_data_str)
            lead_data['status'] = call_status
            lead_data['duration'] = int(call_duration)
            
            # Save to database
            # await save_lead_to_database(lead_data)
            
            print(f"Lead {lead_id} call {call_status}. Duration: {call_duration}s")

        return {"status": "ok"}

    except Exception as e:
        print(f"Error handling call status: {e}")
        return {"status": "ok"}


# ============================================================================
# Helper Functions
# ============================================================================

async def get_business_by_twilio_number(twilio_number: str):
    """
    Look up business by their Twilio phone number.
    In production, this queries the database for the business_phone_mappings table.
    """
    try:
        # Pseudo code - replace with actual database query
        # query = """
        #   SELECT business_id, default_agent_id FROM business_phone_mappings 
        #   WHERE twilio_number = %s AND status = 'active'
        # """
        # return await db.fetch_one(query, (twilio_number,))
        
        # For now, return a mock response
        return {
            'business_id': 'demo-business-123',
            'default_agent_id': 'demo-agent-456',
            'status': 'active'
        }
    except Exception as e:
        print(f"Error looking up business: {e}")
        return None


async def get_agent_by_ivr_selection(business_id: str, digit: str):
    """
    Look up which agent based on IVR digit selection.
    Example: digit='1' -> sales agent, digit='2' -> support agent
    """
    try:
        # Pseudo code
        # mapping = {
        #   '1': 'sales_agent_id',
        #   '2': 'support_agent_id',
        #   '3': 'general_agent_id'
        # }
        # return mapping.get(digit)
        
        return None  # Default to business's main agent
    except Exception as e:
        print(f"Error getting agent for IVR: {e}")
        return None
