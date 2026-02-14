/**
 * Lead Management - View and manage all leads
 */

import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '../utils/api';
import '../styles/LeadManagement.css';

function LeadManagement({ businessId }) {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterQuality, setFilterQuality] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchLeads();
  }, [businessId, filterQuality, filterStatus]);

  const fetchLeads = async () => {
    try {
      const query = new URLSearchParams();
      if (filterQuality !== 'all') query.append('quality', filterQuality);
      if (filterStatus !== 'all') query.append('status', filterStatus);

      const response = await fetch(
        `${API_BASE_URL}/business/${businessId}/leads?${query}`
      );
      const data = await response.json();
      setLeads(data.leads || []);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching leads:', error);
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/business/${businessId}/leads/export/csv`
      );
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    } catch (error) {
      console.error('Error exporting leads:', error);
    }
  };

  const getQualityBadge = (quality) => {
    const badges = {
      'hot': '🔥 Hot',
      'warm': '🌡️ Warm',
      'cold': '❄️ Cold'
    };
    return badges[quality] || quality;
  };

  const getStatusBadge = (status) => {
    const badges = {
      'new': '🆕 New',
      'contacted': '📞 Contacted',
      'qualified': '✅ Qualified',
      'closed': '🔒 Closed'
    };
    return badges[status] || status;
  };

  if (loading) {
    return <div className="loading">Loading leads...</div>;
  }

  return (
    <div className="lead-management-container">
      <div className="lead-header">
        <h1>Lead Management</h1>
        <button className="export-btn" onClick={handleExport}>
          📥 Export as CSV
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>Quality</label>
          <select value={filterQuality} onChange={(e) => setFilterQuality(e.target.value)}>
            <option value="all">All</option>
            <option value="hot">🔥 Hot</option>
            <option value="warm">🌡️ Warm</option>
            <option value="cold">❄️ Cold</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Status</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All</option>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="qualified">Qualified</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      <div className="leads-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Call Duration</th>
              <th>Sentiment</th>
              <th>Quality</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.lead_id}>
                <td>{lead.customer_name || 'Unknown'}</td>
                <td>{lead.customer_phone}</td>
                <td>{Math.round(lead.call_duration_seconds / 60)} min</td>
                <td>
                  <div className="sentiment-score">
                    {(lead.sentiment_score * 100).toFixed(0)}%
                  </div>
                </td>
                <td>
                  <span className={`badge ${lead.lead_quality}`}>
                    {getQualityBadge(lead.lead_quality)}
                  </span>
                </td>
                <td>
                  <span className={`badge status-${lead.status}`}>
                    {getStatusBadge(lead.status)}
                  </span>
                </td>
                <td>
                  {new Date(lead.created_at).toLocaleDateString()}
                </td>
                <td>
                  <button className="view-btn">📋</button>
                  <button className="call-btn">📞</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {leads.length === 0 && (
          <div className="no-leads">
            <p>No leads yet. Start making calls to generate leads!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default LeadManagement;
