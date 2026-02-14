/**
 * Onboarding Step 5 - Knowledge Base Upload (NEW)
 * Upload business documents for agent training
 */

import React, { useState } from 'react';
import '../../styles/OnboardingSteps.css';

function Step5KnowledgeBase({ onNext, onBack }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});

  const DOCUMENT_EXAMPLES = [
    { icon: '📄', name: 'Service Menu', description: 'List of services and prices' },
    { icon: '📋', name: 'FAQ Document', description: 'Common questions and answers' },
    { icon: '📝', name: 'Policies', description: 'Business policies and procedures' },
    { icon: '⏰', name: 'Hours & Location', description: 'Operating hours and address' },
    { icon: '💰', name: 'Pricing Guide', description: 'Detailed pricing information' },
    { icon: '👥', name: 'Team Bios', description: 'Staff information and expertise' }
  ];

  const handleFileSelect = async (event) => {
    const files = Array.from(event.target.files);
    
    setUploading(true);
    
    for (const file of files) {
      // Validate file
      if (file.size > 10 * 1024 * 1024) {  // 10MB limit
        alert(`File ${file.name} is too large. Max 10MB.`);
        continue;
      }

      const allowedTypes = ['pdf', 'txt', 'docx', 'csv', 'json'];
      const fileExt = file.name.split('.').pop().toLowerCase();
      
      if (!allowedTypes.includes(fileExt)) {
        alert(`File type .${fileExt} not supported. Use: ${allowedTypes.join(', ')}`);
        continue;
      }

      // Add to documents list
      const docId = Date.now() + Math.random();
      const newDoc = {
        id: docId,
        name: file.name,
        size: file.size,
        type: fileExt,
        file: file,
        status: 'uploading'
      };

      setDocuments(prev => [...prev, newDoc]);

      // Simulate upload (replace with actual API call)
      await simulateUpload(docId, file);
    }

    setUploading(false);
  };

  const simulateUpload = async (docId, file) => {
    // Simulate progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 100));
      setUploadProgress(prev => ({ ...prev, [docId]: i }));
    }

    // Update document status
    setDocuments(prev =>
      prev.map(doc =>
        doc.id === docId
          ? { ...doc, status: 'ready' }
          : doc
      )
    );
  };

  const removeDocument = (docId) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId));
  };

  const handleNext = () => {
    if (documents.length === 0) {
      const confirm = window.confirm(
        'No documents uploaded. Your agent will use only the template knowledge. Continue?'
      );
      if (!confirm) return;
    }

    onNext({ documents: documents.map(d => ({ name: d.name, size: d.size, type: d.type })) });
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="step-form">
      <h2>📚 Train Your Agent</h2>
      <p className="step-subtitle">Upload documents so your agent knows everything about your business.</p>

      <div className="knowledge-info">
        <h3>What can you upload?</h3>
        <div className="document-examples">
          {DOCUMENT_EXAMPLES.map((ex, index) => (
            <div key={index} className="doc-example">
              <span className="doc-icon">{ex.icon}</span>
              <div>
                <strong>{ex.name}</strong>
                <p>{ex.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="upload-area">
        <input
          type="file"
          id="file-upload"
          multiple
          accept=".pdf,.txt,.docx,.csv,.json"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        <label htmlFor="file-upload" className="upload-button">
          📤 Choose Files to Upload
        </label>
        <p className="upload-hint">
          Supported: PDF, TXT, DOCX, CSV, JSON (Max 10MB each)
        </p>
      </div>

      {documents.length > 0 && (
        <div className="documents-list">
          <h3>Uploaded Documents ({documents.length})</h3>
          {documents.map(doc => (
            <div key={doc.id} className="document-item">
              <div className="doc-info">
                <span className="doc-icon">
                  {doc.type === 'pdf' && '📄'}
                  {doc.type === 'txt' && '📝'}
                  {doc.type === 'docx' && '📃'}
                  {doc.type === 'csv' && '📊'}
                  {doc.type === 'json' && '🗂️'}
                </span>
                <div className="doc-details">
                  <strong>{doc.name}</strong>
                  <span className="doc-size">{formatFileSize(doc.size)}</span>
                </div>
              </div>

              <div className="doc-status">
                {doc.status === 'uploading' && (
                  <div className="progress-bar-mini">
                    <div
                      className="progress-fill"
                      style={{ width: `${uploadProgress[doc.id] || 0}%` }}
                    ></div>
                  </div>
                )}
                {doc.status === 'ready' && (
                  <span className="status-badge success">✓ Ready</span>
                )}
                <button
                  className="remove-doc-btn"
                  onClick={() => removeDocument(doc.id)}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="knowledge-benefits">
        <h3>✨ How Your Agent Will Use These Documents:</h3>
        <ul>
          <li>📖 Answer customer questions with <strong>accurate information</strong></li>
          <li>💬 Provide <strong>specific details</strong> about your services</li>
          <li>💰 Quote <strong>correct prices</strong> and packages</li>
          <li>📅 Inform about <strong>availability</strong> and hours</li>
          <li>🎯 Qualify leads based on your <strong>actual offerings</strong></li>
          <li>🤖 Continuously learn from your <strong>business knowledge</strong></li>
        </ul>
      </div>

      <div className="info-box">
        <p>
          💡 <strong>Pro Tip:</strong> Upload FAQ documents first! They help your agent
          handle common questions instantly. You can add more documents later in Settings.
        </p>
      </div>

      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button
          className="btn-next"
          onClick={handleNext}
          disabled={uploading}
        >
          {uploading ? 'Uploading...' : 'Next Step →'}
        </button>
      </div>
    </div>
  );
}

export default Step5KnowledgeBase;
