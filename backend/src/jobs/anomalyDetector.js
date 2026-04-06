const anomalyService = require('../services/anomalyService');

let detectorInterval = null;

function startAnomalyDetector() {
  // Run every 30 seconds as per spec
  detectorInterval = setInterval(async () => {
    await anomalyService.runDetection();
  }, 30000);

  // Run immediately on startup
  setTimeout(async () => {
    console.log('Running initial anomaly detection...');
    await anomalyService.runDetection();
  }, 5000);

  console.log('Anomaly detector started (runs every 30 seconds)');
}

function stopAnomalyDetector() {
  if (detectorInterval) {
    clearInterval(detectorInterval);
    detectorInterval = null;
  }
}

module.exports = { startAnomalyDetector, stopAnomalyDetector };
