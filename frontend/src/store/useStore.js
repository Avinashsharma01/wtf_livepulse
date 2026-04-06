import { create } from 'zustand';

const useStore = create((set, get) => ({
  // Gym data
  gyms: [],
  selectedGymId: null,
  gymLiveData: null,
  analyticsData: null,

  // Summary
  summary: { total_checked_in: 0, total_today_revenue: 0, active_anomalies: 0 },

  // Activity feed
  events: [],

  // Anomalies
  anomalies: [],
  anomalyCount: 0,

  // Toasts
  toasts: [],

  // WebSocket
  wsConnected: false,

  // Simulator
  simulatorStatus: 'stopped',
  simulatorSpeed: 1,

  // Loading states
  loading: { gyms: true, live: true, analytics: true, anomalies: true },

  // Actions
  setGyms: (gyms) => set({ gyms }),
  setSelectedGymId: (id) => set({ selectedGymId: id, loading: { ...get().loading, live: true, analytics: true } }),
  setGymLiveData: (data) => set({ gymLiveData: data, loading: { ...get().loading, live: false } }),
  setAnalyticsData: (data) => set({ analyticsData: data, loading: { ...get().loading, analytics: false } }),
  setSummary: (summary) => set({ summary }),
  setEvents: (events) => set({ events }),
  setAnomalies: (anomalies) => set({ anomalies, anomalyCount: anomalies.length }),
  setWsConnected: (connected) => set({ wsConnected: connected }),
  setSimulatorStatus: (status, speed) => set({ simulatorStatus: status, simulatorSpeed: speed || get().simulatorSpeed }),
  setLoading: (key, val) => set({ loading: { ...get().loading, [key]: val } }),

  // Add event to feed (prepend, max 20)
  addEvent: (event) => set((state) => ({
    events: [event, ...state.events].slice(0, 20)
  })),

  // Update occupancy for a gym from WS event
  updateOccupancy: (gymId, currentOccupancy, capacityPct) => {
    const state = get();
    // Update gym list
    const updatedGyms = state.gyms.map(g =>
      g.id === gymId ? { ...g, current_occupancy: currentOccupancy } : g
    );
    const updates = { gyms: updatedGyms };

    // Update live data if it's the selected gym
    if (state.gymLiveData && state.gymLiveData.id === gymId) {
      updates.gymLiveData = {
        ...state.gymLiveData,
        current_occupancy: currentOccupancy,
        occupancy_pct: capacityPct
      };
    }
    set(updates);
  },

  // Update revenue from WS event
  updateRevenue: (gymId, todayTotal) => {
    const state = get();
    const updatedGyms = state.gyms.map(g =>
      g.id === gymId ? { ...g, today_revenue: todayTotal } : g
    );
    const updates = { gyms: updatedGyms };

    if (state.gymLiveData && state.gymLiveData.id === gymId) {
      updates.gymLiveData = { ...state.gymLiveData, today_revenue: todayTotal };
    }
    set(updates);
  },

  // Add anomaly from WS event
  addAnomaly: (anomaly) => set((state) => ({
    anomalies: [anomaly, ...state.anomalies],
    anomalyCount: state.anomalyCount + 1
  })),

  // Resolve anomaly from WS
  resolveAnomaly: (anomalyId) => set((state) => ({
    anomalies: state.anomalies.filter(a => a.anomaly_id !== anomalyId && a.id !== anomalyId),
    anomalyCount: Math.max(0, state.anomalyCount - 1)
  })),

  // Toast notifications
  addToast: (toast) => {
    const id = Date.now();
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter(t => t.id !== id) }));
    }, 5000);
  }
}));

export default useStore;
