"""RAG Service - Retrieval Augmented Generation for voice agents."""

from typing import List, Dict, Optional
import json


class RAGService:
    """Service for integrating knowledge base with LLM responses."""

    def __init__(self, knowledge_base_manager, llm=None):
        """
        Initialize RAG Service.
        
        Args:
            knowledge_base_manager: KnowledgeBaseManager instance
            llm: LLM instance for generation
        """
        self.kb_manager = knowledge_base_manager
        self.llm = llm

    async def augmented_query(
        self,
        business_id: str,
        user_query: str,
        conversation_history: Optional[List[Dict]] = None,
        top_k: int = 3
    ) -> Dict:
        """
        Query with retrieval augmentation.
        
        Args:
            business_id: Business ID
            user_query: User's question
            conversation_history: Previous conversation messages
            top_k: Number of knowledge base results to retrieve
            
        Returns:
            Response with sources
        """
        # Step 1: Retrieve relevant knowledge
        relevant_docs = await self.kb_manager.query_knowledge_base(
            business_id=business_id,
            query=user_query,
            top_k=top_k
        )

        # Step 2: Build context from retrieved documents
        context = self._build_context(relevant_docs)

        # Step 3: Generate response using LLM with context
        response = await self._generate_response(
            user_query=user_query,
            context=context,
            conversation_history=conversation_history or []
        )

        return {
            'response': response,
            'sources': relevant_docs,
            'confidence': self._calculate_confidence(relevant_docs)
        }

    def _build_context(self, relevant_docs: List[Dict]) -> str:
        """Build context string from retrieved documents."""
        if not relevant_docs:
            return ""

        context_parts = ["Here is relevant information from the business knowledge base:\n"]

        for i, doc in enumerate(relevant_docs, 1):
            context_parts.append(f"\n{i}. {doc.get('text', '')}")
            
            # Add metadata if available
            if doc.get('filename'):
                context_parts.append(f"   (Source: {doc['filename']})")

        return '\n'.join(context_parts)

    async def _generate_response(
        self,
        user_query: str,
        context: str,
        conversation_history: List[Dict]
    ) -> str:
        """Generate response using LLM with retrieved context."""
        if not self.llm:
            return "I don't have enough information to answer that question."

        # Build prompt with context
        system_prompt = f"""You are a helpful business assistant. Use the following context to answer questions accurately.

Context:
{context}

Instructions:
1. Answer based on the context provided
2. If the context doesn't contain the answer, say "I don't have that information"
3. Be conversational and helpful
4. Ask follow-up questions to understand customer needs better
5. Collect relevant information for lead generation"""

        # Build message history
        messages = [{'role': 'system', 'content': system_prompt}]
        messages.extend(conversation_history)
        messages.append({'role': 'user', 'content': user_query})

        try:
            # Generate response
            response = await self.llm.generate(
                messages=messages,
                temperature=0.7,
                max_tokens=300
            )
            return response

        except Exception as e:
            print(f"Error generating response: {e}")
            return "I'm having trouble processing that right now. Could you rephrase your question?"

    def _calculate_confidence(self, relevant_docs: List[Dict]) -> float:
        """Calculate confidence score based on retrieval results."""
        if not relevant_docs:
            return 0.0

        # Simple confidence based on number of relevant docs and similarity scores
        if len(relevant_docs) >= 3:
            return 0.9
        elif len(relevant_docs) >= 2:
            return 0.7
        elif len(relevant_docs) >= 1:
            return 0.5
        else:
            return 0.0

    async def enhance_system_prompt(
        self,
        business_id: str,
        base_prompt: str,
        include_knowledge_summary: bool = True
    ) -> str:
        """
        Enhance agent's system prompt with knowledge base information.
        
        Args:
            business_id: Business ID
            base_prompt: Original system prompt
            include_knowledge_summary: Include KB summary in prompt
            
        Returns:
            Enhanced system prompt
        """
        if not include_knowledge_summary:
            return base_prompt

        # Get knowledge base summary
        kb_summary = await self.kb_manager.get_knowledge_summary(business_id)

        # Enhance prompt
        enhanced_prompt = f"""{base_prompt}

KNOWLEDGE BASE:
You have access to {kb_summary['ready_documents']} business documents with detailed information.
When customers ask questions:
1. Use this knowledge to provide accurate, specific answers
2. If you're unsure, say "Let me check on that for you"
3. Always be helpful and refer to official information when available

You can answer questions about:
- Business services and offerings
- Pricing and packages
- Policies and procedures
- Hours and availability
- Any other documented information"""

        return enhanced_prompt

    async def extract_intent(self, user_query: str) -> Dict:
        """
        Extract user intent from query.
        
        Returns:
            Intent classification and entities
        """
        if not self.llm:
            return {'intent': 'unknown', 'entities': {}}

        prompt = f"""Classify the user's intent and extract entities.

User query: "{user_query}"

Return JSON with:
{{
    "intent": "booking|inquiry|support|complaint|general",
    "entities": {{
        "service": "...",
        "date": "...",
        "time": "...",
        "other_info": "..."
    }}
}}"""

        try:
            response = await self.llm.generate(
                messages=[{'role': 'user', 'content': prompt}],
                temperature=0.1,
                request_json=True
            )
            return json.loads(response)

        except Exception as e:
            print(f"Error extracting intent: {e}")
            return {'intent': 'unknown', 'entities': {}}

    def should_query_knowledge_base(self, user_query: str) -> bool:
        """
        Determine if query should use knowledge base.
        
        Args:
            user_query: User's question
            
        Returns:
            True if KB should be queried
        """
        # Keywords that suggest knowledge base query
        kb_keywords = [
            'what', 'when', 'where', 'how', 'who', 'why',
            'tell me about', 'explain', 'information',
            'price', 'cost', 'hours', 'location', 'service',
            'policy', 'procedure', 'available'
        ]

        query_lower = user_query.lower()
        return any(keyword in query_lower for keyword in kb_keywords)
