// Integration tests for all REST API endpoints
const request = require('supertest');
const http = require('http');
const express = require('express');
const cors = require('cors');

// Mock the database pool
const mockQuery = jest.fn();
jest.mock('../../src/db/pool', () => ({
  query: (...args) => mockQuery(...args),
  connect: jest.fn().mockResolvedValue({
    query: mockQuery,
    release: jest.fn()
  }),
  on: jest.fn()
}));

// Mock websocket
jest.mock('../../src/websocket/wsServer', () => ({
  setupWebSocket: jest.fn(),
  broadcast: jest.fn(),
  getClientCount: jest.fn().mockReturnValue(0)
}));

// Import routes
const gymRoutes = require('../../src/routes/gymRoutes');
const analyticsRoutes = require('../../src/routes/analyticsRoutes');
const anomalyRoutes = require('../../src/routes/anomalyRoutes');
const simulatorRoutes = require('../../src/routes/simulatorRoutes');
const statsService = require('../../src/services/statsService');
const simulatorService = require('../../src/services/simulatorService');

// Setup test app
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/gyms', gymRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/anomalies', anomalyRoutes);
app.use('/api/simulator', simulatorRoutes);

describe('API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================
  // GET /api/gyms
  // ============================================================
  describe('GET /api/gyms', () => {
    test('returns 200 with array of gyms', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [
          { id: '1', name: 'WTF Gyms - Bandra West', city: 'Mumbai', capacity: 300, status: 'active', current_occupancy: 25, today_revenue: 5000 },
          { id: '2', name: 'WTF Gyms - Powai', city: 'Mumbai', capacity: 250, status: 'active', current_occupancy: 30, today_revenue: 3000 }
        ]
      });

      const res = await request(app).get('/api/gyms');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
      expect(res.body[0]).toHaveProperty('name');
      expect(res.body[0]).toHaveProperty('current_occupancy');
    });
  });

  // ============================================================
  // GET /api/gyms/:id/live
  // ============================================================
  describe('GET /api/gyms/:id/live', () => {
    test('returns 200 with live data for valid gym', async () => {
      const gymId = '550e8400-e29b-41d4-a716-446655440000';
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id: gymId, name: 'Test Gym', capacity: 200, city: 'Delhi' }] })
        .mockResolvedValueOnce({ rows: [{ count: '25' }] })
        .mockResolvedValueOnce({ rows: [{ total: '5000' }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get(`/api/gyms/${gymId}/live`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('current_occupancy');
      expect(res.body).toHaveProperty('today_revenue');
    });

    test('returns 400 for invalid gym ID format', async () => {
      const res = await request(app).get('/api/gyms/invalid-id/live');
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    test('returns 404 for non-existent gym', async () => {
      const gymId = '550e8400-e29b-41d4-a716-446655440099';
      mockQuery
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ count: '0' }] })
        .mockResolvedValueOnce({ rows: [{ total: '0' }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get(`/api/gyms/${gymId}/live`);
      expect(res.status).toBe(404);
    });

    test('returns 500 when service throws', async () => {
      const gymId = '550e8400-e29b-41d4-a716-446655440010';
      const spy = jest.spyOn(statsService, 'getGymLive').mockRejectedValueOnce(new Error('db error'));

      const res = await request(app).get(`/api/gyms/${gymId}/live`);
      expect(res.status).toBe(500);
      spy.mockRestore();
    });
  });

  describe('GET /api/gyms/:id/analytics', () => {
    test('returns analytics payload for valid gym', async () => {
      const gymId = '550e8400-e29b-41d4-a716-446655440111';
      mockQuery
        .mockResolvedValueOnce({ rows: [{ day_of_week: 1, hour_of_day: 7, checkin_count: 10 }] })
        .mockResolvedValueOnce({ rows: [{ plan_type: 'monthly', total: '1000', count: '1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'm1', risk_level: 'HIGH' }] })
        .mockResolvedValueOnce({ rows: [{ payment_type: 'new', count: '10' }] });

      const res = await request(app).get(`/api/gyms/${gymId}/analytics?dateRange=7d`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('peak_hours');
      expect(res.body).toHaveProperty('revenue_by_plan');
      expect(res.body).toHaveProperty('churn_risk');
      expect(res.body).toHaveProperty('new_vs_renewal');
    });

    test('returns 400 for invalid gym id on analytics endpoint', async () => {
      const res = await request(app).get('/api/gyms/invalid-id/analytics');
      expect(res.status).toBe(400);
    });

    test('returns 500 when analytics query fails', async () => {
      const gymId = '550e8400-e29b-41d4-a716-446655440112';
      mockQuery.mockRejectedValueOnce(new Error('query failed'));
      const res = await request(app).get(`/api/gyms/${gymId}/analytics`);
      expect(res.status).toBe(500);
    });
  });

  // ============================================================
  // GET /api/anomalies
  // ============================================================
  describe('GET /api/anomalies', () => {
    test('returns 200 with empty array when no anomalies', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).get('/api/anomalies');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    test('returns anomalies filtered by gym_id', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{ id: '1', type: 'capacity_breach', severity: 'critical', gym_name: 'Bandra' }]
      });

      const res = await request(app).get('/api/anomalies?gym_id=some-id');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('returns anomalies filtered by severity', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [{ id: '1', type: 'zero_checkins', severity: 'warning', gym_name: 'Velachery' }]
      });

      const res = await request(app).get('/api/anomalies?severity=warning');
      expect(res.status).toBe(200);
    });
  });

  // ============================================================
  // PATCH /api/anomalies/:id/dismiss
  // ============================================================
  describe('PATCH /api/anomalies/:id/dismiss', () => {
    test('dismisses warning anomaly successfully', async () => {
      const id = '550e8400-e29b-41d4-a716-446655440001';
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id, severity: 'warning', dismissed: false }] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await request(app).patch(`/api/anomalies/${id}/dismiss`);
      expect(res.status).toBe(200);
    });

    test('returns 403 when anomaly severity is critical', async () => {
      const id = '550e8400-e29b-41d4-a716-446655440002';
      mockQuery.mockResolvedValueOnce({ rows: [{ id, severity: 'critical' }] });

      const res = await request(app).patch(`/api/anomalies/${id}/dismiss`);
      expect(res.status).toBe(403);
    });

    test('returns 404 for non-existent anomaly', async () => {
      const id = '550e8400-e29b-41d4-a716-446655440003';
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const res = await request(app).patch(`/api/anomalies/${id}/dismiss`);
      expect(res.status).toBe(404);
    });

    test('returns 400 for invalid anomaly ID', async () => {
      const res = await request(app).patch('/api/anomalies/bad-id/dismiss');
      expect(res.status).toBe(400);
    });
  });

  // ============================================================
  // POST /api/simulator
  // ============================================================
  describe('POST /api/simulator/start', () => {
    test('returns running status', async () => {
      const res = await request(app)
        .post('/api/simulator/start')
        .send({ speed: 1 });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'running');
    });

    test('returns 400 for invalid speed', async () => {
      const res = await request(app)
        .post('/api/simulator/start')
        .send({ speed: 7 });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/simulator/stop', () => {
    test('returns paused status', async () => {
      const res = await request(app).post('/api/simulator/stop');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'paused');
    });
  });

  // ============================================================
  // GET /api/analytics/cross-gym
  // ============================================================
  describe('GET /api/analytics/cross-gym', () => {
    test('returns revenue comparison across all gyms', async () => {
      mockQuery.mockResolvedValueOnce({
        rows: [
          { gym_id: '1', gym_name: 'Bandra West', total_revenue: '500000' },
          { gym_id: '2', gym_name: 'Powai', total_revenue: '400000' }
        ]
      });

      const res = await request(app).get('/api/analytics/cross-gym');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toHaveProperty('gym_name');
      expect(res.body[0]).toHaveProperty('total_revenue');
      expect(res.body[0]).toHaveProperty('rank');
    });

    test('returns 500 if service fails', async () => {
      mockQuery.mockRejectedValueOnce(new Error('cross-gym failed'));
      const res = await request(app).get('/api/analytics/cross-gym');
      expect(res.status).toBe(500);
    });
  });

  // ============================================================
  // GET /api/analytics/summary
  // ============================================================
  describe('GET /api/analytics/summary', () => {
    test('returns aggregated summary', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ total: '150' }] })
        .mockResolvedValueOnce({ rows: [{ total: '50000' }] })
        .mockResolvedValueOnce({ rows: [{ total: '3' }] });

      const res = await request(app).get('/api/analytics/summary');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('total_checked_in');
      expect(res.body).toHaveProperty('total_today_revenue');
      expect(res.body).toHaveProperty('active_anomalies');
    });

    test('returns 500 if summary query fails', async () => {
      mockQuery.mockRejectedValueOnce(new Error('summary failed'));
      const res = await request(app).get('/api/analytics/summary');
      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/analytics/events', () => {
    test('returns events with requested limit', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ id: '1', event_type: 'checkin' }] });
      const res = await request(app).get('/api/analytics/events?limit=5');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('returns 500 when events query fails', async () => {
      mockQuery.mockRejectedValueOnce(new Error('events failed'));
      const res = await request(app).get('/api/analytics/events');
      expect(res.status).toBe(500);
    });
  });

  describe('POST /api/simulator/reset', () => {
    test('returns reset status', async () => {
      const res = await request(app).post('/api/simulator/reset');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status', 'reset');
    });

    test('returns 500 when reset throws', async () => {
      const spy = jest.spyOn(simulatorService, 'reset').mockRejectedValueOnce(new Error('reset fail'));
      const res = await request(app).post('/api/simulator/reset');
      expect(res.status).toBe(500);
      spy.mockRestore();
    });
  });

  describe('GET /api/simulator/status', () => {
    test('returns simulator status payload', async () => {
      const res = await request(app).get('/api/simulator/status');
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('status');
      expect(res.body).toHaveProperty('speed');
    });
  });
});
