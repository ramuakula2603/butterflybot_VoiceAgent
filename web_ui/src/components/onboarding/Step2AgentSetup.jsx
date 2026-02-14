/**
 * Onboarding Step 2 - Agent Setup
 */

import React, { useState, useEffect } from 'react';
import '../../styles/OnboardingSteps.css';

const TEMPLATES = {
  'dental': {
    greeting: 'Hello! Welcome to our dental practice. How can we help you today?',
    system_prompt: 'You are a friendly dental receptionist...'
  },
  'real_estate': {
    greeting: 'Hi! Thank you for your interest in our properties. What brings you here today?',
    system_prompt: 'You are an enthusiastic real estate agent...'
  },
  'restaurant': {
    greeting: 'Welcome to our restaurant! How can I help you today?',
    system_prompt: 'You are a warm and welcoming restaurant host...'
  },
  'saas_sales': {
    greeting: 'Hi! Thanks for taking my call. I wanted to see if we could help...',
    system_prompt: 'You are a SaaS sales representative...'
  }
};

function Step2AgentSetup({ onNext, onBack, agentData }) {
  const [formData, setFormData] = useState({
    agent_name: agentData?.agent_name || 'My Agent',
    agent_template: agentData?.agent_template || 'dental',
    language: agentData?.language || 'en',
    voice_preference: agentData?.voice_preference || 'professional_male',
    system_prompt: agentData?.system_prompt || ''
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    // Load template defaults
    const template = TEMPLATES[formData.agent_template];
    if (template && !formData.system_prompt) {
      setFormData(prev => ({
        ...prev,
        system_prompt: template.system_prompt
      }));
    }
  }, [formData.agent_template]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const VOICES = [
    { value: 'professional_male', label: '🧑‍💼 Professional Male' },
    { value: 'professional_female', label: '👩‍💼 Professional Female' },
    { value: 'warmth_friendly', label: '😊 Warm & Friendly' },
    { value: 'energetic', label: '⚡ Energetic' },
    { value: 'calm_soothing', label: '🧘 Calm & Soothing' }
  ];

  return (
    <div className="step-form">
      <h2>Configure Your Voice Agent</h2>
      <p className="step-subtitle">Customize how your agent interacts with customers.</p>

      <div className="form-group">
        <label>Agent Name</label>
        <input
          type="text"
          name="agent_name"
          placeholder="e.g., Sally, Alex, Assistant"
          value={formData.agent_name}
          onChange={handleChange}
        />
      </div>

      <div className="form-group">
        <label>Voice Preference</label>
        <div className="voice-grid">
          {VOICES.map(voice => (
            <button
              key={voice.value}
              className={`voice-card ${formData.voice_preference === voice.value ? 'selected' : ''}`}
              onClick={() => handleChange({ target: { name: 'voice_preference', value: voice.value } })}
            >
              <span>{voice.label}</span>
              <span
                className="play-btn"
                role="button"
                tabIndex={0}
                aria-label={`Preview ${voice.label} voice`}
                onClick={(e) => { e.stopPropagation(); }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
              >
                ▶️
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label>Language</label>
        <select name="language" value={formData.language} onChange={handleChange}>
          <option value="en">🇺🇸 English</option>
          <option value="es">🇪🇸 Spanish</option>
          <option value="fr">🇫🇷 French</option>
          <option value="de">🇩🇪 German</option>
          <option value="pt">🇵🇹 Portuguese</option>
          <option value="hi">🇮🇳 Hindi</option>
        </select>
      </div>

      {showAdvanced && (
        <div className="form-group">
          <label>System Prompt</label>
          <textarea
            name="system_prompt"
            placeholder="Instructions for the agent..."
            value={formData.system_prompt}
            onChange={handleChange}
            rows="6"
          />
          <p className="help-text">Define how the agent should behave and respond</p>
        </div>
      )}

      <button 
        className="advanced-toggle"
        onClick={() => setShowAdvanced(!showAdvanced)}
      >
        {showAdvanced ? '▼' : '▶'} Advanced Settings
      </button>

      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button className="btn-next" onClick={() => onNext(formData)}>Next Step →</button>
      </div>
    </div>
  );
}

export default Step2AgentSetup;
