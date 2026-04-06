const express = require('express');
const router = express.Router();
const statsService = require('../services/statsService');

// GET /api/analytics/cross-gym — Revenue comparison across all gyms
router.get('/cross-gym', async (req, res) => {
  try {
    const data = await statsService.getCrossGymRevenue();
    res.json(data);
  } catch (err) {
    console.error('Error fetching cross-gym analytics:', err.message);
    res.status(500).json({ error: 'Failed to fetch cross-gym analytics' });
  }
});

// GET /api/analytics/summary — Summary bar aggregates
router.get('/summary', async (req, res) => {
  try {
    const data = await statsService.getSummary();
    res.json(data);
  } catch (err) {
    console.error('Error fetching summary:', err.message);
    res.status(500).json({ error: 'Failed to fetch summary' });
  }
});

// GET /api/analytics/events — Recent events across all gyms
router.get('/events', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const events = await statsService.getRecentEvents(limit);
    res.json(events);
  } catch (err) {
    console.error('Error fetching events:', err.message);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

module.exports = router;
