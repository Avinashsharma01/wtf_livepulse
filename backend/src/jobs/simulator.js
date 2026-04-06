// Simulator job orchestrator
// Wraps simulatorService for background job management
const simulatorService = require('../services/simulatorService');

function startSimulator(speed = 1) {
  return simulatorService.start(speed);
}

function stopSimulator() {
  return simulatorService.stop();
}

async function resetSimulator() {
  return await simulatorService.reset();
}

function getSimulatorStatus() {
  return simulatorService.getStatus();
}

module.exports = { startSimulator, stopSimulator, resetSimulator, getSimulatorStatus };
