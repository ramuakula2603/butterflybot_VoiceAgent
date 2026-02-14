/**
 * Navigation Component
 */

import React from 'react';
import '../styles/Navigation.css';

function Navigation({ businessId, onToggleNav, isMobileNavOpen }) {
  return (
    <nav className="main-navigation">
      <div className="nav-left">
        <button
          className={`nav-toggle ${isMobileNavOpen ? 'open' : ''}`}
          onClick={onToggleNav}
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileNavOpen}
        >
          <span className="nav-toggle-bars" aria-hidden="true">
            <span className="bar"></span>
            <span className="bar"></span>
          </span>
          <span className="nav-toggle-text">Menu</span>
        </button>
        <div className="brand">
          <span className="brand-icon">🦋</span>
          <div className="brand-text">
            <span className="brand-name">Butterflybot</span>
            <span className="brand-subtitle">Voice Ops Center</span>
          </div>
        </div>
        <span className="tagline">Experience-first voice intelligence</span>
      </div>

      <div className="nav-right">
        <span className="status-pill">Live</span>
        <button 
          className="nav-btn ghost" 
          onClick={() => window.open('https://github.com/bolna-ai/bolna', '_blank')}
        >
          Docs
        </button>
        <button 
          className="nav-btn ghost"
          onClick={() => window.location.href = 'mailto:support@bolna.ai'}
        >
          Support
        </button>
        <button 
          className="nav-btn primary"
          onClick={() => window.location.href = '/settings'}
        >
          Account
        </button>
      </div>
    </nav>
  );
}

export default Navigation;
