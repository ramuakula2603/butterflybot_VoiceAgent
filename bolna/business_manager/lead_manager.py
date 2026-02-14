"""Lead Manager - Handle lead capture, storage, and scoring."""

import uuid
import json
from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel


class Lead(BaseModel):
    """Lead model."""
    lead_id: str
    business_id: str
    agent_id: str
    customer_phone: str
    customer_name: Optional[str] = None
    customer_email: Optional[str] = None
    conversation_transcript: Optional[str] = None
    lead_fields: Dict = {}
    call_duration_seconds: int = 0
    sentiment_score: float = 0.5  # 0-1
    lead_quality: str = "warm"  # hot, warm, cold
    created_at: str
    updated_at: str
    status: str = "new"  # new, contacted, qualified, closed


class LeadManager:
    """Manages leads captured from voice conversations."""

    def __init__(self, redis_client=None, db_client=None):
        """Initialize Lead Manager."""
        self.redis = redis_client
        self.db = db_client

    async def create_lead(
        self,
        business_id: str,
        agent_id: str,
        customer_phone: str,
        customer_name: Optional[str] = None
    ) -> Dict:
        """
        Create a new lead record.
        
        Args:
            business_id: Business ID
            agent_id: Agent ID
            customer_phone: Customer's phone number
            customer_name: Customer's name (optional)
            
        Returns:
            Lead record
        """
        lead_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        lead = Lead(
            lead_id=lead_id,
            business_id=business_id,
            agent_id=agent_id,
            customer_phone=customer_phone,
            customer_name=customer_name,
            created_at=now,
            updated_at=now
        )

        # Store in cache
        if self.redis:
            await self.redis.set(
                f"lead:{lead_id}",
                lead.model_dump_json(),
                ex=86400 * 90  # 90 days TTL
            )

        # Store in database
        if self.db:
            await self.db.insert('leads', lead.model_dump())

        return lead.model_dump()

    async def get_lead(self, lead_id: str) -> Optional[Dict]:
        """Get lead by ID."""
        if self.redis:
            cached = await self.redis.get(f"lead:{lead_id}")
            if cached:
                return json.loads(cached)

        if self.db:
            lead = await self.db.find_one('leads', {'lead_id': lead_id})
            if lead:
                return lead

        return None

    async def update_lead(self, lead_id: str, updates: Dict) -> Dict:
        """Update lead information."""
        updates['updated_at'] = datetime.utcnow().isoformat()

        if self.redis:
            lead = await self.get_lead(lead_id)
            if lead:
                lead.update(updates)
                await self.redis.set(
                    f"lead:{lead_id}",
                    json.dumps(lead),
                    ex=86400 * 90
                )

        if self.db:
            await self.db.update_one('leads', {'lead_id': lead_id}, updates)

        return await self.get_lead(lead_id)

    async def enrich_lead(
        self,
        lead_id: str,
        transcript: str,
        call_duration: int,
        extracted_fields: Dict,
        sentiment_score: float
    ) -> Dict:
        """
        Enrich lead with conversation data.
        
        Args:
            lead_id: Lead ID
            transcript: Call transcript
            call_duration: Call duration in seconds
            extracted_fields: Extracted lead fields from conversation
            sentiment_score: Sentiment analysis score (0-1)
            
        Returns:
            Updated lead
        """
        # Calculate lead quality
        lead_quality = self._calculate_lead_quality(
            sentiment_score,
            extracted_fields,
            call_duration
        )

        updates = {
            'conversation_transcript': transcript,
            'call_duration_seconds': call_duration,
            'lead_fields': extracted_fields,
            'sentiment_score': sentiment_score,
            'lead_quality': lead_quality
        }

        return await self.update_lead(lead_id, updates)

    def _calculate_lead_quality(
        self,
        sentiment_score: float,
        extracted_fields: Dict,
        call_duration: int
    ) -> str:
        """
        Calculate lead quality score.
        
        Args:
            sentiment_score: Sentiment score (0-1)
            extracted_fields: Extracted lead information
            call_duration: Call duration
            
        Returns:
            Quality level: 'hot', 'warm', or 'cold'
        """
        # Information completeness: % of fields filled
        info_completeness = len(extracted_fields) / max(len(extracted_fields), 1)

        # Engagement: based on call duration (prefer 2-10 min calls)
        if call_duration < 30:  # Too short
            engagement = 0.3
        elif call_duration > 600:  # Too long
            engagement = 0.6
        else:  # Ideal range
            engagement = 0.8 + (min(call_duration / 600, 1) * 0.2)

        # Calculate composite score
        lead_score = (
            sentiment_score * 0.4 +
            info_completeness * 0.3 +
            engagement * 0.3
        )

        # Determine quality
        if lead_score > 0.7 and sentiment_score > 0.6:
            return "hot"
        elif lead_score > 0.5:
            return "warm"
        else:
            return "cold"

    async def list_business_leads(
        self,
        business_id: str,
        status: Optional[str] = None,
        quality: Optional[str] = None,
        limit: int = 100,
        offset: int = 0
    ) -> Dict:
        """
        Get leads for a business with filtering.
        
        Args:
            business_id: Business ID
            status: Filter by status (new, contacted, qualified, closed)
            quality: Filter by quality (hot, warm, cold)
            limit: Number of results
            offset: Pagination offset
            
        Returns:
            List of leads with pagination info
        """
        query = {'business_id': business_id}

        if status:
            query['status'] = status

        if quality:
            query['lead_quality'] = quality

        if self.db:
            leads = await self.db.find(
                'leads',
                query,
                limit=limit,
                skip=offset,
                sort=[('created_at', -1)]
            )
            total = await self.db.count('leads', query)

            return {
                'leads': list(leads),
                'total': total,
                'limit': limit,
                'offset': offset,
                'pages': (total + limit - 1) // limit
            }

        return {'leads': [], 'total': 0}

    async def get_business_lead_stats(self, business_id: str) -> Dict:
        """Get statistics for leads of a business."""
        if not self.db:
            return {}

        total_leads = await self.db.count('leads', {'business_id': business_id})
        hot_leads = await self.db.count(
            'leads',
            {'business_id': business_id, 'lead_quality': 'hot'}
        )
        warm_leads = await self.db.count(
            'leads',
            {'business_id': business_id, 'lead_quality': 'warm'}
        )
        cold_leads = await self.db.count(
            'leads',
            {'business_id': business_id, 'lead_quality': 'cold'}
        )

        # Average sentiment
        leads = await self.db.find('leads', {'business_id': business_id})
        sentiments = [lead.get('sentiment_score', 0.5) for lead in leads]
        avg_sentiment = sum(sentiments) / len(sentiments) if sentiments else 0.5

        # Average call duration
        call_durations = [lead.get('call_duration_seconds', 0) for lead in leads]
        avg_call_duration = sum(call_durations) / len(call_durations) if call_durations else 0

        return {
            'total_leads': total_leads,
            'hot_leads': hot_leads,
            'warm_leads': warm_leads,
            'cold_leads': cold_leads,
            'average_sentiment': round(avg_sentiment, 2),
            'average_call_duration': int(avg_call_duration),
            'hot_lead_percentage': round((hot_leads / total_leads * 100) if total_leads > 0 else 0, 1),
            'conversion_potential': round((hot_leads + warm_leads) / total_leads if total_leads > 0 else 0, 2)
        }

    async def update_lead_status(self, lead_id: str, status: str) -> Dict:
        """Update lead status (contacted, qualified, closed, etc.)."""
        valid_statuses = ['new', 'contacted', 'qualified', 'closed']
        if status not in valid_statuses:
            raise ValueError(f"Invalid status. Must be one of: {valid_statuses}")

        return await self.update_lead(lead_id, {'status': status})

    async def export_leads_csv(self, business_id: str) -> str:
        """
        Export leads as CSV string.
        
        Returns:
            CSV formatted string
        """
        if not self.db:
            return ""

        leads = await self.db.find('leads', {'business_id': business_id})

        # Build CSV
        csv_lines = [
            "Lead ID,Business ID,Customer Name,Phone,Email,Quality,Sentiment,Call Duration,Status,Created At"
        ]

        for lead in leads:
            line = f"{lead['lead_id']},"\
                   f"{lead['business_id']},"\
                   f"{lead.get('customer_name', '')},"\
                   f"{lead['customer_phone']},"\
                   f"{lead.get('customer_email', '')},"\
                   f"{lead['lead_quality']},"\
                   f"{lead['sentiment_score']},"\
                   f"{lead['call_duration_seconds']},"\
                   f"{lead['status']},"\
                   f"{lead['created_at']}"
            csv_lines.append(line)

        return "\n".join(csv_lines)

    async def delete_lead(self, lead_id: str) -> bool:
        """Delete a lead."""
        if self.redis:
            await self.redis.delete(f"lead:{lead_id}")

        if self.db:
            await self.db.delete_one('leads', {'lead_id': lead_id})

        return True
