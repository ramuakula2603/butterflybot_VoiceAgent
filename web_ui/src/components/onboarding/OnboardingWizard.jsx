/**
 * Onboarding Wizard - Complete 5-Step Flow
 * Step 1: Business Profile
 * Step 2: Phone Number Validation (NEW)
 * Step 3: Document Upload (NEW)
 * Step 4: Agent Configuration
 * Step 5: Integration Settings (Optional)
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Step1BusinessProfile from './Step1BusinessProfile';
import Step2PhoneValidation from './Step2PhoneValidation';
import Step3DocumentUpload from './Step3DocumentUpload';
import Step3AgentConfig from './Step3AgentConfig';
import Step4Integration from './Step4Integration';
import '../../styles/OnboardingSteps.css';

function OnboardingWizard() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [demoMode, setDemoMode] = useState(true);
  
  const [formData, setFormData] = useState({
    // Step 1 - Business Profile
    business_name: '',
    industry: '',
    custom_business: '',
    contact_email: '',
    country: 'US',
    state: '',
    city: '',
    zip_code: '',
    timezone: 'UTC',
    languages: ['en'],

    // Step 2 - Phone Validation
    phone_number: '',
    twilio_number: null,
    whatsapp_number: null,
    whatsapp_capable: false,

    // Step 3 - Documents
    documents: [],
    document_count: 0,

    // Step 4 - Agent Config
    agent_name: '',
    agent_persona: 'professional',
    agent_tone: 'friendly',

    // Step 5 - Integration
    apiKeys: {
      twilio: {},
      deepgram: {},
      elevenlabs: {},
      openai: {}
    }
  });

  const steps = [
    { number: 1, name: 'Business Profile', component: Step1BusinessProfile },
    { number: 2, name: 'Phone Setup', component: Step2PhoneValidation },
    { number: 3, name: 'Training Documents', component: Step3DocumentUpload },
    { number: 4, name: 'Agent Config', component: Step3AgentConfig },
    { number: 5, name: 'Integration', component: Step4Integration }
  ];

  const handleStepData = (stepData) => {
    setFormData(prev => ({
      ...prev,
      ...stepData
    }));

    if (currentStep === 5) {
      // All steps complete - create business and agent
      handleComplete();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    try {
      // In demo mode, show success without backend call
      if (demoMode) {
        // Store demo data in localStorage
        const businessId = `demo-${Date.now()}`;
        localStorage.setItem('demoMode', JSON.stringify({
          isEnabled: true,
          businessId: businessId,
          businessData: formData,
          createdAt: new Date().toISOString()
        }));

        // Navigate to dashboard
        navigate('/dashboard', { state: { newBusiness: true } });
        return;
      }

      // Production mode - call API
      const response = await fetch('/api/business/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error('Failed to create business');
      }

      const data = await response.json();
      
      // Navigate to dashboard with business ID
      navigate('/dashboard', {
        state: {
          businessId: data.business_id,
          newBusiness: true
        }
      });

    } catch (error) {
      console.error('Error completing onboarding:', error);
      alert('Error creating business: ' + error.message);
    }
  };

  // Get current step component
  const CurrentStepComponent = steps[currentStep - 1]?.component;

  return (
    <div className="onboarding-container">
      {/* Progress Bar */}
      <div className="progress-container">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${(currentStep / steps.length) * 100}%` }}
          />
        </div>
        <div className="step-indicators">
          {steps.map((step) => (
            <div
              key={step.number}
              className={`step-indicator ${
                step.number === currentStep ? 'active' : ''
              } ${step.number < currentStep ? 'completed' : ''}`}
              onClick={() => step.number < currentStep && setCurrentStep(step.number)}
            >
              <span className="step-number">
                {step.number < currentStep ? '✓' : step.number}
              </span>
              <span className="step-name">{step.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Demo Mode Banner */}
      {demoMode && (
        <div className="info-box demo-mode-banner">
          <p>
            🧪 <strong>DEMO MODE</strong> - Using test configuration. No real API keys needed.
            <button
              style={{
                float: 'right',
                background: 'none',
                border: 'none',
                color: '#dc2626',
                cursor: 'pointer',
                fontSize: '1rem'
              }}
              onClick={() => setDemoMode(false)}
            >
              Switch to Production
            </button>
          </p>
        </div>
      )}

      {/* Step Content */}
      <div className="step-content">
        {CurrentStepComponent && (
          <CurrentStepComponent
            formData={formData}
            onNext={handleStepData}
            onBack={handleBack}
            demoMode={demoMode}
          />
        )}
      </div>

      {/* Step Counter */}
      <div className="step-counter">
        Step {currentStep} of {steps.length}
      </div>
    </div>
  );
}

export default OnboardingWizard;
