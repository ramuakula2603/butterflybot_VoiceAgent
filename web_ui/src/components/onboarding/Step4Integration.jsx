/**
 * Onboarding Step 4 - Integration (API Keys)
 */

import React, { useState } from 'react';
import '../../styles/OnboardingSteps.css';

function Step4Integration({ onNext, onBack }) {
  const [demoMode, setDemoMode] = useState(true); // Start in demo mode
  const [apiKeys, setApiKeys] = useState({
    twilio: { account_sid: '', auth_token: '' },
    deepgram: { api_key: '' },
    elevenlabs: { api_key: '' },
    openai: { api_key: '' }
  });

  // Demo/test API keys
  const DEMO_KEYS = {
    twilio: { account_sid: 'demo_twilio_sid_12345', auth_token: 'demo_twilio_token_67890' },
    deepgram: { api_key: 'demo_deepgram_key_abcdef' },
    elevenlabs: { api_key: 'demo_elevenlabs_key_xyz123' },
    openai: { api_key: 'demo_openai_key_sk-test999' }
  };

  const handleDemoModeToggle = () => {
    const newDemoMode = !demoMode;
    setDemoMode(newDemoMode);
    
    if (newDemoMode) {
      // Switch to demo keys
      setApiKeys(DEMO_KEYS);
    } else {
      // Clear keys for production mode
      setApiKeys({
        twilio: { account_sid: '', auth_token: '' },
        deepgram: { api_key: '' },
        elevenlabs: { api_key: '' },
        openai: { api_key: '' }
      });
    }
  };

  const handleKeyChange = (provider, field, value) => {
    setApiKeys(prev => ({
      ...prev,
      [provider]: {
        ...prev[provider],
        [field]: value
      }
    }));
  };

  const PROVIDERS = [
    {
      name: 'twilio',
      label: '📞 Twilio',
      description: 'For making and receiving phone calls',
      url: 'https://www.twilio.com',
      fields: [
        { key: 'account_sid', label: 'Account SID' },
        { key: 'auth_token', label: 'Auth Token' }
      ]
    },
    {
      name: 'deepgram',
      label: '🎤 Deepgram',
      description: 'For speech-to-text (transcription)',
      url: 'https://www.deepgram.com',
      fields: [{ key: 'api_key', label: 'API Key' }]
    },
    {
      name: 'elevenlabs',
      label: '🔊 ElevenLabs',
      description: 'For text-to-speech (voice synthesis)',
      url: 'https://elevenlabs.io',
      fields: [{ key: 'api_key', label: 'API Key' }]
    },
    {
      name: 'openai',
      label: '🧠 OpenAI',
      description: 'For AI conversation (LLM)',
      url: 'https://platform.openai.com',
      fields: [{ key: 'api_key', label: 'API Key' }]
    }
  ];

  return (
    <div className="step-form">
      <h2>Connect Your Services</h2>
      <p className="step-subtitle">Set up API keys for the services you want to use.</p>

      {/* Demo Mode Toggle */}
      <div className="demo-mode-toggle">
        <label className="toggle-switch">
          <input 
            type="checkbox" 
            checked={demoMode} 
            onChange={handleDemoModeToggle}
          />
          <span className="toggle-slider"></span>
        </label>
        <div className="toggle-label">
          <strong>{demoMode ? '🧪 Demo Mode' : '🚀 Production Mode'}</strong>
          <p>
            {demoMode 
              ? 'Using test API keys - perfect for exploring the UI (calls won\'t work)' 
              : 'Using real API keys - ready for actual voice calls'}
          </p>
        </div>
      </div>

      {demoMode && (
        <div className="info-box demo-info">
          <p>
            ✨ <strong>Demo Mode Active!</strong> You can explore the entire UI with dummy API keys. 
            When you're ready to make real calls, toggle to Production Mode and enter your actual API keys.
          </p>
        </div>
      )}

      <div className="providers-grid">
        {PROVIDERS.map(provider => (
          <div key={provider.name} className="provider-card">
            <div className="provider-header">
              <h3>{provider.label}</h3>
              <a href={provider.url} target="_blank" rel="noopener noreferrer" className="provider-link">
                Get API Key →
              </a>
            </div>
            <p>{provider.description}</p>
            <div className="provider-fields">
              {provider.fields.map(field => (
                <div key={field.key} className="key-input">
                  <label>{field.label}</label>
                  <input
                    type={demoMode ? "text" : "password"}
                    placeholder={demoMode ? `Demo ${field.label}` : `Enter ${field.label.toLowerCase()}`}
                    value={apiKeys[provider.name][field.key] || ''}
                    onChange={(e) => handleKeyChange(provider.name, field.key, e.target.value)}
                    disabled={demoMode}
                    style={{ opacity: demoMode ? 0.7 : 1 }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {!demoMode && (
        <div className="info-box">
          <p>
            ✨ <strong>Tip:</strong> You can add API keys later in settings. Start with Twilio to make calls,
            then add transcription and voice services.
          </p>
          <p style={{ marginTop: '0.5rem' }}>
            💡 <strong>Get Your API Keys:</strong>
          </p>
          <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
            <li><a href="https://www.twilio.com/console" target="_blank" rel="noopener noreferrer">Twilio Console →</a></li>
            <li><a href="https://console.deepgram.com/" target="_blank" rel="noopener noreferrer">Deepgram Console →</a></li>
            <li><a href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noopener noreferrer">ElevenLabs API Keys →</a></li>
            <li><a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">OpenAI API Keys →</a></li>
          </ul>
        </div>
      )}

      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button 
          className="btn-next" 
          onClick={() => onNext({ ...apiKeys, demoMode })}
        >
          {demoMode ? 'Continue with Demo Mode →' : 'Complete Setup ✓'}
        </button>
      </div>
    </div>
  );
}

export default Step4Integration;
