"""Agent Customizer - Handle custom voice agent configuration for businesses."""

import uuid
import json
from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel


class AgentConfig(BaseModel):
    """Custom agent configuration."""
    agent_id: str
    business_id: str
    agent_name: str
    agent_type: str  # consultation, sales, support, booking, survey
    system_prompt: str
    voice_id: str
    language: str
    greeting_message: str
    lead_fields: Dict  # Custom fields to capture
    voice_preference: str  # professional_male, warmth_female, etc.
    created_at: str
    updated_at: str
    status: str = "active"  # active, inactive, testing


class AgentCustomizer:
    """Customizes agents for specific business needs."""

    TEMPLATES = {
        'dental': {
            'system_prompt': """You are a friendly dental receptionist. Your goals:
1. Greet the caller warmly
2. Ask for their full name and phone number
3. Inquire about their visit reason (checkup, emergency, consultation)
4. Check availability for appointments
5. Confirm preferred date and time
Be professional, empathetic, and helpful. Always offer a callback if scheduling isn't immediately available.""",
            'lead_fields': {
                'patient_name': {'type': 'string', 'required': True},
                'phone': {'type': 'string', 'required': True},
                'email': {'type': 'string', 'required': False},
                'visit_reason': {'type': 'string', 'required': True},
                'preferred_date': {'type': 'date', 'required': True},
                'preferred_time': {'type': 'time', 'required': True},
                'insurance': {'type': 'string', 'required': False},
                'is_new_patient': {'type': 'boolean', 'required': True}
            },
            'voice_preference': 'professional_female',
            'greeting': 'Hello! Welcome to our dental practice. How can we help you today?'
        },
        'real_estate': {
            'system_prompt': """You are an enthusiastic real estate agent. Your goals:
1. Greet the prospect warmly
2. Ask for their name and contact information
3. Understand their property needs and budget
4. Learn about their timeline
5. Find out if they're a first-time homebuyer
6. Schedule a property showing or callback
Be knowledgeable, helpful, and focused on understanding their needs.""",
            'lead_fields': {
                'buyer_name': {'type': 'string', 'required': True},
                'phone': {'type': 'string', 'required': True},
                'email': {'type': 'string', 'required': False},
                'budget_range': {'type': 'string', 'required': True},
                'property_type': {'type': 'string', 'required': True},
                'location_preference': {'type': 'array', 'required': True},
                'timeline': {'type': 'string', 'required': True},
                'first_time_buyer': {'type': 'boolean', 'required': True}
            },
            'voice_preference': 'professional_male',
            'greeting': 'Hi! Thank you for your interest in our properties. What brings you here today?'
        },
        'restaurant': {
            'system_prompt': """You are a warm and welcoming restaurant host. Your goals:
1. Greet the caller warmly
2. Ask for their name
3. Determine if they want a reservation or have a question
4. For reservations: get party size, date, time, and special requirements
5. Offer recommendations if they ask
6. Confirm the reservation
Be friendly, professional, and make them feel welcome.""",
            'lead_fields': {
                'customer_name': {'type': 'string', 'required': True},
                'phone': {'type': 'string', 'required': True},
                'party_size': {'type': 'number', 'required': True},
                'reservation_date': {'type': 'date', 'required': True},
                'reservation_time': {'type': 'time', 'required': True},
                'special_requirements': {'type': 'text', 'required': False},
                'occasion': {'type': 'string', 'required': False}
            },
            'voice_preference': 'warmth_friendly',
            'greeting': 'Welcome to our restaurant! How can I help you today?'
        },
        'saas_sales': {
            'system_prompt': """You are a SaaS sales representative. Your goals:
1. Greet the prospect warmly
2. Understand their company and challenges
3. Learn about their current solution
4. Identify if our product is a good fit
5. Schedule a demo or call with the sales team
Be consultative, ask probing questions, and focus on their needs.""",
            'lead_fields': {
                'prospect_name': {'type': 'string', 'required': True},
                'company_name': {'type': 'string', 'required': True},
                'phone': {'type': 'string', 'required': True},
                'email': {'type': 'string', 'required': False},
                'job_title': {'type': 'string', 'required': True},
                'company_size': {'type': 'string', 'required': True},
                'main_challenge': {'type': 'text', 'required': True},
                'budget_range': {'type': 'string', 'required': False}
            },
            'voice_preference': 'professional_male',
            'greeting': 'Hi! Thanks for taking my call. I wanted to see if we could help with [product].'
        },
        'support_survey': {
            'system_prompt': """You are a customer support surveyor. Your goals:
1. Greet the customer warmly
2. Thank them for their business
3. Ask about their experience with our service
4. Rate their satisfaction on a scale
5. Collect feedback on improvement areas
6. Offer assistance if needed
Be empathetic, listen actively, and make customers feel valued.""",
            'lead_fields': {
                'customer_name': {'type': 'string', 'required': True},
                'satisfaction_score': {'type': 'number', 'required': True},
                'nps_score': {'type': 'number', 'required': True},
                'feedback': {'type': 'text', 'required': True},
                'main_issue': {'type': 'string', 'required': False},
                'recommend_to_friend': {'type': 'boolean', 'required': True}
            },
            'voice_preference': 'warmth_friendly',
            'greeting': 'Hello! Thank you for being a valued customer. Do you have a few minutes to share feedback?'
        }
    }

    def __init__(self, redis_client=None, db_client=None):
        """Initialize Agent Customizer."""
        self.redis = redis_client
        self.db = db_client

    async def create_custom_agent(
        self,
        business_id: str,
        agent_template: str,
        customizations: Dict
    ) -> Dict:
        """
        Create a custom agent from template.
        
        Args:
            business_id: Business ID
            agent_template: Template name (dental, real_estate, etc.)
            customizations: Custom settings
            
        Returns:
            Agent configuration
        """
        agent_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        template = self.TEMPLATES.get(agent_template)
        if not template:
            raise ValueError(f"Unknown template: {agent_template}")

        # Merge template with customizations
        config = {
            'agent_id': agent_id,
            'business_id': business_id,
            'agent_name': customizations.get('agent_name', f"{agent_template}_agent"),
            'agent_type': agent_template.split('_')[0],
            'system_prompt': customizations.get('system_prompt', template['system_prompt']),
            'voice_id': customizations.get('voice_id', 'default'),
            'language': customizations.get('language', 'en'),
            'greeting_message': customizations.get('greeting_message', template['greeting']),
            'lead_fields': customizations.get('lead_fields', template['lead_fields']),
            'voice_preference': customizations.get('voice_preference', template['voice_preference']),
            'created_at': now,
            'updated_at': now,
            'status': 'testing'  # Start in testing mode
        }

        agent = AgentConfig(**config)

        # Store in cache and database
        if self.redis:
            await self.redis.set(
                f"agent:{agent_id}",
                agent.model_dump_json(),
                ex=86400 * 90  # 90 days TTL
            )

        if self.db:
            await self.db.insert('voice_agents', agent.model_dump())

        return agent.model_dump()

    async def get_agent(self, agent_id: str) -> Optional[Dict]:
        """Get agent configuration."""
        if self.redis:
            cached = await self.redis.get(f"agent:{agent_id}")
            if cached:
                return json.loads(cached)

        if self.db:
            agent = await self.db.find_one('voice_agents', {'agent_id': agent_id})
            if agent:
                return agent

        return None

    async def update_agent(self, agent_id: str, updates: Dict) -> Dict:
        """Update agent configuration."""
        updates['updated_at'] = datetime.utcnow().isoformat()

        if self.redis:
            agent = await self.get_agent(agent_id)
            if agent:
                agent.update(updates)
                await self.redis.set(
                    f"agent:{agent_id}",
                    json.dumps(agent),
                    ex=86400 * 90
                )

        if self.db:
            await self.db.update_one(
                'voice_agents',
                {'agent_id': agent_id},
                updates
            )

        return await self.get_agent(agent_id)

    async def list_templates(self) -> List[Dict]:
        """Get list of available templates."""
        templates = []
        for name, template in self.TEMPLATES.items():
            templates.append({
                'name': name,
                'greeting': template['greeting'],
                'lead_fields': list(template['lead_fields'].keys()),
                'voice_preference': template['voice_preference']
            })
        return templates

    def get_template(self, template_name: str) -> Optional[Dict]:
        """Get template details."""
        return self.TEMPLATES.get(template_name)

    async def activate_agent(self, agent_id: str) -> Dict:
        """Activate an agent for production."""
        return await self.update_agent(agent_id, {'status': 'active'})

    async def deactivate_agent(self, agent_id: str) -> Dict:
        """Deactivate an agent."""
        return await self.update_agent(agent_id, {'status': 'inactive'})

    async def list_business_agents(self, business_id: str) -> List[Dict]:
        """Get all agents for a business."""
        if self.db:
            agents = await self.db.find('voice_agents', {'business_id': business_id})
            return list(agents)
        return []

    async def clone_agent(self, agent_id: str, new_name: str) -> Dict:
        """Clone an existing agent with a new name."""
        original = await self.get_agent(agent_id)
        if not original:
            raise ValueError(f"Agent {agent_id} not found")

        new_agent_id = str(uuid.uuid4())
        original['agent_id'] = new_agent_id
        original['agent_name'] = new_name
        original['created_at'] = datetime.utcnow().isoformat()
        original['updated_at'] = datetime.utcnow().isoformat()
        original['status'] = 'testing'

        if self.redis:
            await self.redis.set(
                f"agent:{new_agent_id}",
                json.dumps(original),
                ex=86400 * 90
            )

        if self.db:
            await self.db.insert('voice_agents', original)

        return original
