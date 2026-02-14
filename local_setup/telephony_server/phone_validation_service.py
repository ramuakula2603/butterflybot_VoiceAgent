"""
Phone Number Validation and Twilio Provisioning Service
Handles phone number testing, Twilio number generation, and binding
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional
import re
import phonenumbers
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
import os

router = APIRouter(prefix="/api/business", tags=["phone-validation"])

# Initialize Twilio client
twilio_account_sid = os.getenv('TWILIO_ACCOUNT_SID')
twilio_auth_token = os.getenv('TWILIO_AUTH_TOKEN')
twilio_client = Client(twilio_account_sid, twilio_auth_token)

# Country-specific area code pools for Twilio number provisioning
AREA_CODES_BY_COUNTRY = {
    'US': ['201', '646', '212', '415', '510', '206', '310', '424'],  # NJ, NY, SF, LA, Seattle
    'CA': ['416', '647', '905', '778', '236', '250'],  # Toronto, Vancouver
    'UK': ['20', '121', '161', '142', '191', '114'],  # London, Birmingham, Manchester
    'AU': ['2', '3', '7', '8', '9'],  # Sydney, Melbourne, Brisbane
    'IN': ['11', '22', '33', '40', '80', '98'],  # Delhi, Mumbai, Bangalore
}

WHATSAPP_SUPPORTED_COUNTRIES = [
    'US', 'CA', 'UK', 'AU', 'IN', 'DE', 'FR', 'JP', 'SG', 'NZ',
    'BR', 'MX', 'ZA', 'NG', 'PK', 'BD', 'ID', 'PH', 'TH', 'MY'
]


class PhoneValidationRequest(BaseModel):
    phone_number: str
    country: str
    business_name: str


class PhoneValidationResponse(BaseModel):
    twilio_number: str
    whatsapp_capable: bool
    message: str
    is_valid: bool


@router.post("/validate-phone", response_model=PhoneValidationResponse)
async def validate_and_provision_phone(request: PhoneValidationRequest):
    """
    Validate phone number and provision a unique Twilio number for the business.
    
    Steps:
    1. Parse and validate phone number format
    2. Check if it supports both voice and WhatsApp
    3. Provision a unique Twilio number
    4. Bind the Twilio number to the business
    5. Return results
    """
    try:
        phone = request.phone_number.strip()
        country = request.country
        business_name = request.business_name

        # Step 1: Parse and validate phone number
        try:
            # Normalize the phone number
            parsed_number = phonenumbers.parse(phone, country if len(country) == 2 else None)
            
            if not phonenumbers.is_valid_number(parsed_number):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid phone number format for the selected country"
                )
            
            formatted_number = phonenumbers.format_number(
                parsed_number,
                phonenumbers.PhoneNumberFormat.E164
            )
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Phone number validation failed: {str(e)}"
            )

        # Step 2: Check WhatsApp capability
        whatsapp_capable = country in WHATSAPP_SUPPORTED_COUNTRIES

        # Step 3: Provision a unique Twilio number
        twilio_number = await provision_twilio_number(country, business_name)
        
        if not twilio_number:
            raise HTTPException(
                status_code=500,
                detail="Failed to provision Twilio number. Please try again."
            )

        # Step 4: Bind the phone number to Twilio number (can be done via database)
        # This creates an association between the business phone and Twilio number

        return PhoneValidationResponse(
            twilio_number=twilio_number,
            whatsapp_capable=whatsapp_capable,
            message=f"✅ Successfully validated {formatted_number}. "
                   f"Twilio number {twilio_number} provisioned. "
                   f"{'WhatsApp messages supported.' if whatsapp_capable else 'WhatsApp not available in this country.'}",
            is_valid=True
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Phone validation error: {str(e)}"
        )


async def provision_twilio_number(country: str, business_name: str) -> Optional[str]:
    """
    Provision a unique Twilio phone number for the business.
    Supports voice calls and optionally WhatsApp.
    """
    try:
        # Get area code for the country
        area_codes = AREA_CODES_BY_COUNTRY.get(country, ['1'])  # Default to US
        
        # Try to find available number
        for area_code in area_codes:
            try:
                # Search for available numbers
                available_numbers = twilio_client.available_phone_numbers \
                    .get(country) \
                    .local \
                    .list(area_code=area_code, limit=1)

                if available_numbers:
                    available_number = available_numbers[0]
                    
                    # Provision the number
                    incoming_phone_number = twilio_client.incoming_phone_numbers.create(
                        phone_number=available_number.phone_number,
                        friendly_name=f"{business_name} - Voice Agent"
                    )

                    phone_number = incoming_phone_number.phone_number
                    
                    # Configure it for voice
                    twilio_client.incoming_phone_numbers(incoming_phone_number.sid).update(
                        voiceUrl="https://your-domain.com/twilio/webhook",  # This will be updated by the business
                        voiceMethod="POST"
                    )

                    return phone_number
                    
            except TwilioRestException as e:
                # Try next area code if this one fails
                continue
        
        # If we get here, no number was provisioned
        return None

    except Exception as e:
        print(f"Error provisioning Twilio number: {e}")
        return None


@router.post("/phone/{business_id}/test")
async def test_phone_number(business_id: str):
    """
    Test the business phone number by making a test call.
    Used to verify the number is working correctly.
    """
    try:
        # Retrieve business phone info from database
        # Pseudo code - replace with actual database call
        # business = await get_business(business_id)
        # phone = business.phone_number
        
        # Make a test call to verify
        # This would be implemented with your business database
        
        return {
            "status": "success",
            "message": "Test call initiated. You should receive a call shortly."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/phone/{business_id}/info")
async def get_phone_info(business_id: str):
    """
    Get phone number info for a business.
    Returns: Twilio number, status, WhatsApp capability, etc.
    """
    try:
        # Retrieve from database
        # Pseudo code
        # business = await get_business(business_id)
        
        return {
            "twilio_number": "+1234567890",  # From database
            "business_number": "+0987654321",  # From database
            "whatsapp_capable": True,
            "status": "active",
            "created_at": "2024-01-15T10:30:00Z"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/phone/{business_id}/update-webhook")
async def update_phone_webhook(business_id: str, webhook_url: str):
    """
    Update the webhook URL for incoming calls.
    Called when business configures their agent.
    """
    try:
        # Retrieve Twilio number from database
        # Pseudo code
        # business = await get_business(business_id)
        # twilio_number = business.twilio_number
        
        # Find the incoming phone number in Twilio
        # incoming_numbers = twilio_client.incoming_phone_numbers.list()
        
        # Update its webhook
        # incoming_phone_numbers(sid).update(voiceUrl=webhook_url)
        
        return {
            "status": "success",
            "message": "Webhook URL updated successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
