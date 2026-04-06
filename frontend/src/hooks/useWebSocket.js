import { useEffect, useRef } from 'react';
import useStore from '../store/useStore';

const useWebSocket = () => {
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const {
    setWsConnected, addEvent, updateOccupancy,
    updateRevenue, addAnomaly, resolveAnomaly, addToast, setSummary
  } = useStore();

  const connect = () => {
    // Use /ws path — proxied by Vite in dev and nginx in production
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const url = `${protocol}://${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setWsConnected(true);
        if (reconnectTimer.current) {
          clearTimeout(reconnectTimer.current);
          reconnectTimer.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleMessage(data);
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setWsConnected(false);
        // Reconnect after 3 seconds
        reconnectTimer.current = setTimeout(connect, 3000);
      };

      ws.onerror = (err) => {
        console.error('WebSocket error');
        ws.close();
      };
    } catch (err) {
      console.error('WebSocket connection failed:', err);
      reconnectTimer.current = setTimeout(connect, 3000);
    }
  };

  const handleMessage = (data) => {
    switch (data.type) {
      case 'CHECKIN_EVENT':
        addEvent({
          event_type: 'checkin',
          member_name: data.member_name,
          gym_id: data.gym_id,
          timestamp: data.timestamp
        });
        updateOccupancy(data.gym_id, data.current_occupancy, data.capacity_pct);
        refreshSummary();
        break;

      case 'CHECKOUT_EVENT':
        addEvent({
          event_type: 'checkout',
          member_name: data.member_name,
          gym_id: data.gym_id,
          timestamp: data.timestamp
        });
        updateOccupancy(data.gym_id, data.current_occupancy, data.capacity_pct);
        refreshSummary();
        break;

      case 'PAYMENT_EVENT':
        addEvent({
          event_type: 'payment',
          member_name: data.member_name,
          gym_id: data.gym_id,
          timestamp: new Date().toISOString(),
          amount: data.amount,
          plan_type: data.plan_type
        });
        updateRevenue(data.gym_id, data.today_total);
        refreshSummary();
        break;

      case 'ANOMALY_DETECTED':
        addAnomaly(data);
        addToast({
          type: data.severity,
          message: `${data.anomaly_type.replace(/_/g, ' ').toUpperCase()}: ${data.gym_name}`
        });
        refreshSummary();
        break;

      case 'ANOMALY_RESOLVED':
        resolveAnomaly(data.anomaly_id);
        addToast({
          type: 'success',
          message: `Anomaly resolved at gym`
        });
        refreshSummary();
        break;

      case 'CONNECTED':
        console.log('WS handshake:', data.message);
        break;

      default:
        break;
    }
  };

  const refreshSummary = async () => {
    try {
      const res = await fetch('/api/analytics/summary');
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch (e) { /* silent */ }
  };

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, []);

  return wsRef;
};

export default useWebSocket;
