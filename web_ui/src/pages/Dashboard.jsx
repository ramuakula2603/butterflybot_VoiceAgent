/**
 * Dashboard - Main overview of business
 */

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../utils/api';
import '../styles/Dashboard.css';

function Dashboard({ businessId }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const isDemoMode = localStorage.getItem('demoMode') === 'true';

  useEffect(() => {
    fetchStats();
  }, [businessId]);

  const fetchStats = async () => {
    try {
      if (isDemoMode) {
        // Mock demo data
        setStats({
          lead_stats: {
            total_leads: 47,
            qualified_leads: 28,
            contacted_leads: 15,
            converted_leads: 8
          },
          business_stats: {
            total_calls: 152,
            calls_this_month: 89,
            avg_call_duration: '4:32',
            success_rate: '67%'
          }
        });
        setLoading(false);
        return;
      }
      
      const response = await fetch(`${API_BASE_URL}/business/${businessId}/stats`);
      const data = await response.json();
      setStats(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching stats:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  const leadStats = stats?.lead_stats || {};
  const businessStats = stats?.business_stats || {};
  const totalLeads = leadStats.total_leads || 0;
  const hotLeads = leadStats.hot_leads || 0;
  const warmLeads = leadStats.warm_leads || 0;
  const coldLeads = leadStats.cold_leads || 0;
  const hotPct = totalLeads ? Math.round((hotLeads / totalLeads) * 100) : 0;
  const warmPct = totalLeads ? Math.round((warmLeads / totalLeads) * 100) : 0;
  const coldPct = totalLeads ? Math.round((coldLeads / totalLeads) * 100) : 0;
  const avgCallDisplay =
    typeof businessStats.average_call_duration === 'number'
      ? `${Math.round(businessStats.average_call_duration / 60)} min`
      : (businessStats.avg_call_duration || '0 min');

  return (
    <div className="dashboard-page">
      {isDemoMode && (
        <div className="demo-banner">
          <span className="demo-icon">Demo</span>
          <div className="demo-content">
            <strong>Demo Mode Active</strong>
            <p>You're exploring with test data. To make real calls, go to Settings → API Keys and switch to Production Mode.</p>
          </div>
        </div>
      )}
      <header className="dashboard-hero">
        <div className="hero-left">
          <p className="eyebrow">Voice Operations Center</p>
          <h1>Dashboard</h1>
          <p className="subtitle">A clear, fast view of calls, leads, and agent performance.</p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => navigate('/test')}>Start Test Call</button>
            <button className="btn-ghost" onClick={() => navigate('/leads')}>View All Leads</button>
          </div>
        </div>
        <div className="hero-right">
          <div className="hero-card">
            <div>
              <p className="hero-label">Agent Status</p>
              <h3>Online and responding</h3>
              <p className="hero-meta">Avg response time: 1.2s</p>
            </div>
            <div className="hero-chip">Live</div>
          </div>
          <div className="hero-card alt">
            <div>
              <p className="hero-label">Call Line</p>
              <h3>{businessStats.total_calls || 0} total calls</h3>
              <p className="hero-meta">{businessStats.calls_this_month || 0} this month</p>
            </div>
            <div className="hero-chip neutral">Stable</div>
          </div>
        </div>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <p className="kpi-label">Total Leads</p>
          <div className="kpi-value">{totalLeads}</div>
          <p className="kpi-meta">Qualified: {leadStats.qualified_leads || 0}</p>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Calls This Month</p>
          <div className="kpi-value">{businessStats.calls_this_month || 0}</div>
          <p className="kpi-meta">Success rate: {businessStats.success_rate || '0%'}</p>
        </div>
        <div className="kpi-card">
          <p className="kpi-label">Avg Call Duration</p>
          <div className="kpi-value">{avgCallDisplay}</div>
          <p className="kpi-meta">Last 30 days</p>
        </div>
        <div className="kpi-card highlight">
          <p className="kpi-label">Hot Leads</p>
          <div className="kpi-value">{hotLeads}</div>
          <p className="kpi-meta">{hotPct}% of total</p>
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>Lead Quality</h2>
              <p>How call outcomes are trending this month</p>
            </div>
            <button className="btn-ghost" onClick={fetchStats}>Refresh</button>
          </div>
          <div className="quality-list">
            <div className="quality-row">
              <div className="quality-label">Hot Leads</div>
              <div className="quality-bar">
                <span style={{ width: `${hotPct}%` }}></span>
              </div>
              <div className="quality-value">{hotLeads}</div>
            </div>
            <div className="quality-row">
              <div className="quality-label">Warm Leads</div>
              <div className="quality-bar warm">
                <span style={{ width: `${warmPct}%` }}></span>
              </div>
              <div className="quality-value">{warmLeads}</div>
            </div>
            <div className="quality-row">
              <div className="quality-label">Cold Leads</div>
              <div className="quality-bar cold">
                <span style={{ width: `${coldPct}%` }}></span>
              </div>
              <div className="quality-value">{coldLeads}</div>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest conversations and lead updates</p>
            </div>
            <button className="btn-ghost" onClick={() => navigate('/leads')}>View All</button>
          </div>
          <div className="activity-list">
            {isDemoMode ? (
              [
                { title: 'Inbound call captured', time: '2 minutes ago', detail: 'Caller asked about pricing and availability.' },
                { title: 'Lead marked as warm', time: '35 minutes ago', detail: 'Follow-up scheduled for tomorrow.' },
                { title: 'Knowledge base updated', time: '2 hours ago', detail: 'Uploaded 3 new pricing documents.' }
              ].map((item, index) => (
                <div className="activity-item" key={`${item.title}-${index}`}>
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.detail}</p>
                  </div>
                  <span>{item.time}</span>
                </div>
              ))
            ) : (
              <div className="activity-empty">
                <p>No recent activity yet.</p>
                <span>Once calls arrive, updates appear here instantly.</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="panel compact">
        <div className="panel-header">
          <div>
            <h2>Quick Actions</h2>
            <p>Jump to the most used workflows</p>
          </div>
        </div>
        <div className="action-grid">
          <button className="action-card" onClick={() => navigate('/test')}>
            <span>Run a test call</span>
            <small>Validate live agent responses</small>
          </button>
          <button className="action-card" onClick={() => navigate('/leads')}>
            <span>Review new leads</span>
            <small>Open the latest inbound inquiries</small>
          </button>
          <button className="action-card" onClick={() => navigate('/agent')}>
            <span>Update agent persona</span>
            <small>Adjust tone, script, or voice</small>
          </button>
          <button className="action-card" onClick={() => window.open(`${API_BASE_URL}/business/${businessId}/export-leads`, '_blank')}>
            <span>Export lead report</span>
            <small>Share performance with your team</small>
          </button>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
