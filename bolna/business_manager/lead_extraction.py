"""Lead extraction from conversation transcripts using LLM."""

from typing import Dict, List, Optional
import json


class LeadExtractor:
    """Extract structured lead information from conversation transcripts."""

    def __init__(self, llm=None):
        """
        Initialize Lead Extractor.
        
        Args:
            llm: LLM instance for extraction (can use OpenAI, Cohere, etc.)
        """
        self.llm = llm

    async def extract_lead_info(
        self,
        transcript: str,
        lead_fields: Dict,
        agent_context: Optional[Dict] = None
    ) -> Dict:
        """
        Extract lead information from transcript.
        
        Args:
            transcript: Call transcript
            lead_fields: Schema of fields to extract
            agent_context: Agent configuration for extraction hints
            
        Returns:
            Extracted lead fields
        """
        if not self.llm:
            return self._basic_extraction(transcript, lead_fields)

        # Build extraction prompt
        field_descriptions = json.dumps(lead_fields, indent=2)

        extraction_prompt = f"""Extract the following information from the conversation:

Available fields to extract:
{field_descriptions}

Conversation:
{transcript}

Special instructions:
1. Only extract fields that are explicitly mentioned or clearly implied
2. Return NULL for fields not found
3. Be conservative and accurate
4. Return valid JSON format

Return ONLY valid JSON with the extracted fields."""

        try:
            response = await self.llm.generate(
                messages=[{'role': 'user', 'content': extraction_prompt}],
                temperature=0.1,  # Low temp for accurate extraction
                request_json=True
            )

            # Parse JSON response
            extracted = json.loads(response)
            return self._validate_fields(extracted, lead_fields)

        except Exception as e:
            print(f"Error extracting lead info: {e}")
            return self._basic_extraction(transcript, lead_fields)

    def _basic_extraction(self, transcript: str, lead_fields: Dict) -> Dict:
        """
        Basic extraction using pattern matching.
        Falls back when LLM is not available.
        """
        extracted = {}

        # Convert transcript to lowercase for searching
        lower_transcript = transcript.lower()

        for field_name, field_schema in lead_fields.items():
            if field_schema['type'] == 'string':
                # Try to find common patterns
                if 'name' in field_name.lower():
                    # Extract names (simple: first capitalized sequence)
                    words = [w for w in transcript.split() if w[0].isupper()]
                    extracted[field_name] = words[0] if words else None

                elif 'phone' in field_name.lower() or 'number' in field_name.lower():
                    # Extract phone numbers
                    import re
                    phones = re.findall(r'\b\d{10,}\b|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b', transcript)
                    extracted[field_name] = phones[0] if phones else None

                elif 'email' in field_name.lower():
                    # Extract emails
                    import re
                    emails = re.findall(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', transcript)
                    extracted[field_name] = emails[0] if emails else None
                else:
                    extracted[field_name] = None

            elif field_schema['type'] in ['date', 'time']:
                extracted[field_name] = None

            elif field_schema['type'] == 'number':
                extracted[field_name] = None

            elif field_schema['type'] == 'boolean':
                # Check for yes/no patterns
                yes_pattern = r'\b(yes|yeah|sure|okay|yep|confirmed)\b'
                import re
                extracted[field_name] = bool(re.search(yes_pattern, lower_transcript))

            elif field_schema['type'] == 'array':
                extracted[field_name] = []

            else:
                extracted[field_name] = None

        return extracted

    def _validate_fields(self, extracted: Dict, schema: Dict) -> Dict:
        """Validate extracted fields against schema."""
        validated = {}

        for field_name, field_schema in schema.items():
            value = extracted.get(field_name)

            # Handle required fields
            if field_schema.get('required', False) and value is None:
                # Could log a warning here
                pass

            validated[field_name] = value

        return validated

    async def extract_key_phrases(self, transcript: str) -> List[str]:
        """Extract key phrases and topics from conversation."""
        if not self.llm:
            return []

        prompt = f"""Extract key phrases, topics, and important points from this conversation.
Return as a JSON array of strings.

Conversation:
{transcript}

Return ONLY a JSON array of key phrases."""

        try:
            response = await self.llm.generate(
                messages=[{'role': 'user', 'content': prompt}],
                temperature=0.1,
                request_json=True
            )
            return json.loads(response)
        except Exception as e:
            print(f"Error extracting key phrases: {e}")
            return []

    def get_extraction_confidence(
        self,
        extracted: Dict,
        schema: Dict
    ) -> float:
        """
        Calculate confidence score for extraction.
        
        Returns:
            Score 0-1 indicating extraction confidence
        """
        required_fields = [
            f for f, s in schema.items() if s.get('required', False)
        ]

        if not required_fields:
            return 0.5

        filled_required = sum(
            1 for f in required_fields if extracted.get(f) is not None
        )

        confidence = filled_required / len(required_fields)
        return round(confidence, 2)
