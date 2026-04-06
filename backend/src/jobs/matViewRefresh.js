const pool = require('../db/pool');

let refreshInterval = null;

function startMatViewRefresh() {
  // Refresh materialized view every 15 minutes
  refreshInterval = setInterval(async () => {
    try {
      await pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY gym_hourly_stats');
      console.log('Materialized view refreshed');
    } catch (err) {
      console.error('MatView refresh error:', err.message);
    }
  }, 15 * 60 * 1000);

  console.log('Materialized view refresh job started (every 15 minutes)');
}

function stopMatViewRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

module.exports = { startMatViewRefresh, stopMatViewRefresh };
