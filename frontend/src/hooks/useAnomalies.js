import { useCallback } from 'react';
import useStore from '../store/useStore';

const useAnomalies = () => {
  const { anomalies, setAnomalies, setLoading } = useStore();

  const fetchAnomalies = useCallback(async (filters = {}) => {
    try {
      setLoading('anomalies', true);
      const params = new URLSearchParams();
      if (filters.gym_id) params.set('gym_id', filters.gym_id);
      if (filters.severity) params.set('severity', filters.severity);

      const res = await fetch(`/api/anomalies?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAnomalies(data);
      }
    } catch (err) {
      console.error('Error fetching anomalies:', err);
    } finally {
      setLoading('anomalies', false);
    }
  }, []);

  const dismissAnomaly = useCallback(async (anomalyId) => {
    try {
      const res = await fetch(`/api/anomalies/${anomalyId}/dismiss`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        // Remove from local state
        const updated = anomalies.filter(a => a.id !== anomalyId);
        setAnomalies(updated);
        return { success: true };
      } else {
        const err = await res.json();
        return { error: err.error };
      }
    } catch (err) {
      return { error: err.message };
    }
  }, [anomalies]);

  return { anomalies, fetchAnomalies, dismissAnomaly };
};

export default useAnomalies;
