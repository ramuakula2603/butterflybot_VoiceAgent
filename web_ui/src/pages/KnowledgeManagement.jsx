/**
 * Knowledge Management Page
 * Upload, manage, and view business documents
 */

import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../utils/api';
import '../styles/LeadManagement.css'; // Reuse styles

function KnowledgeManagement() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({
    total_documents: 0,
    ready_documents: 0,
    processing_documents: 0,
    total_chunks: 0,
    total_size_mb: 0
  });

  const businessId = sessionStorage.getItem('business_id');

  useEffect(() => {
    loadDocuments();
    loadStats();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/business/${businessId}/documents`);
      if (response.ok) {
        const data = await response.json();
        setDocuments(data.documents || []);
      }
    } catch (error) {
      console.error('Error loading documents:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/business/${businessId}/knowledge/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const files = Array.from(event.target.files);
    
    setUploading(true);

    for (const file of files) {
      // Validate
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is too large (max 10MB)`);
        continue;
      }

      // Upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('file_type', file.name.split('.').pop());

      try {
        const response = await fetch(
          `${API_BASE_URL}/business/${businessId}/documents/upload`,
          {
            method: 'POST',
            body: formData
          }
        );

        if (response.ok) {
          console.log(`Uploaded ${file.name}`);
        } else {
          alert(`Error uploading ${file.name}`);
        }
      } catch (error) {
        console.error('Upload error:', error);
        alert(`Error uploading ${file.name}`);
      }
    }

    setUploading(false);
    loadDocuments();
    loadStats();
  };

  const deleteDocument = async (documentId) => {
    if (!window.confirm('Delete this document? This cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/business/${businessId}/documents/${documentId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        loadDocuments();
        loadStats();
      } else {
        alert('Error deleting document');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Error deleting document');
    }
  };

  const downloadDocument = (documentId, filename) => {
    window.open(
      `${API_BASE_URL}/business/${businessId}/documents/${documentId}/download`,
      '_blank'
    );
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getStatusBadge = (status) => {
    const badges = {
      uploaded: { text: '📤 Uploaded', className: 'info' },
      processing: { text: '⚙️ Processing', className: 'warning' },
      ready: { text: '✅ Ready', className: 'success' },
      error: { text: '❌ Error', className: 'danger' }
    };
    return badges[status] || badges.uploaded;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>📚 Knowledge Base</h1>
        <p>Upload and manage documents to train your voice agent</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon">📄</span>
          <div>
            <p className="stat-label">Total Documents</p>
            <p className="stat-value">{stats.total_documents}</p>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon">✅</span>
          <div>
            <p className="stat-label">Ready to Use</p>
            <p className="stat-value">{stats.ready_documents}</p>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon">🧩</span>
          <div>
            <p className="stat-label">Knowledge Chunks</p>
            <p className="stat-value">{stats.total_chunks}</p>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon">💾</span>
          <div>
            <p className="stat-label">Total Size</p>
            <p className="stat-value">{stats.total_size_mb} MB</p>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <div className="action-bar">
        <input
          type="file"
          id="doc-upload"
          multiple
          accept=".pdf,.txt,.docx,.csv,.json"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
        <label htmlFor="doc-upload" className="btn-primary">
          {uploading ? '⏳ Uploading...' : '📤 Upload Documents'}
        </label>

        <button className="btn-secondary" onClick={loadDocuments}>
          🔄 Refresh
        </button>
      </div>

      {/* Documents Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Document Name</th>
              <th>Type</th>
              <th>Size</th>
              <th>Status</th>
              <th>Chunks</th>
              <th>Uploaded</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>
                  <p>📭 No documents uploaded yet</p>
                  <p style={{ fontSize: '14px', color: '#666', marginTop: '10px' }}>
                    Upload documents to train your agent with business knowledge
                  </p>
                </td>
              </tr>
            ) : (
              documents.map(doc => {
                const badge = getStatusBadge(doc.status);
                return (
                  <tr key={doc.document_id}>
                    <td>
                      <strong>{doc.filename}</strong>
                    </td>
                    <td>
                      <span className="type-badge">.{doc.file_type}</span>
                    </td>
                    <td>{formatFileSize(doc.file_size)}</td>
                    <td>
                      <span className={`status-badge ${badge.className}`}>
                        {badge.text}
                      </span>
                    </td>
                    <td>{doc.chunks?.length || 0}</td>
                    <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                    <td>
                      <button
                        className="btn-icon"
                        onClick={() => downloadDocument(doc.document_id, doc.filename)}
                        title="Download"
                      >
                        ⬇️
                      </button>
                      <button
                        className="btn-icon danger"
                        onClick={() => deleteDocument(doc.document_id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Help Section */}
      <div className="info-section">
        <h3>💡 Document Best Practices</h3>
        <ul>
          <li><strong>FAQs:</strong> Upload common questions and answers in TXT or PDF format</li>
          <li><strong>Service Menus:</strong> Include all your offerings with detailed descriptions</li>
          <li><strong>Pricing:</strong> Provide clear pricing information so agent can quote accurately</li>
          <li><strong>Policies:</strong> Upload terms, conditions, and business policies</li>
          <li><strong>Contact Info:</strong> Include hours, location, and contact methods</li>
          <li><strong>Updates:</strong> Re-upload documents when information changes</li>
        </ul>

        <h3>📊 How Knowledge Base Works</h3>
        <ol>
          <li>Documents are processed and split into chunks</li>
          <li>Each chunk is converted to embeddings (AI vectors)</li>
          <li>When customers ask questions, relevant chunks are retrieved</li>
          <li>Agent generates accurate responses using your business info</li>
          <li>Lead quality improves as agent provides specific details</li>
        </ol>
      </div>
    </div>
  );
}

export default KnowledgeManagement;
