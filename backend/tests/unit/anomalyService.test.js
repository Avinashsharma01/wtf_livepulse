// Unit tests for Anomaly Detection Service
// Tests all 3 anomaly types and auto-resolve logic

// Mock the pool
const mockQuery = jest.fn();
jest.mock('../../src/db/pool', () => ({
  query: (...args) => mockQuery(...args),
}));

// Mock broadcast
const mockBroadcast = jest.fn();
jest.mock('../../src/websocket/wsServer', () => ({
  broadcast: (...args) => mockBroadcast(...args),
}));

const anomalyService = require('../../src/services/anomalyService');

describe('AnomalyService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================
  // ZERO CHECK-INS TESTS
  // ============================================================
  describe('Zero Check-ins Detection', () => {
    const activeGym = {
      id: 'gym-1',
      name: 'Test Gym',
      status: 'active',
      capacity: 200,
      opens_at: '06:00:00',
      closes_at: '22:00:00'
    };

    test('detects zero checkins when gym is active and no checkins in 2h during operating hours', async () => {
      // Mock: no recent checkins
      mockQuery
        .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // COUNT checkins
        .mockResolvedValueOnce({ rows: [] }) // No existing anomaly
        .mockResolvedValueOnce({ rows: [{ id: 'anomaly-1', message: 'test' }] }); // INSERT anomaly

      await anomalyService.checkZeroCheckins(activeGym);

      // Should have inserted an anomaly
      expect(mockQuery).toHaveBeenCalledTimes(3);
      expect(mockBroadcast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'ANOMALY_DETECTED',
          anomaly_type: 'zero_checkins',
          severity: 'warning'
        })
      );
    });

    test('does NOT fire when there are recent checkins', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '5' }] }); // Has checkins

      await anomalyService.checkZeroCheckins(activeGym);

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('does NOT create duplicate anomaly if one already exists', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // No checkins
        .mockResolvedValueOnce({ rows: [{ id: 'existing-anomaly' }] }); // Existing anomaly

      await anomalyService.checkZeroCheckins(activeGym);

      expect(mockQuery).toHaveBeenCalledTimes(2);
      expect(mockBroadcast).not.toHaveBeenCalled();
    });
  });

  // ============================================================
  // CAPACITY BREACH TESTS
  // ============================================================
  describe('Capacity Breach Detection', () => {
    const gym = {
      id: 'gym-2',
      name: 'Test Gym Bandra',
      capacity: 300,
      status: 'active'
    };

    test('detects capacity breach when occupancy exceeds 90%', async () => {
      // 275 checked in, 90% of 300 = 270 → breach
      mockQuery
        .mockResolvedValueOnce({ rows: [{ count: '275' }] }) // Occupancy
        .mockResolvedValueOnce({ rows: [] }) // No existing anomaly
        .mockResolvedValueOnce({ rows: [{ id: 'anomaly-2', message: 'breach' }] }); // INSERT

      await anomalyService.checkCapacityBreach(gym);

      expect(mockBroadcast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'ANOMALY_DETECTED',
          anomaly_type: 'capacity_breach',
          severity: 'critical'
        })
      );
    });

    test('does NOT fire when occupancy is at exactly 90%', async () => {
      // 270 = exactly 90% of 300, threshold is >90%
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '270' }] });

      await anomalyService.checkCapacityBreach(gym);

      expect(mockQuery).toHaveBeenCalledTimes(1);
      expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('does NOT fire when occupancy is below 90%', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '100' }] });

      await anomalyService.checkCapacityBreach(gym);

      expect(mockBroadcast).not.toHaveBeenCalled();
    });
  });

  // ============================================================
  // REVENUE DROP TESTS
  // ============================================================
  describe('Revenue Drop Detection', () => {
    const gym = {
      id: 'gym-3',
      name: 'Test Gym Salt Lake',
      capacity: 120,
      status: 'active'
    };

    test('detects revenue drop when today is 30%+ below same day last week', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ total: '3000' }] }) // Today: 3000
        .mockResolvedValueOnce({ rows: [{ total: '15000' }] }) // Last week: 15000 (80% drop)
        .mockResolvedValueOnce({ rows: [] }) // No existing anomaly
        .mockResolvedValueOnce({ rows: [{ id: 'anomaly-3', message: 'rev drop' }] }); // INSERT

      await anomalyService.checkRevenueDrop(gym);

      expect(mockBroadcast).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'ANOMALY_DETECTED',
          anomaly_type: 'revenue_drop',
          severity: 'warning'
        })
      );
    });

    test('does NOT fire when revenue is within 30%', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ total: '12000' }] }) // Today
        .mockResolvedValueOnce({ rows: [{ total: '15000' }] }); // Last week (20% drop only)

      await anomalyService.checkRevenueDrop(gym);

      expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('does NOT fire when last week had zero revenue', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ total: '1000' }] })
        .mockResolvedValueOnce({ rows: [{ total: '0' }] });

      await anomalyService.checkRevenueDrop(gym);

      expect(mockBroadcast).not.toHaveBeenCalled();
    });
  });

  // ============================================================
  // AUTO-RESOLVE TESTS
  // ============================================================
  describe('Auto-Resolve Logic', () => {
    const gym = { id: 'gym-4', name: 'Resolve Gym', capacity: 200, status: 'active' };

    test('auto-resolves zero_checkins when a new checkin appears', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id: 'a1', type: 'zero_checkins', gym_id: 'gym-4' }] }) // Active anomalies
        .mockResolvedValueOnce({ rows: [{ count: '3' }] }) // Now has checkins
        .mockResolvedValueOnce({ rows: [] }); // UPDATE resolved

      await anomalyService.resolveAnomalies(gym);

      expect(mockBroadcast).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'ANOMALY_RESOLVED' })
      );
    });

    test('auto-resolves capacity_breach when occupancy drops below 85%', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id: 'a2', type: 'capacity_breach', gym_id: 'gym-4' }] })
        .mockResolvedValueOnce({ rows: [{ count: '100' }] }) // 100/200 = 50% < 85%
        .mockResolvedValueOnce({ rows: [] }); // UPDATE resolved

      await anomalyService.resolveAnomalies(gym);

      expect(mockBroadcast).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'ANOMALY_RESOLVED', anomaly_id: 'a2' })
      );
    });
  });

  // ============================================================
  // DISMISS TESTS
  // ============================================================
  describe('Dismiss Anomaly', () => {
    test('dismisses warning anomaly successfully', async () => {
      mockQuery
        .mockResolvedValueOnce({ rows: [{ id: 'a1', severity: 'warning', dismissed: false }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await anomalyService.dismissAnomaly('a1');
      expect(result.success).toBe(true);
    });

    test('returns error when trying to dismiss critical anomaly', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ id: 'a2', severity: 'critical' }] });

      const result = await anomalyService.dismissAnomaly('a2');
      expect(result.error).toBe('cannot_dismiss_critical');
    });

    test('returns not_found for non-existent anomaly', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });

      const result = await anomalyService.dismissAnomaly('nonexistent');
      expect(result.error).toBe('not_found');
    });
  });
});
