const pool = require('../db/pool');
const { broadcast } = require('../websocket/wsServer');

const anomalyService = {
  // Check all anomaly conditions for all active gyms
  async runDetection() {
    try {
      const gyms = await pool.query("SELECT * FROM gyms WHERE status = 'active'");
      for (const gym of gyms.rows) {
        await this.checkZeroCheckins(gym);
        await this.checkCapacityBreach(gym);
        await this.checkRevenueDrop(gym);
        await this.resolveAnomalies(gym);
      }
      await this.archiveOldResolvedAnomalies();
    } catch (err) {
      console.error('Anomaly detection error:', err.message);
    }
  },

  // Keep resolved anomalies visible for 24h, then archive (delete) them.
  async archiveOldResolvedAnomalies() {
    const result = await pool.query(
      `DELETE FROM anomalies
       WHERE resolved = TRUE
       AND resolved_at IS NOT NULL
       AND resolved_at < NOW() - INTERVAL '24 hours'`
    );

    if (result.rowCount > 0) {
      console.log(`Archived ${result.rowCount} resolved anomalies older than 24 hours`);
    }
  },

  // ANOMALY 1: Zero Check-ins — active gym, no checkins in 2h during operating hours
  async checkZeroCheckins(gym) {
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTimeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;

    // Parse gym operating hours
    const opensAt = gym.opens_at.substring(0, 5);
    const closesAt = gym.closes_at.substring(0, 5);

    // Skip if outside operating hours
    if (currentTimeStr < opensAt || currentTimeStr > closesAt) return;

    const result = await pool.query(
      `SELECT COUNT(*) as count FROM checkins
       WHERE gym_id = $1 AND checked_in > NOW() - INTERVAL '2 hours'`,
      [gym.id]
    );

    if (parseInt(result.rows[0].count) === 0) {
      // Check for existing unresolved anomaly
      const existing = await pool.query(
        `SELECT id FROM anomalies WHERE gym_id = $1 AND type = 'zero_checkins' AND resolved = FALSE`,
        [gym.id]
      );

      if (existing.rows.length === 0) {
        const anomaly = await pool.query(
          `INSERT INTO anomalies (gym_id, type, severity, message)
           VALUES ($1, 'zero_checkins', 'warning', $2) RETURNING *`,
          [gym.id, `${gym.name} has had zero check-ins for over 2 hours during operating hours`]
        );

        broadcast({
          type: 'ANOMALY_DETECTED',
          anomaly_id: anomaly.rows[0].id,
          gym_id: gym.id,
          gym_name: gym.name,
          anomaly_type: 'zero_checkins',
          severity: 'warning',
          message: anomaly.rows[0].message
        });

        console.log(`⚠ Anomaly detected: Zero check-ins at ${gym.name}`);
      }
    }
  },

  // ANOMALY 2: Capacity Breach — occupancy > 90% of capacity
  async checkCapacityBreach(gym) {
    const result = await pool.query(
      `SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL`,
      [gym.id]
    );

    const occupancy = parseInt(result.rows[0].count);
    const threshold = Math.floor(gym.capacity * 0.9);

    if (occupancy > threshold) {
      const existing = await pool.query(
        `SELECT id FROM anomalies WHERE gym_id = $1 AND type = 'capacity_breach' AND resolved = FALSE`,
        [gym.id]
      );

      if (existing.rows.length === 0) {
        const pct = Math.round((occupancy / gym.capacity) * 100);
        const anomaly = await pool.query(
          `INSERT INTO anomalies (gym_id, type, severity, message)
           VALUES ($1, 'capacity_breach', 'critical', $2) RETURNING *`,
          [gym.id, `${gym.name} is at ${pct}% capacity (${occupancy}/${gym.capacity}). Exceeds 90% threshold.`]
        );

        broadcast({
          type: 'ANOMALY_DETECTED',
          anomaly_id: anomaly.rows[0].id,
          gym_id: gym.id,
          gym_name: gym.name,
          anomaly_type: 'capacity_breach',
          severity: 'critical',
          message: anomaly.rows[0].message
        });

        console.log(`🔴 Anomaly detected: Capacity breach at ${gym.name} (${pct}%)`);
      }
    }
  },

  // ANOMALY 3: Revenue Drop — today's revenue < 70% of same day last week
  async checkRevenueDrop(gym) {
    // Today's revenue
    const todayResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments
       WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`,
      [gym.id]
    );

    // Same day last week revenue
    const lastWeekResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM payments
       WHERE gym_id = $1
       AND paid_at >= (CURRENT_DATE - INTERVAL '7 days')
       AND paid_at < (CURRENT_DATE - INTERVAL '6 days')`,
      [gym.id]
    );

    const todayRevenue = parseFloat(todayResult.rows[0].total);
    const lastWeekRevenue = parseFloat(lastWeekResult.rows[0].total);

    // Only trigger if last week had meaningful revenue and today is >30% drop
    if (lastWeekRevenue > 0 && todayRevenue < lastWeekRevenue * 0.7) {
      const existing = await pool.query(
        `SELECT id FROM anomalies WHERE gym_id = $1 AND type = 'revenue_drop' AND resolved = FALSE`,
        [gym.id]
      );

      if (existing.rows.length === 0) {
        const dropPct = Math.round((1 - todayRevenue / lastWeekRevenue) * 100);
        const anomaly = await pool.query(
          `INSERT INTO anomalies (gym_id, type, severity, message)
           VALUES ($1, 'revenue_drop', 'warning', $2) RETURNING *`,
          [gym.id, `${gym.name} revenue is down ${dropPct}% vs same day last week (₹${todayRevenue.toFixed(0)} vs ₹${lastWeekRevenue.toFixed(0)})`]
        );

        broadcast({
          type: 'ANOMALY_DETECTED',
          anomaly_id: anomaly.rows[0].id,
          gym_id: gym.id,
          gym_name: gym.name,
          anomaly_type: 'revenue_drop',
          severity: 'warning',
          message: anomaly.rows[0].message
        });

        console.log(`⚠ Anomaly detected: Revenue drop at ${gym.name} (${dropPct}%)`);
      }
    }
  },

  // Auto-resolve anomalies when conditions clear
  async resolveAnomalies(gym) {
    const activeAnomalies = await pool.query(
      `SELECT * FROM anomalies WHERE gym_id = $1 AND resolved = FALSE AND dismissed = FALSE`,
      [gym.id]
    );

    for (const anomaly of activeAnomalies.rows) {
      let shouldResolve = false;

      if (anomaly.type === 'zero_checkins') {
        // Resolve if there's a new checkin
        const result = await pool.query(
          `SELECT COUNT(*) as count FROM checkins
           WHERE gym_id = $1 AND checked_in > NOW() - INTERVAL '2 hours'`,
          [gym.id]
        );
        shouldResolve = parseInt(result.rows[0].count) > 0;
      }

      if (anomaly.type === 'capacity_breach') {
        // Resolve if occupancy drops below 85%
        const result = await pool.query(
          `SELECT COUNT(*) as count FROM checkins WHERE gym_id = $1 AND checked_out IS NULL`,
          [gym.id]
        );
        const occupancy = parseInt(result.rows[0].count);
        shouldResolve = occupancy < gym.capacity * 0.85;
      }

      if (anomaly.type === 'revenue_drop') {
        // Resolve if revenue recovers to within 80% of last week
        const todayResult = await pool.query(
          `SELECT COALESCE(SUM(amount), 0) as total FROM payments
           WHERE gym_id = $1 AND paid_at >= CURRENT_DATE`,
          [gym.id]
        );
        const lastWeekResult = await pool.query(
          `SELECT COALESCE(SUM(amount), 0) as total FROM payments
           WHERE gym_id = $1
           AND paid_at >= (CURRENT_DATE - INTERVAL '7 days')
           AND paid_at < (CURRENT_DATE - INTERVAL '6 days')`,
          [gym.id]
        );
        const today = parseFloat(todayResult.rows[0].total);
        const lastWeek = parseFloat(lastWeekResult.rows[0].total);
        shouldResolve = lastWeek === 0 || today >= lastWeek * 0.8;
      }

      if (shouldResolve) {
        await pool.query(
          `UPDATE anomalies SET resolved = TRUE, resolved_at = NOW() WHERE id = $1`,
          [anomaly.id]
        );

        broadcast({
          type: 'ANOMALY_RESOLVED',
          anomaly_id: anomaly.id,
          gym_id: gym.id,
          resolved_at: new Date().toISOString()
        });

        console.log(`✓ Anomaly resolved: ${anomaly.type} at ${gym.name}`);
      }
    }
  },

  // Get unresolved anomalies plus resolved anomalies from the last 24h
  async getActiveAnomalies(gymId, severity) {
    let query = `SELECT a.*, g.name as gym_name
                 FROM anomalies a
                 JOIN gyms g ON a.gym_id = g.id
                 WHERE a.dismissed = FALSE
                 AND (
                   a.resolved = FALSE
                   OR (a.resolved = TRUE AND a.resolved_at >= NOW() - INTERVAL '24 hours')
                 )`;
    const params = [];

    if (gymId) {
      params.push(gymId);
      query += ` AND a.gym_id = $${params.length}`;
    }
    if (severity) {
      params.push(severity);
      query += ` AND a.severity = $${params.length}`;
    }

    query += ' ORDER BY a.detected_at DESC';
    const result = await pool.query(query, params);
    return result.rows;
  },

  // Dismiss a warning-level anomaly
  async dismissAnomaly(anomalyId) {
    const anomaly = await pool.query('SELECT * FROM anomalies WHERE id = $1', [anomalyId]);
    if (anomaly.rows.length === 0) return { error: 'not_found' };
    if (anomaly.rows[0].severity === 'critical') return { error: 'cannot_dismiss_critical' };

    await pool.query('UPDATE anomalies SET dismissed = TRUE WHERE id = $1', [anomalyId]);
    return { success: true, anomaly: { ...anomaly.rows[0], dismissed: true } };
  }
};

module.exports = anomalyService;
