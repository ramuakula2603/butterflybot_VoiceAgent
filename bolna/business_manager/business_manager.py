"""Business Manager - Handle business profile creation and management."""

import uuid
import json
from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel, EmailStr


class BusinessProfile(BaseModel):
    """Business profile model."""
    business_id: str
    business_name: str
    industry: str  # dental, real_estate, restaurant, saas, etc.
    contact_email: EmailStr
    country: str
    timezone: str  # e.g., "America/New_York"
    languages: List[str] = ["en"]  # Default to English
    api_keys: Dict = {}  # Twilio, Deepgram, etc.
    description: Optional[str] = None
    website: Optional[str] = None
    phone_number: Optional[str] = None
    team_size: Optional[int] = None
    created_at: str
    updated_at: str
    status: str = "active"  # active, suspended, trial


class BusinessManager:
    """Manages business profiles and configurations."""

    def __init__(self, redis_client=None, db_client=None):
        """
        Initialize Business Manager.
        
        Args:
            redis_client: Redis connection for caching
            db_client: Database connection for persistence
        """
        self.redis = redis_client
        self.db = db_client

    async def create_business(self, business_data: Dict) -> Dict:
        """
        Create a new business profile.
        
        Args:
            business_data: Business information
            
        Returns:
            Business profile with ID
        """
        business_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        business = BusinessProfile(
            business_id=business_id,
            business_name=business_data.get('business_name'),
            industry=business_data.get('industry'),
            contact_email=business_data.get('contact_email'),
            country=business_data.get('country', 'US'),
            timezone=business_data.get('timezone', 'UTC'),
            languages=business_data.get('languages', ['en']),
            description=business_data.get('description'),
            website=business_data.get('website'),
            phone_number=business_data.get('phone_number'),
            team_size=business_data.get('team_size'),
            created_at=now,
            updated_at=now
        )

        # Store in cache
        if self.redis:
            await self.redis.set(
                f"business:{business_id}",
                business.model_dump_json(),
                ex=86400 * 30  # 30 days TTL
            )

        # Store in database if available
        if self.db:
            await self.db.insert('businesses', business.model_dump())

        return business.model_dump()

    async def get_business(self, business_id: str) -> Optional[Dict]:
        """Get business profile by ID."""
        # Try cache first
        if self.redis:
            cached = await self.redis.get(f"business:{business_id}")
            if cached:
                return json.loads(cached)

        # Try database
        if self.db:
            business = await self.db.find_one('businesses', {'business_id': business_id})
            if business:
                return business

        return None

    async def update_business(self, business_id: str, updates: Dict) -> Dict:
        """Update business profile."""
        updates['updated_at'] = datetime.utcnow().isoformat()

        if self.redis:
            business = await self.get_business(business_id)
            if business:
                business.update(updates)
                await self.redis.set(
                    f"business:{business_id}",
                    json.dumps(business),
                    ex=86400 * 30
                )

        if self.db:
            await self.db.update_one(
                'businesses',
                {'business_id': business_id},
                updates
            )

        return await self.get_business(business_id)

    async def add_api_key(
        self,
        business_id: str,
        provider: str,
        api_key: str,
        api_secret: Optional[str] = None
    ) -> Dict:
        """
        Add API key for a provider (Twilio, Deepgram, etc.).
        
        Args:
            business_id: Business ID
            provider: Provider name (twilio, deepgram, elevenlabs, etc.)
            api_key: API key
            api_secret: Optional API secret
        """
        business = await self.get_business(business_id)
        if not business:
            raise ValueError(f"Business {business_id} not found")

        if 'api_keys' not in business:
            business['api_keys'] = {}

        business['api_keys'][provider] = {
            'key': api_key,
            'secret': api_secret if api_secret else '',
            'added_at': datetime.utcnow().isoformat()
        }

        return await self.update_business(business_id, business)

    async def list_businesses_by_industry(self, industry: str) -> List[Dict]:
        """Get all businesses in a specific industry."""
        if self.db:
            businesses = await self.db.find('businesses', {'industry': industry})
            return list(businesses)
        return []

    async def delete_business(self, business_id: str) -> bool:
        """Delete a business profile."""
        if self.redis:
            await self.redis.delete(f"business:{business_id}")

        if self.db:
            await self.db.delete_one('businesses', {'business_id': business_id})

        return True

    async def get_business_stats(self, business_id: str) -> Dict:
        """Get statistics for a business."""
        stats = {
            'total_agents': 0,
            'total_calls': 0,
            'total_leads': 0,
            'calls_this_month': 0,
            'leads_this_month': 0,
            'average_call_duration': 0,
            'average_lead_quality': 0
        }

        if self.db:
            # These would be actual queries to your database
            # This is a template for what stats you might want
            business = await self.get_business(business_id)
            if business:
                # Add real queries here based on your schema
                pass

        return stats
