/**
 * Sidebar Component
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import '../styles/Sidebar.css';

function Sidebar({ businessId, onNavigate }) {
  const location = useLocation();
  const businessLabel = businessId ? businessId.slice(0, 8) : 'demo';
  const menuItems = [
    { path: '/', icon: '📊', label: 'Dashboard' },
    { path: '/agent', icon: '🤖', label: 'Agent Config' },
    { path: '/knowledge', icon: '📚', label: 'Knowledge Base' },
    { path: '/leads', icon: '📞', label: 'Leads' },
    { path: '/test', icon: '🧪', label: 'Test Console' },
    { path: '/settings', icon: '⚙️', label: 'Settings' }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <p className="sidebar-eyebrow">Workspace</p>
        <div className="workspace-card">
          <div>
            <p className="workspace-name">Active Business</p>
            <p className="workspace-id">{businessLabel}</p>
          </div>
          <span className="workspace-pill">Online</span>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="section-title">Navigation</p>
        <ul className="menu">
          {menuItems.map(item => {
            const isActive = location.pathname === item.path;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`menu-link ${isActive ? 'active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={onNavigate}
                >
                  <span className="menu-icon">{item.icon}</span>
                  <span className="menu-label">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="sidebar-footer">
        <div className="support-card">
          <p>Need help?</p>
          <span>Open docs or reach support</span>
        </div>
        <p className="version">v1.0.0</p>
      </div>
    </aside>
  );
}

export default Sidebar;
