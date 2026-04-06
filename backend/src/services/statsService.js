const pool = require('../db/pool');

const statsService = {
  // Q1: Live Occupancy for a single gym (<0.5ms target)
  async getLiveOccupancy(gymId) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL`,
      [gymId]
    );
    return parseInt(result.rows[0].count);
  },

  // Q2: Today's Revenue for a single gym (<0.8ms target)
  async getTodayRevenue(gymId) {
    const result = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`,
      [gymId]
    );
    return parseFloat(result.rows[0].total);
  },

  // Get all gyms with occupancy and revenue
  async getAllGyms() {
    const result = await pool.query(`
      SELECT
        g.id, g.name, g.city, g.capacity, g.status, g.opens_at, g.closes_at,
        COALESCE(occ.count, 0)::integer as current_occupancy,
        COALESCE(rev.total, 0)::numeric as today_revenue
      FROM gyms g
      LEFT JOIN (
        SELECT gym_id, COUNT(*) as count
        FROM checkins WHERE checked_out IS NULL
        GROUP BY gym_id
      ) occ ON g.id = occ.gym_id
      LEFT JOIN (
        SELECT gym_id, SUM(amount) as total
        FROM payments WHERE paid_at >= CURRENT_DATE
        GROUP BY gym_id
      ) rev ON g.id = rev.gym_id
      ORDER BY g.created_at
    `);
    return result.rows;
  },

  // Live snapshot for a single gym
  async getGymLive(gymId) {
    const [gymResult, occupancy, revenue, recentEvents, activeAnomalies] = await Promise.all([
      pool.query('SELECT * FROM gyms WHERE id = $1', [gymId]),
      statsService.getLiveOccupancy(gymId),
      statsService.getTodayRevenue(gymId),
      pool.query(
        `SELECT c.id, c.checked_in, c.checked_out, m.name as member_name, 'checkin' as event_type
         FROM checkins c JOIN members m ON c.member_id = m.id
         WHERE c.gym_id = $1
         ORDER BY c.checked_in DESC LIMIT 20`,
        [gymId]
      ),
      pool.query(
        `SELECT * FROM anomalies WHERE gym_id = $1 AND resolved = FALSE ORDER BY detected_at DESC`,
        [gymId]
      )
    ]);

    if (gymResult.rows.length === 0) return null;

    const gym = gymResult.rows[0];
    return {
      ...gym,
      current_occupancy: occupancy,
      occupancy_pct: Math.round((occupancy / gym.capacity) * 100),
      today_revenue: revenue,
      recent_events: recentEvents.rows,
      active_anomalies: activeAnomalies.rows
    };
  },

  // Q4: Peak Hours Heatmap from materialized view (<0.3ms target)
  async getPeakHours(gymId) {
    const result = await pool.query(
      'SELECT * FROM gym_hourly_stats WHERE gym_id = $1 ORDER BY day_of_week, hour_of_day',
      [gymId]
    );
    return result.rows;
  },

  // Revenue by plan type for last N days
  async getRevenueByPlan(gymId, days = 30) {
    const result = await pool.query(
      `SELECT plan_type, SUM(amount) as total, COUNT(*) as count
       FROM payments
       WHERE gym_id = $1 AND paid_at >= NOW() - ($2 || ' days')::INTERVAL
       GROUP BY plan_type
       ORDER BY total DESC`,
      [gymId, days]
    );
    return result.rows;
  },

  // Q3: Churn risk members (<1ms target)
  async getChurnRiskMembers(gymId) {
    let query = `
      SELECT id, name, last_checkin_at, gym_id,
        CASE
          WHEN last_checkin_at < NOW() - INTERVAL '60 days' THEN 'CRITICAL'
          WHEN last_checkin_at < NOW() - INTERVAL '45 days' THEN 'HIGH'
          ELSE 'HEALTHY'
        END as risk_level
      FROM members
      WHERE status = 'active' AND last_checkin_at < NOW() - INTERVAL '45 days'
    `;
    const params = [];
    if (gymId) {
      query += ' AND gym_id = $1';
      params.push(gymId);
    }
    query += ' ORDER BY last_checkin_at ASC';

    const result = await pool.query(query, params);
    return result.rows;
  },

  // New vs Renewal ratio for last 30 days
  async getNewVsRenewalRatio(gymId, days = 30) {
    const result = await pool.query(
      `SELECT payment_type, COUNT(*) as count
       FROM payments
       WHERE gym_id = $1 AND paid_at >= NOW() - ($2 || ' days')::INTERVAL
       GROUP BY payment_type`,
      [gymId, days]
    );
    return result.rows;
  },

  // Q5: Cross-gym revenue comparison (<2ms target)
  async getCrossGymRevenue() {
    const result = await pool.query(`
      SELECT g.id as gym_id, g.name as gym_name,
             COALESCE(SUM(p.amount), 0) as total_revenue
      FROM gyms g
      LEFT JOIN payments p ON g.id = p.gym_id AND p.paid_at >= NOW() - INTERVAL '30 days'
      GROUP BY g.id, g.name
      ORDER BY total_revenue DESC
    `);
    return result.rows.map((r, idx) => ({ ...r, rank: idx + 1 }));
  },

  // Get recent events across all gyms (for activity feed)
  async getRecentEvents(limit = 20) {
    const result = await pool.query(`
      (SELECT c.id::text, 'checkin' as event_type, m.name as member_name,
              g.name as gym_name, g.id as gym_id, c.checked_in as timestamp
       FROM checkins c
       JOIN members m ON c.member_id = m.id
       JOIN gyms g ON c.gym_id = g.id
       WHERE c.checked_out IS NULL
       ORDER BY c.checked_in DESC LIMIT $1)
      UNION ALL
      (SELECT p.id::text, 'payment' as event_type, m.name as member_name,
              g.name as gym_name, g.id as gym_id, p.paid_at as timestamp
       FROM payments p
       JOIN members m ON p.member_id = m.id
       JOIN gyms g ON p.gym_id = g.id
       ORDER BY p.paid_at DESC LIMIT $1)
      ORDER BY timestamp DESC LIMIT $1
    `, [limit]);
    return result.rows;
  },

  // Summary bar aggregates
  async getSummary() {
    const [occupancy, revenue, anomalies] = await Promise.all([
      pool.query('SELECT COUNT(*) as total FROM checkins WHERE checked_out IS NULL'),
      pool.query('SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE paid_at >= CURRENT_DATE'),
      pool.query('SELECT COUNT(*) as total FROM anomalies WHERE resolved = FALSE AND dismissed = FALSE')
    ]);
    return {
      total_checked_in: parseInt(occupancy.rows[0].total),
      total_today_revenue: parseFloat(revenue.rows[0].total),
      active_anomalies: parseInt(anomalies.rows[0].total)
    };
  }
};

module.exports = statsService;
