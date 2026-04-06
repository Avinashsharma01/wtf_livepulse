const express = require('express');
const router = express.Router();
const simulatorService = require('../services/simulatorService');

// POST /api/simulator/start — Start the simulation engine
router.post('/start', (req, res) => {
  try {
    const speed = parseInt(req.body.speed) || 1;
    if (![1, 5, 10].includes(speed)) {
      return res.status(400).json({ error: 'Speed must be 1, 5, or 10' });
    }
    const result = simulatorService.start(speed);
    res.json(result);
  } catch (err) {
    console.error('Error starting simulator:', err.message);
    res.status(500).json({ error: 'Failed to start simulator' });
  }
});

// POST /api/simulator/stop — Pause the simulation engine
router.post('/stop', (req, res) => {
  try {
    const result = simulatorService.stop();
    res.json(result);
  } catch (err) {
    console.error('Error stopping simulator:', err.message);
    res.status(500).json({ error: 'Failed to stop simulator' });
  }
});

// POST /api/simulator/reset — Reset simulation
router.post('/reset', async (req, res) => {
  try {
    const result = await simulatorService.reset();
    res.json(result);
  } catch (err) {
    console.error('Error resetting simulator:', err.message);
    res.status(500).json({ error: 'Failed to reset simulator' });
  }
});

// GET /api/simulator/status — Get simulator status
router.get('/status', (req, res) => {
  res.json(simulatorService.getStatus());
});

module.exports = router;
