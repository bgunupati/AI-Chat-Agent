import { useState, useEffect, useCallback } from 'react';
import { checkModelHealth, getHealthStats } from '../services/api';

export function useHealthMonitor(intervalMs = 15000) {
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState(null);

  const checkHealth = useCallback(async () => {
    try {
      const [healthRes, statsRes] = await Promise.allSettled([
        checkModelHealth(),
        getHealthStats(),
      ]);

      if (healthRes.status === 'fulfilled') {
        setHealth(healthRes.value.data);
      } else {
        setHealth({ status: 'unhealthy', error: healthRes.reason?.message });
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data?.data);
      }

      setLastChecked(new Date());
    } catch (error) {
      setHealth({ status: 'error', error: error.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, intervalMs);
    return () => clearInterval(interval);
  }, [checkHealth, intervalMs]);

  return { health, stats, loading, lastChecked, refetch: checkHealth };
}
