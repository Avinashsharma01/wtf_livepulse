const express = require('express');
const router = express.Router();
const statsService = require('../services/statsService');

// GET /api/gyms — List all gym locations with occupancy and revenue
router.get('/', async (req, res) => {
  try {
    const gyms = await statsService.getAllGyms();
    res.json(gyms);
  } catch (err) {
    console.error('Error fetching gyms:', err.message);
    res.status(500).json({ error: 'Failed to fetch gyms' });
  }
});

// GET /api/gyms/:id/live — Live snapshot for a single gym
router.get('/:id/live', async (req, res) => {
  try {
    const { id } = req.params;
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid gym ID format' });
    }

    const data = await statsService.getGymLive(id);
    if (!data) {
      return res.status(404).json({ error: 'Gym not found' });
    }
    res.json(data);
  } catch (err) {
    console.error('Error fetching gym live data:', err.message);
    res.status(500).json({ error: 'Failed to fetch gym live data' });
  }
});

// GET /api/gyms/:id/analytics — Analytics for a single gym
router.get('/:id/analytics', async (req, res) => {
  try {
    const { id } = req.params;
    const { dateRange } = req.query;

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid gym ID format' });
    }

    let days = 30;
    if (dateRange === '7d') days = 7;
    else if (dateRange === '90d') days = 90;

    const [peakHours, revenueByPlan, churnRisk, newVsRenewal] = await Promise.all([
      statsService.getPeakHours(id),
      statsService.getRevenueByPlan(id, days),
      statsService.getChurnRiskMembers(id),
      statsService.getNewVsRenewalRatio(id, days)
    ]);

    res.json({
      peak_hours: peakHours,
      revenue_by_plan: revenueByPlan,
      churn_risk: churnRisk,
      new_vs_renewal: newVsRenewal
    });
  } catch (err) {
    console.error('Error fetching analytics:', err.message);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
