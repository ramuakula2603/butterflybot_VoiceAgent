/**
 * Business Voice Agent Dashboard
 * Main application component for business customization and lead management
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Import pages
import OnboardingWizard from './pages/OnboardingWizard';
import Dashboard from './pages/Dashboard';
import AgentConfiguration from './pages/AgentConfiguration';
import KnowledgeManagement from './pages/KnowledgeManagement';
import LeadManagement from './pages/LeadManagement';
import TestConsole from './pages/TestConsole';
import Settings from './pages/Settings';

// Import components
import Navigation from './components/Navigation';
import Sidebar from './components/Sidebar';

function App() {
  const [businessId, setBusinessId] = useState(localStorage.getItem('businessId') || null);
  const [isOnboarded, setIsOnboarded] = useState(!!businessId);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMobileNavOpen(false);
      }
    };

    if (isMobileNavOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileNavOpen]);

  const handleOnboardingComplete = (newBusinessId) => {
    setBusinessId(newBusinessId);
    setIsOnboarded(true);
    localStorage.setItem('businessId', newBusinessId);
  };

  if (!isOnboarded) {
    return <OnboardingWizard onComplete={handleOnboardingComplete} />;
  }

  return (
    <Router
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <div className="app-container">
        <Navigation
          businessId={businessId}
          onToggleNav={() => setIsMobileNavOpen((prev) => !prev)}
          isMobileNavOpen={isMobileNavOpen}
        />
        <div
          className={`mobile-overlay ${isMobileNavOpen ? 'show' : ''}`}
          onClick={() => setIsMobileNavOpen(false)}
          aria-hidden={!isMobileNavOpen}
        />
        <div className={`mobile-drawer ${isMobileNavOpen ? 'open' : ''}`}>
          <Sidebar
            businessId={businessId}
            onNavigate={() => setIsMobileNavOpen(false)}
          />
        </div>
        <div className="main-content">
          <Sidebar businessId={businessId} />
          <Routes>
            <Route path="/" element={<Dashboard businessId={businessId} />} />
            <Route path="/agent" element={<AgentConfiguration businessId={businessId} />} />
            <Route path="/knowledge" element={<KnowledgeManagement businessId={businessId} />} />
            <Route path="/leads" element={<LeadManagement businessId={businessId} />} />
            <Route path="/test" element={<TestConsole businessId={businessId} />} />
            <Route path="/settings" element={<Settings businessId={businessId} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;
