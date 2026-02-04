import { WebSocketServer } from 'ws';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

/**
 * OpenClaw Secure Relay Server
 * 
 * 1. Sidecar Client (Local) connects via WebSocket.
 * 2. Remote Services send HTTP POST to this server.
 * 3. Relay routes the message through the WebSocket.
 */

const WS_PORT = process.env.RELAY_WS_PORT || 8080;
const HTTP_PORT = process.env.RELAY_HTTP_PORT || 8081;
const SECRET = process.env.SIDECAR_SECRET || "your-secure-secret";

// Track active Sidecar connections
let sidecarSocket = null;

// --- 1. WebSocket Server (For Sidecar Client) ---
const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (ws, req) => {
  const auth = req.headers['authorization'];
  if (auth !== `Bearer ${SECRET}`) {
    console.log(`[WS] Unauthorized connection attempt rejected.`);
    ws.close(1008, "Unauthorized");
    return;
  }

  console.log('✅ Sidecar Client connected and ready.');
  sidecarSocket = ws;

  ws.on('close', () => {
    console.log('❌ Sidecar Client disconnected.');
    sidecarSocket = null;
  });
  
  ws.on('message', (data) => {
    console.log('[WS] Received from sidecar:', data.toString());
  });
});

console.log(`📡 WebSocket Relay listening on port ${WS_PORT}`);

// --- 2. HTTP Server (For Remote Services / Webhooks) ---
const httpServer = createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/notify') {
    const auth = req.headers['authorization'];
    if (auth !== `Bearer ${SECRET}`) {
      res.writeHead(403).end('Unauthorized');
      return;
    }

    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      if (!sidecarSocket) {
        res.writeHead(503).end(JSON.stringify({ error: 'Sidecar client not connected' }));
        return;
      }

      try {
        const payload = JSON.parse(body);
        const command = {
          id: randomUUID(),
          type: 'notify',
          to: payload.to,
          message: payload.message,
          channel: payload.channel || 'telegram'
        };

        // Send to Sidecar via WebSocket
        sidecarSocket.send(JSON.stringify(command));
        
        console.log(`[HTTP] Routed message to Sidecar: ${command.id}`);
        res.writeHead(200).end(JSON.stringify({ status: 'queued', id: command.id }));
      } catch (err) {
        res.writeHead(400).end('Invalid JSON');
      }
    });
  } else {
    res.writeHead(404).end();
  }
});

httpServer.listen(HTTP_PORT, () => {
  console.log(`🌐 HTTP API listening on port ${HTTP_PORT}`);
  console.log(`   POST http://your-relay-ip:${HTTP_PORT}/notify`);
});
