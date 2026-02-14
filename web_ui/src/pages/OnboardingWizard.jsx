/**
 * Onboarding Wizard - 4-step setup
 */

import React, { useState } from 'react';
import { API_BASE_URL } from '../utils/api';
import '../styles/OnboardingWizard.css';
import Step1BusinessProfile from '../components/onboarding/Step1BusinessProfile';
import Step2AgentSetup from '../components/onboarding/Step2AgentSetup';
import Step3LeadFields from '../components/onboarding/Step3LeadFields';
import Step4Integration from '../components/onboarding/Step4Integration';
import Step5KnowledgeBase from '../components/onboarding/Step5KnowledgeBase';

function OnboardingWizard({ onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [businessData, setBusinessData] = useState({
    business_name: '',
    industry: '',
    contact_email: '',
    country: 'US',
    timezone: 'UTC',
    languages: ['en']
  });
  const [agentData, setAgentData] = useState({
    agent_name: '',
    agent_template: 'dental',
    system_prompt: '',
    language: 'en',
    voice_preference: 'professional_male'
  });
  const [leadFields, setLeadFields] = useState({});
  const [apiKeys, setApiKeys] = useState({});
  const [knowledgeBase, setKnowledgeBase] = useState({ documents: [] });

  const steps = [
    { number: 1, title: 'Business Profile', icon: '🏢' },
    { number: 2, title: 'Agent Setup', icon: '🤖' },
    { number: 3, title: 'Lead Fields', icon: '📋' },
    { number: 4, title: 'Integration', icon: '🔑' },
    { number: 5, title: 'Knowledge Base', icon: '📚' }
  ];

  const handleNext = (data) => {
    if (currentStep === 1) {
      setBusinessData(data);
    } else if (currentStep === 2) {
      setAgentData(data);
    } else if (currentStep === 3) {
      setLeadFields(data);
    } else if (currentStep === 4) {
      setApiKeys(data);
    } else if (currentStep === 5) {
      setKnowledgeBase(data);
      handleComplete();
      return; // Don't increment step after last step
    }
    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    try {
      const isDemoMode = apiKeys.demoMode || false;
      
      // Remove demoMode flag from api keys before sending
      const { demoMode, ...cleanApiKeys } = apiKeys;
      
      if (isDemoMode) {
        // Demo mode - skip backend calls, just complete onboarding locally
        const mockBusinessId = 'demo-' + Date.now();
        localStorage.setItem('demoMode', 'true');
        localStorage.setItem('businessData', JSON.stringify(businessData));
        localStorage.setItem('agentData', JSON.stringify(agentData));
        onComplete(mockBusinessId);
        return;
      }
      
      // Production mode - make actual API calls
      localStorage.removeItem('demoMode');
      
      // Post business data
      const businessResponse = await fetch(`${API_BASE_URL}/business/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(businessData)
      });
      
      const businessResult = await businessResponse.json();
      const businessId = businessResult.business_id;

      // Add API keys
      for (const [provider, credential] of Object.entries(cleanApiKeys)) {
        if (provider !== 'demoMode' && credential.api_key) {
          await fetch(`${API_BASE_URL}/business/${businessId}/api-keys?provider=${provider}&api_key=${credential.api_key}&api_secret=${credential.api_secret || ''}`, {
            method: 'POST'
          });
        }
      }

      onComplete(businessId);
    } catch (error) {
      console.error('Error completing onboarding:', error);
      alert('Error completing onboarding. Please try again.');
    }
  };

  return (
    <div className="onboarding-container">
      <div className="onboarding-header">
        <h1>🎙️ Voice Agent Setup</h1>
        <p>Get your AI voice agent running in 4 simple steps</p>
      </div>

      <div className="steps-indicator">
        {steps.map((step) => (
          <div
            key={step.number}
            className={`step ${currentStep === step.number ? 'active' : ''} ${currentStep > step.number ? 'completed' : ''}`}
          >
            <div className="step-number">{step.number}</div>
            <div className="step-title">{step.title}</div>
          </div>
        ))}
      </div>

      <div className="step-content">
        {currentStep === 1 && <Step1BusinessProfile onNext={handleNext} />}
        {currentStep === 2 && <Step2AgentSetup onNext={handleNext} onBack={handleBack} agentData={agentData} />}
        {currentStep === 3 && <Step3LeadFields onNext={handleNext} onBack={handleBack} />}
        {currentStep === 4 && <Step4Integration onNext={handleNext} onBack={handleBack} />}
        {currentStep === 5 && <Step5KnowledgeBase onNext={handleNext} onBack={handleBack} />}
      </div>

      <div className="progress-bar">
        <div className="progress" style={{ width: `${(currentStep / 5) * 100}%` }}></div>
      </div>
    </div>
  );
}

export default OnboardingWizard;
