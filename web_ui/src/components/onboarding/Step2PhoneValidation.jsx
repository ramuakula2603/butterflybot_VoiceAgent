/**
 * Onboarding Step 2 - Phone Number Validation & WhatsApp Setup
 */

import React, { useState } from 'react';
import '../../styles/OnboardingSteps.css';

const COUNTRY_WHATSAPP = {
  US: { code: '+1', whatsapp_example: '+1 (555) 123-4567', description: '🇺🇸 United States' },
  CA: { code: '+1', whatsapp_example: '+1 (555) 123-4567', description: '🇨🇦 Canada' },
  UK: { code: '+44', whatsapp_example: '+44 20 7946 0958', description: '🇬🇧 United Kingdom' },
  AU: { code: '+61', whatsapp_example: '+61 2 1234 5678', description: '🇦🇺 Australia' },
  IN: { code: '+91', whatsapp_example: '+91 98765 43210', description: '🇮🇳 India' },
  DE: { code: '+49', whatsapp_example: '+49 30 123456', description: '🇩🇪 Germany' },
  FR: { code: '+33', whatsapp_example: '+33 1 42 68 53 00', description: '🇫🇷 France' },
  JP: { code: '+81', whatsapp_example: '+81 3-1234-5678', description: '🇯🇵 Japan' },
  SG: { code: '+65', whatsapp_example: '+65 6511 1234', description: '🇸🇬 Singapore' },
  NZ: { code: '+64', whatsapp_example: '+64 9-123-4567', description: '🇳🇿 New Zealand' }
};

function Step2PhoneValidation({ onNext, onBack, formData }) {
  const [phoneNumber, setPhoneNumber] = useState(formData?.phone_number || '');
  const [validationStatus, setValidationStatus] = useState(null); // null, 'validating', 'success', 'error'
  const [validationMessage, setValidationMessage] = useState('');
  const [twilioNumber, setTwilioNumber] = useState(null);
  const [whatsappNumber, setWhatsappNumber] = useState(null);
  const [errors, setErrors] = useState({});

  const currentCountry = formData?.country || 'US';
  const countryData = COUNTRY_WHATSAPP[currentCountry];

  const handlePhoneChange = (e) => {
    setPhoneNumber(e.target.value);
    setErrors(prev => ({ ...prev, phone_number: '' }));
    setValidationStatus(null);
    setTwilioNumber(null);
  };

  const validateAndTestPhone = async () => {
    // Basic validation
    if (!phoneNumber.trim()) {
      setErrors(prev => ({ ...prev, phone_number: 'Phone number is required' }));
      return;
    }

    setValidationStatus('validating');
    setValidationMessage('Testing phone number availability...');

    try {
      // Call backend to validate phone and provision Twilio number
      const response = await fetch('/api/business/validate-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: phoneNumber,
          country: currentCountry,
          business_name: formData?.business_name
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Phone validation failed');
      }

      // Success - show generated Twilio number and WhatsApp capability
      setValidationStatus('success');
      setValidationMessage('✅ Phone number validated! Twilio number generated.');
      setTwilioNumber(data.twilio_number);
      setWhatsappNumber(data.whatsapp_capable ? countryData.whatsapp_example : null);

    } catch (error) {
      setValidationStatus('error');
      setValidationMessage(`❌ ${error.message}`);
      setErrors(prev => ({ ...prev, phone_number: error.message }));
    }
  };

  const handleNext = () => {
    if (!phoneNumber.trim()) {
      setErrors(prev => ({ ...prev, phone_number: 'Phone number is required' }));
      return;
    }

    if (validationStatus !== 'success') {
      setErrors(prev => ({ ...prev, phone_number: 'Please validate phone number first' }));
      return;
    }

    onNext({
      phone_number: phoneNumber,
      twilio_number: twilioNumber,
      whatsapp_number: whatsappNumber,
      whatsapp_capable: !!whatsappNumber
    });
  };

  return (
    <div className="step-form">
      <h2>📞 Phone Number Setup</h2>
      <p className="step-subtitle">Configure your business phone number for incoming calls and WhatsApp integration.</p>

      {/* Country Display */}
      <div className="form-group info-box">
        <p>
          <strong>Selected Country:</strong> {countryData?.description}
        </p>
        <p>
          <strong>Phone Format:</strong> {countryData?.whatsapp_example}
        </p>
      </div>

      {/* Phone Number Input */}
      <div className="form-group">
        <label>Business Phone Number *</label>
        <p className="help-text">
          Enter the phone number customers will call. We'll validate it supports both voice calls and WhatsApp.
        </p>
        <input
          type="tel"
          placeholder={countryData?.whatsapp_example}
          value={phoneNumber}
          onChange={handlePhoneChange}
          className={errors.phone_number ? 'error' : ''}
        />
        {errors.phone_number && <span className="error-text">{errors.phone_number}</span>}
      </div>

      {/* Validation Button */}
      <div className="form-group">
        <button
          className="btn-primary"
          onClick={validateAndTestPhone}
          disabled={!phoneNumber || validationStatus === 'validating'}
        >
          {validationStatus === 'validating' ? '⏳ Testing Number...' : '🧪 Test & Validate Phone'}
        </button>
      </div>

      {/* Validation Result */}
      {validationStatus && (
        <div className={`info-box ${validationStatus === 'success' ? 'success' : 'error'}`}>
          <p>{validationMessage}</p>

          {validationStatus === 'success' && (
            <>
              <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: '#f0f9ff', borderRadius: '8px' }}>
                <p style={{ marginBottom: '0.5rem' }}>
                  <strong>✅ Your Twilio Number:</strong>
                </p>
                <p style={{ fontSize: '1.2rem', fontFamily: 'monospace', color: '#0066cc', marginBottom: '0.5rem' }}>
                  {twilioNumber}
                </p>
                <p style={{ fontSize: '0.9rem', color: '#666' }}>
                  Customers will call this number. It's automatically bound to your business.
                </p>
              </div>

              {whatsappNumber && (
                <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: '#f0fdf4', borderRadius: '8px' }}>
                  <p style={{ marginBottom: '0.5rem' }}>
                    <strong>✅ WhatsApp Capable:</strong>
                  </p>
                  <p style={{ fontSize: '0.9rem', color: '#666' }}>
                    This number supports WhatsApp messages. Messages reach your agent alongside voice calls.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Next Steps Info */}
      {validationStatus === 'success' && (
        <div className="info-box" style={{ marginTop: '1.5rem' }}>
          <p>
            <strong>Next Steps:</strong>
          </p>
          <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
            <li>Continue to upload your business documents for agent training</li>
            <li>Agent will learn how to answer calls based on your docs</li>
            <li>Incoming calls to {twilioNumber} will be routed to your agent</li>
            <li>All leads and inquiries appear in your dashboard</li>
          </ul>
        </div>
      )}

      {/* Form Actions */}
      <div className="form-actions">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <button
          className="btn-next"
          onClick={handleNext}
          disabled={validationStatus !== 'success'}
        >
          Continue to Document Upload →
        </button>
      </div>
    </div>
  );
}

export default Step2PhoneValidation;
