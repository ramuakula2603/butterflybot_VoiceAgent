/**
 * Agent Configuration - Customize agent behavior
 */

import React, { useState, useEffect } from 'react';
import '../styles/AgentConfiguration.css';

function AgentConfiguration({ businessId }) {
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, [businessId]);

  const fetchAgents = async () => {
    try {
      // This would be an actual API call
      setLoading(false);
    } catch (error) {
      console.error('Error fetching agents:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading agents...</div>;
  }

  return (
    <div className="agent-config-container">
      <div className="config-header">
        <h1>Agent Configuration</h1>
        <button className="btn-create-agent">+ Create New Agent</button>
      </div>

      <div className="config-tabs">
        <div className="tab active">📋 Overview</div>
        <div className="tab">⚙️ Settings</div>
        <div className="tab">🎯 Behavior</div>
      </div>

      <div className="agent-form">
        <div className="form-section">
          <h2>Agent Personality</h2>
          <div className="form-group">
            <label>Greeting Message</label>
            <textarea 
              placeholder="What should the agent say when answering calls?"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Response Style</label>
            <select>
              <option>Professional & Formal</option>
              <option>Friendly & Casual</option>
              <option>Warm & Empathetic</option>
              <option>Energetic & Enthusiastic</option>
            </select>
          </div>
        </div>

        <div className="form-section">
          <h2>Conversation Goals</h2>
          <div className="form-group">
            <label>Primary Goal</label>
            <select>
              <option>Book Appointment</option>
              <option>Qualify Lead</option>
              <option>Customer Support</option>
              <option>Survey/Feedback</option>
            </select>
          </div>

          <div className="form-group">
            <label>Call Duration Target</label>
            <input type="number" placeholder="Minutes" min="1" max="60" />
          </div>
        </div>

        <div className="form-section">
          <h2>Talk-Back Rules</h2>
          <label className="checkbox-label">
            <input type="checkbox" defaultChecked />
            Hangup after silence (30 seconds)
          </label>
          <label className="checkbox-label">
            <input type="checkbox" defaultChecked />
            Allow interruptions by customer
          </label>
          <label className="checkbox-label">
            <input type="checkbox" />
            Record all calls
          </label>
        </div>

        <div className="form-actions">
          <button className="btn-save">💾 Save Configuration</button>
          <button className="btn-test">🧪 Test Agent</button>
        </div>
      </div>
    </div>
  );
}

export default AgentConfiguration;
