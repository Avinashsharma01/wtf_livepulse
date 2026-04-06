const http = require('http');
const express = require('express');
const cors = require('cors');
const pool = require('./db/pool');
const { setupWebSocket } = require('./websocket/wsServer');
const { startAnomalyDetector } = require('./jobs/anomalyDetector');
const { startMatViewRefresh } = require('./jobs/matViewRefresh');
const { seed } = require('./db/seeds/seed');

// Routes
const gymRoutes = require('./routes/gymRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const anomalyRoutes = require('./routes/anomalyRoutes');
const simulatorRoutes = require('./routes/simulatorRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());




// Health check
app.get('/avinash', (req, res) => {
  res.json({ name: 'Avinash Sharma', timestamp: new Date().toISOString() });
});
// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/gyms', gymRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/anomalies', anomalyRoutes);
app.use('/api/simulator', simulatorRoutes);

// Create HTTP server and attach WebSocket
const server = http.createServer(app);
setupWebSocket(server);

// Startup sequence
async function startServer() {
  // Wait for database to be ready with retries
  let retries = 30;
  while (retries > 0) {
    try {
      await pool.query('SELECT 1');
      console.log('✓ Database connection established');
      break;
    } catch (err) {
      retries--;
      console.log(`Waiting for database... (${retries} retries left)`);
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  if (retries === 0) {
    console.error('✗ Could not connect to database. Exiting.');
    process.exit(1);
  }

  // Run seed if needed
  try {
    const gymCount = await pool.query('SELECT COUNT(*) FROM gyms');
    if (parseInt(gymCount.rows[0].count) === 0) {
      console.log('Database is empty. Running seed...');
      await seed();
    } else {
      console.log(`✓ Database already seeded (${gymCount.rows[0].count} gyms found)`);
    }
  } catch (err) {
    console.log('Running seed on first startup...');
    await seed();
  }

  // Start background jobs
  startAnomalyDetector();
  startMatViewRefresh();

  // Start server
  server.listen(PORT, () => {
    console.log('═══════════════════════════════════════════');
    console.log(`  WTF LivePulse Backend`);
    console.log(`  REST API:    http://localhost:${PORT}`);
    console.log(`  WebSocket:   ws://localhost:${PORT}`);
    console.log(`  Health:      http://localhost:${PORT}/api/health`);
    console.log('═══════════════════════════════════════════');
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app; // Export for testing
