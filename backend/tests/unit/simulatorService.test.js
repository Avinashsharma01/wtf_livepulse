const mockQuery = jest.fn();
const mockBroadcast = jest.fn();

jest.mock('../../src/db/pool', () => ({
    query: (...args) => mockQuery(...args)
}));

jest.mock('../../src/websocket/wsServer', () => ({
    broadcast: (...args) => mockBroadcast(...args)
}));

const simulatorService = require('../../src/services/simulatorService');

describe('simulatorService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(async () => {
        simulatorService.stop();
        await simulatorService.reset();
    });

    test('getStatus returns default state', () => {
        expect(simulatorService.getStatus()).toEqual({ status: 'stopped', speed: 1 });
    });

    test('start updates running status and speed', () => {
        const result = simulatorService.start(5);
        expect(result).toEqual({ status: 'running', speed: 5 });
        expect(simulatorService.getStatus()).toEqual({ status: 'running', speed: 5 });
    });

    test('stop updates status to paused', () => {
        simulatorService.start(1);
        const result = simulatorService.stop();
        expect(result).toEqual({ status: 'paused' });
        expect(simulatorService.getStatus().status).toBe('paused');
    });

    test('reset updates status to stopped', async () => {
        simulatorService.start(10);
        const result = await simulatorService.reset();
        expect(result).toEqual({ status: 'reset' });
        expect(simulatorService.getStatus().status).toBe('stopped');
    });

    test('generateEvent returns early when random exceeds hourly multiplier', async () => {
        const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.99);
        const hourSpy = jest.spyOn(Date.prototype, 'getHours').mockReturnValue(14); // multiplier 0.2

        await simulatorService.generateEvent();

        expect(mockQuery).not.toHaveBeenCalled();
        randomSpy.mockRestore();
        hourSpy.mockRestore();
    });

    test('generateEvent returns when no active gym exists', async () => {
        const randomSpy = jest.spyOn(Math, 'random').mockReturnValue(0.1);
        const hourSpy = jest.spyOn(Date.prototype, 'getHours').mockReturnValue(7); // multiplier 1.0
        mockQuery.mockResolvedValueOnce({ rows: [] });

        await simulatorService.generateEvent();

        expect(mockQuery).toHaveBeenCalledTimes(1);
        randomSpy.mockRestore();
        hourSpy.mockRestore();
    });

    test('generateEvent routes to generateCheckin branch', async () => {
        const randomSpy = jest.spyOn(Math, 'random')
            .mockReturnValueOnce(0.1) // pass hourly gate
            .mockReturnValueOnce(0.3); // choose checkin
        const hourSpy = jest.spyOn(Date.prototype, 'getHours').mockReturnValue(7);
        const checkinSpy = jest.spyOn(simulatorService, 'generateCheckin').mockResolvedValue();

        mockQuery.mockResolvedValueOnce({ rows: [{ id: 'g1', capacity: 200 }] });
        await simulatorService.generateEvent();

        expect(checkinSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'g1' }));
        checkinSpy.mockRestore();
        randomSpy.mockRestore();
        hourSpy.mockRestore();
    });

    test('generateEvent routes to generateCheckout branch', async () => {
        const randomSpy = jest.spyOn(Math, 'random')
            .mockReturnValueOnce(0.1)
            .mockReturnValueOnce(0.7);
        const hourSpy = jest.spyOn(Date.prototype, 'getHours').mockReturnValue(7);
        const checkoutSpy = jest.spyOn(simulatorService, 'generateCheckout').mockResolvedValue();

        mockQuery.mockResolvedValueOnce({ rows: [{ id: 'g1', capacity: 200 }] });
        await simulatorService.generateEvent();

        expect(checkoutSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'g1' }));
        checkoutSpy.mockRestore();
        randomSpy.mockRestore();
        hourSpy.mockRestore();
    });

    test('generateEvent routes to generatePayment branch', async () => {
        const randomSpy = jest.spyOn(Math, 'random')
            .mockReturnValueOnce(0.1)
            .mockReturnValueOnce(0.95);
        const hourSpy = jest.spyOn(Date.prototype, 'getHours').mockReturnValue(7);
        const paymentSpy = jest.spyOn(simulatorService, 'generatePayment').mockResolvedValue();

        mockQuery.mockResolvedValueOnce({ rows: [{ id: 'g1', capacity: 200 }] });
        await simulatorService.generateEvent();

        expect(paymentSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'g1' }));
        paymentSpy.mockRestore();
        randomSpy.mockRestore();
        hourSpy.mockRestore();
    });

    test('generateCheckin returns if no eligible member is found', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] });
        await simulatorService.generateCheckin({ id: 'g1', capacity: 200 });
        expect(mockQuery).toHaveBeenCalledTimes(1);
        expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('generateCheckin inserts and broadcasts occupancy update', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [{ id: 'm1', name: 'Asha' }] })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ count: '42' }] });

        await simulatorService.generateCheckin({ id: 'g1', capacity: 200 });

        expect(mockQuery).toHaveBeenCalledTimes(4);
        expect(mockBroadcast).toHaveBeenCalledWith(expect.objectContaining({
            type: 'CHECKIN_EVENT',
            gym_id: 'g1',
            member_name: 'Asha',
            current_occupancy: 42,
            capacity_pct: 21
        }));
    });

    test('generateCheckout returns if no open checkin is found', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] });
        await simulatorService.generateCheckout({ id: 'g1', capacity: 200 });
        expect(mockQuery).toHaveBeenCalledTimes(1);
        expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('generateCheckout updates and broadcasts occupancy', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [{ checkin_id: 7, member_id: 'm1', member_name: 'Rahul' }] })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ count: '19' }] });

        await simulatorService.generateCheckout({ id: 'g1', capacity: 200 });

        expect(mockQuery).toHaveBeenCalledTimes(3);
        expect(mockBroadcast).toHaveBeenCalledWith(expect.objectContaining({
            type: 'CHECKOUT_EVENT',
            gym_id: 'g1',
            member_name: 'Rahul',
            current_occupancy: 19,
            capacity_pct: 10
        }));
    });

    test('generatePayment returns if no active member exists', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] });
        await simulatorService.generatePayment({ id: 'g1', capacity: 200 });
        expect(mockBroadcast).not.toHaveBeenCalled();
    });

    test('generatePayment inserts renewal payment and broadcasts totals', async () => {
        mockQuery
            .mockResolvedValueOnce({ rows: [{ id: 'm2', name: 'Neha', plan_type: 'quarterly' }] })
            .mockResolvedValueOnce({ rows: [] })
            .mockResolvedValueOnce({ rows: [{ total: '12000' }] });

        await simulatorService.generatePayment({ id: 'g1', capacity: 200 });

        expect(mockBroadcast).toHaveBeenCalledWith(expect.objectContaining({
            type: 'PAYMENT_EVENT',
            gym_id: 'g1',
            amount: 3999,
            plan_type: 'quarterly',
            member_name: 'Neha',
            today_total: 12000
        }));
    });
});
