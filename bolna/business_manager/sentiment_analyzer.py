"""Sentiment analysis and conversation insights."""

from typing import Dict, Optional, Tuple
import asyncio


class SentimentAnalyzer:
    """Analyze sentiment and engagement from conversations."""

    def __init__(self, llm=None):
        """
        Initialize Sentiment Analyzer.
        
        Args:
            llm: LLM for sentiment analysis
        """
        self.llm = llm

        # Simple keyword-based sentiment
        self.positive_words = {
            'good', 'great', 'excellent', 'wonderful', 'perfect',
            'amazing', 'awesome', 'fantastic', 'love', 'like',
            'happy', 'pleased', 'interested', 'yes', 'sure',
            'absolutely', 'definitely', 'exactly', 'impressive'
        }

        self.negative_words = {
            'bad', 'terrible', 'awful', 'horrible', 'poor',
            'disgusting', 'hated', 'dislike', 'angry', 'upset',
            'disappointed', 'frustrated', 'no', 'never',
            'wrong', 'problem', 'issue', 'complaint', 'cancel'
        }

        self.neutral_words = {
            'okay', 'alright', 'fine', 'nothing', 'some',
            'maybe', 'perhaps', 'sort of', 'kind of'
        }

    async def analyze_transcript(self, transcript: str) -> Dict:
        """
        Analyze sentiment and insights from conversation.
        
        Args:
            transcript: Conversation transcript
            
        Returns:
            Sentiment analysis results
        """
        if self.llm:
            return await self._llm_analysis(transcript)
        else:
            return self._keyword_analysis(transcript)

    async def _llm_analysis(self, transcript: str) -> Dict:
        """Use LLM for sentiment analysis."""
        analysis_prompt = f"""Analyze the sentiment and customer engagement in this conversation.

Provide analysis in JSON format with:
1. overall_sentiment: (positive/neutral/negative)
2. sentiment_score: (0-1, where 1 is most positive)
3. customer_engagement: (low/medium/high)
4. agent_performance: (low/medium/high)
5. key_sentiment_indicators: (list of phrases showing sentiment)
6. customer_satisfaction_level: (dissatisfied/neutral/satisfied)
7. likelihood_of_conversion: (0-1 probability)
8. pain_points_mentioned: (list)
9. buying_signals: (list)

Conversation:
{transcript}

Return ONLY valid JSON."""

        try:
            response = await self.llm.generate(
                messages=[{'role': 'user', 'content': analysis_prompt}],
                temperature=0.1,
                request_json=True
            )
            return response
        except Exception as e:
            print(f"Error in LLM sentiment analysis: {e}")
            return self._keyword_analysis(transcript)

    def _keyword_analysis(self, transcript: str) -> Dict:
        """Basic sentiment analysis using keywords."""
        lower = transcript.lower()
        words = lower.split()

        positive_count = sum(1 for w in words if w.strip('.,!?') in self.positive_words)
        negative_count = sum(1 for w in words if w.strip('.,!?') in self.negative_words)
        neutral_count = sum(1 for w in words if w.strip('.,!?') in self.neutral_words)

        total = positive_count + negative_count + neutral_count
        if total == 0:
            total = 1

        sentiment_score = (positive_count - negative_count) / max(len(words), 1)
        sentiment_score = max(0, min(1, (sentiment_score + 1) / 2))  # Normalize to 0-1

        if positive_count > negative_count * 1.5:
            sentiment = 'positive'
        elif negative_count > positive_count * 1.5:
            sentiment = 'negative'
        else:
            sentiment = 'neutral'

        # Estimate engagement based on word count
        words_count = len([w for w in words if len(w) > 2])
        if words_count > 100:
            engagement = 'high'
        elif words_count > 30:
            engagement = 'medium'
        else:
            engagement = 'low'

        return {
            'overall_sentiment': sentiment,
            'sentiment_score': round(sentiment_score, 2),
            'customer_engagement': engagement,
            'positive_words_count': positive_count,
            'negative_words_count': negative_count,
            'word_count': words_count
        }

    async def calculate_customer_satisfaction(
        self,
        sentiment_score: float,
        engagement_level: str,
        required_info_captured: float
    ) -> Tuple[str, float]:
        """
        Calculate customer satisfaction level.
        
        Returns:
            (satisfaction_level, score)
        """
        # Weighted calculation
        score = (
            sentiment_score * 0.5 +
            (1.0 if engagement_level == 'high' else 0.5 if engagement_level == 'medium' else 0.2) * 0.3 +
            required_info_captured * 0.2
        )

        if score > 0.75:
            satisfaction = 'very_satisfied'
        elif score > 0.6:
            satisfaction = 'satisfied'
        elif score > 0.4:
            satisfaction = 'neutral'
        else:
            satisfaction = 'dissatisfied'

        return satisfaction, round(score, 2)

    def get_agent_performance_score(
        self,
        transcript: str,
        call_duration: int,
        lead_info_captured: float
    ) -> Dict:
        """
        Score agent performance.
        
        Returns:
            Performance metrics
        """
        lower = transcript.lower()

        # Professionalism
        professional_phrases = [
            'thank you', 'please', 'let me', 'how can i help',
            'would you like', 'can i help', 'appreciate'
        ]
        professionalism = sum(
            1 for phrase in professional_phrases if phrase in lower
        ) / len(professional_phrases)

        # Clarity - length of agent responses
        avg_response_length = len(transcript) / max(call_duration / 60, 1)  # chars per minute
        clarity = min(1.0, avg_response_length / 500)  # Optimal around 500 chars/min

        # Information gathering
        info_score = lead_info_captured

        # Overall performance
        overall_score = (
            (clarity * 0.3 +
             professionalism * 0.4 +
             info_score * 0.3)
        )

        performance_level = (
            'excellent' if overall_score > 0.8
            else 'good' if overall_score > 0.6
            else 'average' if overall_score > 0.4
            else 'poor'
        )

        return {
            'overall_performance_score': round(overall_score, 2),
            'performance_level': performance_level,
            'clarity_score': round(clarity, 2),
            'professionalism_score': round(professionalism, 2),
            'information_gathering_score': round(info_score, 2)
        }
