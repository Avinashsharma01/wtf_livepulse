const WebSocket = require('ws');

let wss = null;

function setupWebSocket(server) {
  wss = new WebSocket.Server({ server });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected. Total clients:', wss.clients.size);

    ws.on('close', () => {
      console.log('WebSocket client disconnected. Total clients:', wss.clients.size);
    });

    ws.on('error', (err) => {
      console.error('WebSocket error:', err.message);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({ type: 'CONNECTED', message: 'WebSocket connected to WTF LivePulse' }));
  });

  return wss;
}

function broadcast(data) {
  if (!wss) return;
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

function getClientCount() {
  return wss ? wss.clients.size : 0;
}

module.exports = { setupWebSocket, broadcast, getClientCount };
