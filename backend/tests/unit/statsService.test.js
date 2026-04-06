const mockQuery = jest.fn();

jest.mock('../../src/db/pool', () => ({
    query: (...args) => mockQuery(...args)
}));

const statsService = require('../../src/services/statsService');

describe('statsService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('getLiveOccupancy parses count', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ count: '17' }] });
        await expect(statsService.getLiveOccupancy('g1')).resolves.toBe(17);
    });

    test('getTodayRevenue parses numeric total', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ total: '12345.50' }] });
        await expect(statsService.getTodayRevenue('g1')).resolves.toBe(12345.5);
    });

    test('getAllGyms returns rows', async () => {
        const rows = [{ id: 'g1', name: 'Gym 1', current_occupancy: 2, today_revenue: 10 }];
        mockQuery.mockResolvedValueOnce({ rows });
        await expect(statsService.getAllGyms()).resolves.toEqual(rows);
    });

    test('getGymLive returns null when gym does not exist', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ count: '0' }] })
            .mockResolvedValueOnce({ rows: [{ total: '0' }] })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [] });

        await expect(statsService.getGymLive('missing')).resolves.toBeNull();
    });

    test('getGymLive returns full payload when gym exists', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [{ id: 'g1', name: 'Gym 1', capacity: 200 }] })
            .mockResolvedValueOnce({ rows: [{ count: '40' }] })
            .mockResolvedValueOnce({ rows: [{ total: '9000' }] })
            .mockResolvedValueOnce({ rows: [{ id: 1, event_type: 'checkin' }] })
            .mockResolvedValueOnce({ rows: [{ id: 'a1', type: 'capacity_breach' }] });

        const result = await statsService.getGymLive('g1');
        expect(result).toMatchObject({
            id: 'g1',
            current_occupancy: 40,
            occupancy_pct: 20,
            today_revenue: 9000
        });
        expect(result.recent_events).toHaveLength(1);
        expect(result.active_anomalies).toHaveLength(1);
    });

    test('getPeakHours returns rows', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ day_of_week: 1, hour_of_day: 7, checkin_count: '10' }] });
        await expect(statsService.getPeakHours('g1')).resolves.toHaveLength(1);
    });

    test('getRevenueByPlan returns grouped rows', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ plan_type: 'monthly', total: '15000', count: '10' }] });
        await expect(statsService.getRevenueByPlan('g1', 30)).resolves.toHaveLength(1);
    });

    test('getChurnRiskMembers without gymId returns rows', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ id: 'm1', risk_level: 'HIGH' }] });
        const rows = await statsService.getChurnRiskMembers();
        expect(rows).toEqual([{ id: 'm1', risk_level: 'HIGH' }]);
    });

    test('getChurnRiskMembers with gymId uses parameterized filter', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ id: 'm2', gym_id: 'g1', risk_level: 'CRITICAL' }] });
        const rows = await statsService.getChurnRiskMembers('g1');
        expect(rows[0].gym_id).toBe('g1');
        expect(mockQuery).toHaveBeenCalledWith(expect.stringContaining('AND gym_id = $1'), ['g1']);
    });

    test('getNewVsRenewalRatio returns rows', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ payment_type: 'new', count: '20' }] });
        await expect(statsService.getNewVsRenewalRatio('g1', 30)).resolves.toEqual([{ payment_type: 'new', count: '20' }]);
    });

    test('getCrossGymRevenue adds rank field', async () => {
        mockQuery.mockResolvedValueOnce({
            rows: [
                { gym_id: 'g1', gym_name: 'Gym 1', total_revenue: '200' },
                { gym_id: 'g2', gym_name: 'Gym 2', total_revenue: '100' }
            ]
        });
        const rows = await statsService.getCrossGymRevenue();
        expect(rows[0].rank).toBe(1);
        expect(rows[1].rank).toBe(2);
    });

    test('getRecentEvents returns merged rows', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [{ id: '1', event_type: 'checkin' }] });
        await expect(statsService.getRecentEvents(10)).resolves.toEqual([{ id: '1', event_type: 'checkin' }]);
    });

    test('getSummary parses aggregate counters', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [{ total: '33' }] })
            .mockResolvedValueOnce({ rows: [{ total: '4500.50' }] })
            .mockResolvedValueOnce({ rows: [{ total: '2' }] });

        await expect(statsService.getSummary()).resolves.toEqual({
            total_checked_in: 33,
            total_today_revenue: 4500.5,
            active_anomalies: 2
        });
    });
});
