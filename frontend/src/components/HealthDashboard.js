import React, { useState } from 'react';
import { X, Activity, Database, Cpu, Clock, Server } from 'lucide-react';
import { useHealthMonitor } from '../hooks/useHealthMonitor';

export default function HealthDashboard({ onClose }) {
  const { health, stats, loading, lastChecked, refetch } = useHealthMonitor(10000);

  const formatUptime = (seconds) => {
    if (!seconds) return 'N/A';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h}h ${m}m ${s}s`;
  };

  const formatBytes = (bytes) => {
    if (!bytes) return 'N/A';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content health-dashboard" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Activity size={20} />
            <h2>System Health Dashboard</h2>
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="dashboard-grid">
          {/* Model Health */}
          <div className={`health-card ${health?.status === 'healthy' ? 'card-healthy' : 'card-unhealthy'}`}>
            <div className="health-card-header">
              <Server size={18} />
              <span>LLM Model</span>
              <span className={`status-pill ${health?.status}`}>{health?.status || 'checking'}</span>
            </div>
            <div className="health-card-body">
              <div className="health-stat">
                <label>Model</label>
                <value>{health?.model || 'N/A'}</value>
              </div>
              <div className="health-stat">
                <label>Base URL</label>
                <value className="mono">{health?.baseUrl || 'N/A'}</value>
              </div>
              <div className="health-stat">
                <label>Response Time</label>
                <value>{health?.responseTime ? `${health.responseTime}ms` : 'N/A'}</value>
              </div>
              {health?.error && (
                <div className="health-error">⚠ {health.error}</div>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="health-card">
            <div className="health-card-header">
              <Database size={18} />
              <span>Database Stats</span>
            </div>
            <div className="health-card-body stats-grid">
              <div className="stat-box">
                <div className="stat-number">{stats?.conversations || 0}</div>
                <div className="stat-label">Conversations</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{stats?.messages || 0}</div>
                <div className="stat-label">Messages</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{stats?.documents || 0}</div>
                <div className="stat-label">Documents</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{stats?.learnings || 0}</div>
                <div className="stat-label">Learnings</div>
              </div>
              <div className="stat-box">
                <div className="stat-number">{stats?.generatedCode || 0}</div>
                <div className="stat-label">Code Files</div>
              </div>
            </div>
          </div>

          {/* System */}
          <div className="health-card">
            <div className="health-card-header">
              <Cpu size={18} />
              <span>System</span>
            </div>
            <div className="health-card-body">
              <div className="health-stat">
                <label>Uptime</label>
                <value>{formatUptime(stats?.uptime)}</value>
              </div>
              <div className="health-stat">
                <label>Heap Used</label>
                <value>{formatBytes(stats?.memory?.heapUsed)}</value>
              </div>
              <div className="health-stat">
                <label>Heap Total</label>
                <value>{formatBytes(stats?.memory?.heapTotal)}</value>
              </div>
              <div className="health-stat">
                <label>RSS</label>
                <value>{formatBytes(stats?.memory?.rss)}</value>
              </div>
            </div>
          </div>

          {/* Last Checked */}
          <div className="health-card">
            <div className="health-card-header">
              <Clock size={18} />
              <span>Monitoring</span>
            </div>
            <div className="health-card-body">
              <div className="health-stat">
                <label>Last Checked</label>
                <value>{lastChecked ? lastChecked.toLocaleTimeString() : 'N/A'}</value>
              </div>
              <div className="health-stat">
                <label>Poll Interval</label>
                <value>Every 15 seconds</value>
              </div>
              <div className="health-stat">
                <label>Auto-Refresh</label>
                <value className="text-green">Active</value>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={refetch} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh Now'}
          </button>
          <span className="footer-note">Auto-refreshes every 15 seconds</span>
        </div>
      </div>
    </div>
  );
}
