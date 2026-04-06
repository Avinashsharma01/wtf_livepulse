import { useEffect, useCallback } from 'react';
import useStore from '../store/useStore';

const useGymData = () => {
  const {
    selectedGymId, setGyms, setGymLiveData, setAnalyticsData,
    setSummary, setEvents, setAnomalies, setLoading
  } = useStore();

  // Fetch all gyms
  const fetchGyms = useCallback(async () => {
    try {
      setLoading('gyms', true);
      const res = await fetch('/api/gyms');
      if (res.ok) {
        const data = await res.json();
        setGyms(data);
        // Auto-select first gym if none selected
        if (!useStore.getState().selectedGymId && data.length > 0) {
          useStore.getState().setSelectedGymId(data[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching gyms:', err);
    } finally {
      setLoading('gyms', false);
    }
  }, []);

  // Fetch live data for selected gym
  const fetchLiveData = useCallback(async (gymId) => {
    if (!gymId) return;
    try {
      setLoading('live', true);
      const res = await fetch(`/api/gyms/${gymId}/live`);
      if (res.ok) {
        const data = await res.json();
        setGymLiveData(data);
      }
    } catch (err) {
      console.error('Error fetching live data:', err);
    } finally {
      setLoading('live', false);
    }
  }, []);

  // Fetch analytics for selected gym
  const fetchAnalytics = useCallback(async (gymId, dateRange = '30d') => {
    if (!gymId) return;
    try {
      setLoading('analytics', true);
      const res = await fetch(`/api/gyms/${gymId}/analytics?dateRange=${dateRange}`);
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData(data);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading('analytics', false);
    }
  }, []);

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/summary');
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch (err) {
      console.error('Error fetching summary:', err);
    }
  }, []);

  // Fetch recent events
  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics/events?limit=20');
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (err) {
      console.error('Error fetching events:', err);
    }
  }, []);

  // Fetch anomalies
  const fetchAnomalies = useCallback(async () => {
    try {
      setLoading('anomalies', true);
      const res = await fetch('/api/anomalies');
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

  // Load initial data
  useEffect(() => {
    fetchGyms();
    fetchSummary();
    fetchEvents();
    fetchAnomalies();
  }, []);

  // Reload when gym changes
  useEffect(() => {
    if (selectedGymId) {
      fetchLiveData(selectedGymId);
      fetchAnalytics(selectedGymId);
    }
  }, [selectedGymId]);

  return { fetchGyms, fetchLiveData, fetchAnalytics, fetchSummary, fetchEvents, fetchAnomalies };
};

export default useGymData;
