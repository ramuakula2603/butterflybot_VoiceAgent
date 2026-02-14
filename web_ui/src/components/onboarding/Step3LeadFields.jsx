/**
 * Onboarding Step 3 - Lead Fields
 */

import React, { useState } from 'react';
import '../../styles/OnboardingSteps.css';

function Step3LeadFields({ onNext, onBack }) {
  const [leadFields, setLeadFields] = useState({
    customer_name: { type: 'string', required: true },
    phone: { type: 'string', required: true },
    email: { type: 'string', required: false }
  });

  const [newField, setNewField] = useState({ name: '', type: 'string', required: false });

  const addField = () => {
    if (newField.name) {
      setLeadFields(prev => ({
        ...prev,
        [newField.name.toLowerCase().replace(/\s+/g, '_')]: {
          type: newField.type,
          required: newField.required
        }
      }));
      setNewField({ name: '', type: 'string', required: false });
    }
  };

  const removeField = (fieldName) => {
    setLeadFields(prev => {
      const updated = { ...prev };
      delete updated[fieldName];
      return updated;
    });
  };

  const toggleRequired = (fieldName) => {
    setLeadFields(prev => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        required: !prev[fieldName].required
      }
    }));
  };

  return (
    <div className="step-form">
      <h2>Define Lead Fields</h2>
      <p className="step-subtitle">What information should the agent collect from customers?</p>

      <div className="lead-fields-list">
        <h3>Current Fields:</h3>
        {Object.entries(leadFields).map(([name, config]) => (
          <div key={name} className="field-item">
            <div className="field-info">
              <span className="field-name">{name}</span>
              <span className="field-type">{config.type}</span>
              {config.required && <span className="badge-required">Required</span>}
            </div>
            <button 
              className="remove-btn"
              onClick={() => removeField(name)}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="add-field-form">
        <h3>Add Custom Field:</h3>
        <div className="form-row">
          <input
            type="text"
            placeholder="Field name"
            value={newField.name}
            onChange={(e) => setNewField(prev => ({ ...prev, name: e.target.value }))}
          />
          <select 
            value={newField.type}
            onChange={(e) => setNewField(prev => ({ ...prev, type: e.target.value }))}
          >
            <option value="string">Text</option>
            <option value="number">Number</option>
            <option value="date">Date</option>
            <option value="time">Time</option>
            <option value="boolean">Yes/No</option>
            <option value="array">List</option>
          </select>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={newField.required}
              onChange={(e) => setNewField(prev => ({ ...prev, required: e.target.checked }))}
            />
            Required
          </label>
          <button className="add-btn" onClick={addField}>+ Add</button>
        </div>
      </div>

      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button className="btn-next" onClick={() => onNext(leadFields)}>Next Step →</button>
      </div>
    </div>
  );
}

export default Step3LeadFields;
