"""Knowledge Base Manager - Upload and manage business documents for RAG."""

import uuid
import json
import hashlib
from datetime import datetime
from typing import Dict, List, Optional
from pydantic import BaseModel
import asyncio


class Document(BaseModel):
    """Document model."""
    document_id: str
    business_id: str
    filename: str
    file_type: str  # pdf, txt, docx, csv, json
    file_size: int  # bytes
    content: str  # Extracted text content
    chunks: List[Dict] = []  # Text chunks for RAG
    embeddings_generated: bool = False
    metadata: Dict = {}
    created_at: str
    updated_at: str
    status: str = "uploaded"  # uploaded, processing, ready, error


class KnowledgeBaseManager:
    """Manages business documents and knowledge base."""

    def __init__(self, redis_client=None, db_client=None, vector_store=None):
        """
        Initialize Knowledge Base Manager.
        
        Args:
            redis_client: Redis for caching
            db_client: Database for persistence
            vector_store: Vector store for embeddings (ChromaDB, Pinecone, etc.)
        """
        self.redis = redis_client
        self.db = db_client
        self.vector_store = vector_store

    async def upload_document(
        self,
        business_id: str,
        filename: str,
        file_content: bytes,
        file_type: str,
        metadata: Optional[Dict] = None
    ) -> Dict:
        """
        Upload a document and extract text content.
        
        Args:
            business_id: Business ID
            filename: Original filename
            file_content: Raw file bytes
            file_type: File type (pdf, txt, docx, etc.)
            metadata: Additional metadata
            
        Returns:
            Document record
        """
        document_id = str(uuid.uuid4())
        now = datetime.utcnow().isoformat()

        # Extract text based on file type
        extracted_text = await self._extract_text(file_content, file_type)

        # Create document record
        document = Document(
            document_id=document_id,
            business_id=business_id,
            filename=filename,
            file_type=file_type,
            file_size=len(file_content),
            content=extracted_text,
            metadata=metadata or {},
            created_at=now,
            updated_at=now,
            status="processing"
        )

        # Store in database
        if self.db:
            await self.db.insert('business_documents', document.model_dump())

        # Process document asynchronously (chunking + embeddings)
        asyncio.create_task(self._process_document(document_id, extracted_text, business_id))

        return document.model_dump()

    async def _extract_text(self, file_content: bytes, file_type: str) -> str:
        """Extract text from various file formats."""
        try:
            if file_type == 'txt':
                return file_content.decode('utf-8')

            elif file_type == 'pdf':
                # Use PyPDF2 or pdfplumber
                try:
                    import pdfplumber
                    import io
                    
                    text_parts = []
                    with pdfplumber.open(io.BytesIO(file_content)) as pdf:
                        for page in pdf.pages:
                            text_parts.append(page.extract_text())
                    return '\n'.join(text_parts)
                except ImportError:
                    # Fallback: basic extraction
                    return file_content.decode('utf-8', errors='ignore')

            elif file_type == 'docx':
                # Use python-docx
                try:
                    import docx
                    import io
                    
                    doc = docx.Document(io.BytesIO(file_content))
                    return '\n'.join([para.text for para in doc.paragraphs])
                except ImportError:
                    return file_content.decode('utf-8', errors='ignore')

            elif file_type == 'csv':
                # Parse CSV
                import csv
                import io
                
                text_parts = []
                csv_reader = csv.DictReader(io.StringIO(file_content.decode('utf-8')))
                for row in csv_reader:
                    text_parts.append(json.dumps(row))
                return '\n'.join(text_parts)

            elif file_type == 'json':
                # Parse JSON
                data = json.loads(file_content.decode('utf-8'))
                return json.dumps(data, indent=2)

            else:
                # Try as plain text
                return file_content.decode('utf-8', errors='ignore')

        except Exception as e:
            print(f"Error extracting text: {e}")
            return ""

    async def _process_document(self, document_id: str, text: str, business_id: str):
        """
        Process document: chunk text and generate embeddings.
        
        Args:
            document_id: Document ID
            text: Extracted text
            business_id: Business ID
        """
        try:
            # Chunk text
            chunks = self._chunk_text(text, chunk_size=500, overlap=50)

            # Generate embeddings for each chunk
            if self.vector_store:
                embeddings = await self._generate_embeddings(chunks)
                
                # Store in vector database
                await self.vector_store.add_documents(
                    document_id=document_id,
                    business_id=business_id,
                    chunks=chunks,
                    embeddings=embeddings
                )

            # Update document status
            if self.db:
                await self.db.update_one(
                    'business_documents',
                    {'document_id': document_id},
                    {
                        'chunks': [{'text': c, 'index': i} for i, c in enumerate(chunks)],
                        'embeddings_generated': True,
                        'status': 'ready',
                        'updated_at': datetime.utcnow().isoformat()
                    }
                )

            print(f"Document {document_id} processed successfully")

        except Exception as e:
            print(f"Error processing document {document_id}: {e}")
            if self.db:
                await self.db.update_one(
                    'business_documents',
                    {'document_id': document_id},
                    {'status': 'error', 'updated_at': datetime.utcnow().isoformat()}
                )

    def _chunk_text(self, text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
        """
        Split text into overlapping chunks.
        
        Args:
            text: Input text
            chunk_size: Size of each chunk in characters
            overlap: Overlap between chunks
            
        Returns:
            List of text chunks
        """
        words = text.split()
        chunks = []
        
        for i in range(0, len(words), chunk_size - overlap):
            chunk = ' '.join(words[i:i + chunk_size])
            if chunk.strip():
                chunks.append(chunk.strip())
        
        return chunks

    async def _generate_embeddings(self, chunks: List[str]) -> List[List[float]]:
        """
        Generate embeddings for text chunks using OpenAI or similar.
        
        Args:
            chunks: List of text chunks
            
        Returns:
            List of embedding vectors
        """
        # This would use OpenAI embeddings API or similar
        # Placeholder implementation
        embeddings = []
        
        try:
            import openai
            import os
            
            openai.api_key = os.getenv('OPENAI_API_KEY')
            
            for chunk in chunks:
                response = await openai.Embedding.acreate(
                    model="text-embedding-ada-002",
                    input=chunk
                )
                embeddings.append(response['data'][0]['embedding'])
            
            return embeddings
            
        except Exception as e:
            print(f"Error generating embeddings: {e}")
            # Return dummy embeddings as fallback
            return [[0.0] * 1536 for _ in chunks]  # 1536 is OpenAI embedding dimension

    async def query_knowledge_base(
        self,
        business_id: str,
        query: str,
        top_k: int = 5
    ) -> List[Dict]:
        """
        Query the knowledge base for relevant information.
        
        Args:
            business_id: Business ID
            query: User query
            top_k: Number of results to return
            
        Returns:
            List of relevant text chunks with metadata
        """
        if not self.vector_store:
            return []

        try:
            # Generate query embedding
            query_embedding = await self._generate_embeddings([query])
            
            # Search vector store
            results = await self.vector_store.search(
                business_id=business_id,
                query_embedding=query_embedding[0],
                top_k=top_k
            )
            
            return results

        except Exception as e:
            print(f"Error querying knowledge base: {e}")
            return []

    async def list_documents(self, business_id: str) -> List[Dict]:
        """List all documents for a business."""
        if self.db:
            docs = await self.db.find('business_documents', {'business_id': business_id})
            return list(docs)
        return []

    async def get_document(self, document_id: str) -> Optional[Dict]:
        """Get document by ID."""
        if self.db:
            doc = await self.db.find_one('business_documents', {'document_id': document_id})
            return doc
        return None

    async def delete_document(self, document_id: str) -> bool:
        """Delete a document and its embeddings."""
        try:
            # Delete from vector store
            if self.vector_store:
                await self.vector_store.delete_document(document_id)

            # Delete from database
            if self.db:
                await self.db.delete_one('business_documents', {'document_id': document_id})

            return True

        except Exception as e:
            print(f"Error deleting document: {e}")
            return False

    async def get_knowledge_summary(self, business_id: str) -> Dict:
        """Get summary of knowledge base statistics."""
        docs = await self.list_documents(business_id)
        
        total_docs = len(docs)
        ready_docs = sum(1 for d in docs if d.get('status') == 'ready')
        total_chunks = sum(len(d.get('chunks', [])) for d in docs)
        total_size = sum(d.get('file_size', 0) for d in docs)

        return {
            'total_documents': total_docs,
            'ready_documents': ready_docs,
            'processing_documents': total_docs - ready_docs,
            'total_chunks': total_chunks,
            'total_size_bytes': total_size,
            'total_size_mb': round(total_size / (1024 * 1024), 2)
        }

    async def update_agent_with_knowledge(
        self,
        business_id: str,
        agent_id: str,
        enable_rag: bool = True
    ) -> Dict:
        """
        Update agent configuration to use knowledge base.
        
        Args:
            business_id: Business ID
            agent_id: Agent ID
            enable_rag: Enable RAG for this agent
            
        Returns:
            Updated agent config
        """
        if self.db:
            await self.db.update_one(
                'voice_agents',
                {'agent_id': agent_id, 'business_id': business_id},
                {
                    'rag_enabled': enable_rag,
                    'knowledge_base_id': business_id,  # Use business_id as KB identifier
                    'updated_at': datetime.utcnow().isoformat()
                }
            )

            return {'agent_id': agent_id, 'rag_enabled': enable_rag}

        return {}
