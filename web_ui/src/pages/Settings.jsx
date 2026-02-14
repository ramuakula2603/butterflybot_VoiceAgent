/**
 * Settings - Business and system settings
 */

import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../utils/api';
import '../styles/Settings.css';

function Settings({ businessId }) {
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBusiness();
  }, [businessId]);

  const fetchBusiness = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/business/${businessId}`);
      const data = await response.json();
      setBusiness(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching business:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="settings-container">
      <h1>Settings</h1>

      <div className="settings-grid">
        <div className="settings-section">
          <h2>Business Information</h2>
          <div className="form-group">
            <label>Business Name</label>
            <input type="text" value={business?.business_name || ''} disabled />
          </div>
          <div className="form-group">
            <label>Industry</label>
            <input type="text" value={business?.industry || ''} disabled />
          </div>
          <div className="form-group">
            <label>Contact Email</label>
            <input type="email" value={business?.contact_email || ''} disabled />
          </div>
        </div>

        <div className="settings-section">
          <h2>API Keys</h2>
          <div className="api-keys-list">
            {Object.entries(business?.api_keys || {}).map(([provider, config]) => (
              <div key={provider} className="api-key-item">
                <span className="provider-name">{provider}</span>
                <span className="key-status">✓ Connected</span>
                <button className="btn-update">Update</button>
              </div>
            ))}
          </div>
          <button className="btn-add-key">+ Add API Key</button>
        </div>

        <div className="settings-section">
          <h2>Notifications</h2>
          <label className="checkbox-label">
            <input type="checkbox" defaultChecked />
            Email me on new leads
          </label>
          <label className="checkbox-label">
            <input type="checkbox" defaultChecked />
            Daily summary report
          </label>
          <label className="checkbox-label">
            <input type="checkbox" />
            Call alerts on hot leads
          </label>
        </div>

        <div className="settings-section danger">
          <h2>Danger Zone</h2>
          <button className="btn-danger">Delete Business</button>
          <p className="help-text">This action cannot be undone.</p>
        </div>
      </div>
    </div>
  );
}

export default Settings;
