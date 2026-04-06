const pool = require('../db/pool');
const { broadcast } = require('../websocket/wsServer');

// Hourly traffic multipliers (from spec)
const HOURLY_MULTIPLIERS = {
  0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0.6,
  6: 0.6, 7: 1.0, 8: 1.0, 9: 1.0, 10: 0.4,
  11: 0.4, 12: 0.3, 13: 0.3, 14: 0.2, 15: 0.2,
  16: 0.2, 17: 0.9, 18: 0.9, 19: 0.9, 20: 0.9,
  21: 0.35, 22: 0.35, 23: 0
};

let simulatorInterval = null;
let simulatorStatus = 'stopped';
let simulatorSpeed = 1;

const simulatorService = {
  getStatus() {
    return { status: simulatorStatus, speed: simulatorSpeed };
  },

  start(speed = 1) {
    if (simulatorInterval) {
      clearInterval(simulatorInterval);
    }
    simulatorSpeed = speed;
    simulatorStatus = 'running';

    const intervalMs = Math.max(200, 2000 / speed);

    simulatorInterval = setInterval(async () => {
      try {
        await this.generateEvent();
      } catch (err) {
        console.error('Simulator event error:', err.message);
      }
    }, intervalMs);

    console.log(`Simulator started at ${speed}x speed (interval: ${intervalMs}ms)`);
    return { status: 'running', speed };
  },

  stop() {
    if (simulatorInterval) {
      clearInterval(simulatorInterval);
      simulatorInterval = null;
    }
    simulatorStatus = 'paused';
    console.log('Simulator paused');
    return { status: 'paused' };
  },

  async reset() {
    this.stop();
    simulatorStatus = 'stopped';
    // Clear today's simulator-generated open checkins that we added beyond seed
    // Keep historical data intact
    console.log('Simulator reset');
    return { status: 'reset' };
  },

  async generateEvent() {
    const now = new Date();
    const currentHour = now.getHours();
    const hourlyMultiplier = HOURLY_MULTIPLIERS[currentHour] || 0;

    // Use hourly multiplier to weight probability of generating events
    // Lower traffic hours = fewer events
    if (Math.random() > hourlyMultiplier) return;

    // Get a random active gym
    const gymsResult = await pool.query("SELECT * FROM gyms WHERE status = 'active' ORDER BY random() LIMIT 1");
    if (gymsResult.rows.length === 0) return;
    const gym = gymsResult.rows[0];

    // 60% chance checkin, 30% checkout, 10% payment
    const roll = Math.random();

    if (roll < 0.6) {
      await this.generateCheckin(gym);
    } else if (roll < 0.9) {
      await this.generateCheckout(gym);
    } else {
      await this.generatePayment(gym);
    }
  },

  async generateCheckin(gym) {
    // Pick a random active member who is NOT already checked in
    const memberResult = await pool.query(
      `SELECT m.id, m.name FROM members m
       WHERE m.gym_id = $1 AND m.status = 'active'
       AND NOT EXISTS (
         SELECT 1 FROM checkins c WHERE c.member_id = m.id AND c.checked_out IS NULL
       )
       ORDER BY random() LIMIT 1`,
      [gym.id]
    );

    if (memberResult.rows.length === 0) return;
    const member = memberResult.rows[0];

    // Insert checkin (no checked_out — they're still in)
    await pool.query(
      'INSERT INTO checkins (member_id, gym_id, checked_in) VALUES ($1, $2, NOW())',
      [member.id, gym.id]
    );

    // Update last_checkin_at
    await pool.query(
      'UPDATE members SET last_checkin_at = NOW() WHERE id = $1',
      [member.id]
    );

    // Get current occupancy
    const occResult = await pool.query(
      'SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL',
      [gym.id]
    );
    const currentOccupancy = parseInt(occResult.rows[0].count);

    broadcast({
      type: 'CHECKIN_EVENT',
      gym_id: gym.id,
      member_name: member.name,
      timestamp: new Date().toISOString(),
      current_occupancy: currentOccupancy,
      capacity_pct: Math.round((currentOccupancy / gym.capacity) * 100)
    });
  },

  async generateCheckout(gym) {
    // Pick a random member who IS checked in
    const checkinResult = await pool.query(
      `SELECT c.id as checkin_id, c.member_id, m.name as member_name
       FROM checkins c JOIN members m ON c.member_id = m.id
       WHERE c.gym_id = $1 AND c.checked_out IS NULL
       ORDER BY random() LIMIT 1`,
      [gym.id]
    );

    if (checkinResult.rows.length === 0) return;
    const checkin = checkinResult.rows[0];

    // Update checked_out
    await pool.query(
      'UPDATE checkins SET checked_out = NOW() WHERE id = $1',
      [checkin.checkin_id]
    );

    // Get current occupancy
    const occResult = await pool.query(
      'SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL',
      [gym.id]
    );
    const currentOccupancy = parseInt(occResult.rows[0].count);

    broadcast({
      type: 'CHECKOUT_EVENT',
      gym_id: gym.id,
      member_name: checkin.member_name,
      timestamp: new Date().toISOString(),
      current_occupancy: currentOccupancy,
      capacity_pct: Math.round((currentOccupancy / gym.capacity) * 100)
    });
  },

  async generatePayment(gym) {
    // Pick a random active member
    const memberResult = await pool.query(
      `SELECT id, name, plan_type FROM members
       WHERE gym_id = $1 AND status = 'active'
       ORDER BY random() LIMIT 1`,
      [gym.id]
    );

    if (memberResult.rows.length === 0) return;
    const member = memberResult.rows[0];

    const prices = { monthly: 1499, quarterly: 3999, annual: 11999 };
    const amount = prices[member.plan_type] || 1499;

    await pool.query(
      `INSERT INTO payments (member_id, gym_id, amount, plan_type, payment_type, paid_at)
       VALUES ($1, $2, $3, $4, 'renewal', NOW())`,
      [member.id, gym.id, amount, member.plan_type]
    );

    // Get today's total for this gym
    const revResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`,
      [gym.id]
    );

    broadcast({
      type: 'PAYMENT_EVENT',
      gym_id: gym.id,
      amount: amount,
      plan_type: member.plan_type,
      member_name: member.name,
      today_total: parseFloat(revResult.rows[0].total)
    });
  }
};

module.exports = simulatorService;
