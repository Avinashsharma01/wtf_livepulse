const express = require('express');
const router = express.Router();
const anomalyService = require('../services/anomalyService');

// GET /api/anomalies — List all active anomalies
router.get('/', async (req, res) => {
  try {
    const { gym_id, severity } = req.query;
    const anomalies = await anomalyService.getActiveAnomalies(gym_id, severity);
    res.json(anomalies);
  } catch (err) {
    console.error('Error fetching anomalies:', err.message);
    res.status(500).json({ error: 'Failed to fetch anomalies' });
  }
});

// PATCH /api/anomalies/:id/dismiss — Dismiss a warning-level anomaly
router.patch('/:id/dismiss', async (req, res) => {
  try {
    const { id } = req.params;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({ error: 'Invalid anomaly ID format' });
    }

    const result = await anomalyService.dismissAnomaly(id);

    if (result.error === 'not_found') {
      return res.status(404).json({ error: 'Anomaly not found' });
    }
    if (result.error === 'cannot_dismiss_critical') {
      return res.status(403).json({ error: 'Critical anomalies cannot be dismissed' });
    }

    res.json(result.anomaly);
  } catch (err) {
    console.error('Error dismissing anomaly:', err.message);
    res.status(500).json({ error: 'Failed to dismiss anomaly' });
  }
});

module.exports = router;
