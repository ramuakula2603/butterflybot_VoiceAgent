/**
 * Onboarding Step 3 - Document Upload for Agent Training
 */

import React, { useState } from 'react';
import '../../styles/OnboardingSteps.css';

const DOCUMENT_TYPES = [
  { id: 'faq', label: '❓ FAQ Document', description: 'Common questions & answers' },
  { id: 'policies', label: '📋 Policies & Procedures', description: 'Business rules and processes' },
  { id: 'products', label: '🛍️ Products/Services', description: 'What you offer' },
  { id: 'pricelists', label: '💰 Price Lists', description: 'Pricing information' },
  { id: 'handbooks', label: '📖 Employee/Student Handbook', description: 'Internal guidelines' },
  { id: 'training', label: '🎓 Training Materials', description: 'How-to guides' },
  { id: 'compliance', label: '⚖️ Compliance Docs', description: 'Legal requirements' },
  { id: 'other', label: '📄 Other', description: 'Additional documents' }
];

function Step3DocumentUpload({ onNext, onBack, formData }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [errors, setErrors] = useState({});

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    
    for (const file of files) {
      // Validate file
      const validTypes = ['application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/markdown'];
      if (!validTypes.includes(file.type)) {
        setErrors(prev => ({
          ...prev,
          [file.name]: 'Only PDF, TXT, DOCX, and MD files are supported'
        }));
        continue;
      }

      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setErrors(prev => ({
          ...prev,
          [file.name]: 'File exceeds 10MB limit'
        }));
        continue;
      }

      // Add document
      const docId = `doc_${Date.now()}_${Math.random()}`;
      setDocuments(prev => [...prev, {
        id: docId,
        name: file.name,
        file: file,
        type: '',
        description: '',
        status: 'pending'
      }]);
    }
  };

  const updateDocument = (docId, field, value) => {
    setDocuments(prev => prev.map(doc =>
      doc.id === docId ? { ...doc, [field]: value } : doc
    ));
  };

  const removeDocument = (docId) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId));
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[docId];
      return newErrors;
    });
  };

  const uploadDocuments = async () => {
    // Validate all documents have type selected
    const missingTypes = documents.filter(doc => !doc.type);
    if (missingTypes.length > 0) {
      setErrors(prev => ({
        ...prev,
        validation: 'Please select document type for all files'
      }));
      return;
    }

    setUploading(true);

    try {
      const uploadedDocs = [];

      for (const doc of documents) {
        setUploadProgress(prev => ({ ...prev, [doc.id]: 'uploading...' }));

        const formData = new FormData();
        formData.append('file', doc.file);
        formData.append('doc_type', doc.type);
        formData.append('description', doc.description);
        formData.append('business_id', formData?.business_id || 'temp');

        const response = await fetch('/api/knowledge-base/upload', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${doc.name}`);
        }

        const data = await response.json();
        uploadedDocs.push(data);
        setUploadProgress(prev => ({ ...prev, [doc.id]: '✅ Done' }));
      }

      // All uploaded successfully
      onNext({
        documents: uploadedDocs,
        document_count: uploadedDocs.length
      });

    } catch (error) {
      setErrors(prev => ({
        ...prev,
        upload: error.message
      }));
      setUploading(false);
    }
  };

  return (
    <div className="step-form">
      <h2>📚 Agent Training Documents</h2>
      <p className="step-subtitle">Upload documents your voice agent will use to answer customer calls.</p>

      {/* Info Box */}
      <div className="info-box">
        <p>
          <strong>How this works:</strong> Your agent will learn from these documents to answer questions during calls.
        </p>
        <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
          <li>Upload FAQs, policies, product info, price lists, etc.</li>
          <li>Agent extracts relevant info to answer customer questions</li>
          <li>Supports PDF, Word, TXT, and Markdown files (max 10MB each)</li>
        </ul>
      </div>

      {/* File Upload Input */}
      <div className="form-group">
        <label>Upload Documents *</label>
        <div className="file-upload-zone">
          <input
            type="file"
            id="file-input"
            multiple
            onChange={handleFileSelect}
            accept=".pdf,.txt,.docx,.md"
            disabled={uploading}
            style={{ display: 'none' }}
          />
          <label htmlFor="file-input" className="file-upload-label">
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📄</div>
              <p><strong>Click to select or drag documents here</strong></p>
              <p style={{ fontSize: '0.9rem', color: '#666', marginTop: '0.5rem' }}>
                PDF, Word, Text, or Markdown files up to 10MB
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Document List */}
      {documents.length > 0 && (
        <div className="form-group">
          <label>📋 Uploaded Documents ({documents.length})</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {documents.map(doc => (
              <div key={doc.id} style={{
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '1rem',
                backgroundColor: '#f9fafb'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                  <div>
                    <p style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{doc.name}</p>
                    <p style={{ fontSize: '0.9rem', color: '#666' }}>
                      {(doc.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <span style={{ color: uploadProgress[doc.id] ? '#10b981' : '#999' }}>
                    {uploadProgress[doc.id] || '⏳'}
                  </span>
                </div>

                {!uploadProgress[doc.id] && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <label style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>
                          Document Type *
                        </label>
                        <select
                          value={doc.type}
                          onChange={(e) => updateDocument(doc.id, 'type', e.target.value)}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #d1d5db' }}
                        >
                          <option value="">Select type...</option>
                          {DOCUMENT_TYPES.map(type => (
                            <option key={type.id} value={type.id}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.9rem', display: 'block', marginBottom: '0.25rem' }}>
                          Description (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Q1 Pricing"
                          value={doc.description}
                          onChange={(e) => updateDocument(doc.id, 'description', e.target.value)}
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #d1d5db' }}
                        />
                      </div>
                    </div>

                    <button
                      className="btn-danger"
                      onClick={() => removeDocument(doc.id)}
                      style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
                    >
                      🗑️ Remove
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Messages */}
      {errors.validation && <span className="error-text">{errors.validation}</span>}
      {errors.upload && <span className="error-text">{errors.upload}</span>}

      {/* Skip Option */}
      {documents.length === 0 && (
        <div className="info-box" style={{ textAlign: 'center' }}>
          <p>
            <strong>Optional:</strong> You can skip this now and add documents later from the dashboard.
          </p>
        </div>
      )}

      {/* Form Actions */}
      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button
          className="btn-next"
          onClick={documents.length > 0 ? uploadDocuments : () => onNext({ documents: [], document_count: 0 })}
          disabled={uploading}
        >
          {uploading ? '⏳ Uploading...' : documents.length > 0 ? 'Upload & Continue →' : 'Skip for Now →'}
        </button>
      </div>
    </div>
  );
}

export default Step3DocumentUpload;
