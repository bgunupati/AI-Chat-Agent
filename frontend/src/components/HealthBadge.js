import React from 'react';
import { Activity, AlertCircle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { useHealthMonitor } from '../hooks/useHealthMonitor';

export default function HealthBadge({ onClick }) {
  const { health, loading, lastChecked, refetch } = useHealthMonitor(15000);

  const getStatusConfig = () => {
    if (loading && !health) return { color: 'status-checking', icon: Activity, label: 'Checking...' };
    if (!health) return { color: 'status-unknown', icon: AlertCircle, label: 'Unknown' };

    switch (health.status) {
      case 'healthy':
        return { color: 'status-healthy', icon: CheckCircle, label: 'Model Online' };
      case 'unhealthy':
        return { color: 'status-unhealthy', icon: XCircle, label: 'Model Offline' };
      default:
        return { color: 'status-error', icon: AlertCircle, label: 'Error' };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <button className={`health-badge ${config.color}`} onClick={onClick} title="Click for health details">
      <span className={`health-dot ${config.color}`} />
      <Icon size={14} />
      <span className="health-label">{config.label}</span>
      {health?.responseTime && (
        <span className="health-latency">{health.responseTime}ms</span>
      )}
      <button
        className="health-refresh"
        onClick={(e) => { e.stopPropagation(); refetch(); }}
        title="Refresh health status"
      >
        <RefreshCw size={12} />
      </button>
    </button>
  );
}
