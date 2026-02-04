import { WebSocket } from 'ws';
import { exec } from 'node:child_process';

/**
 * OpenClaw Sidecar Client (WebSocket Mode)
 * 
 * Instead of listening on a port (Server), this script connects OUT to a remote
 * WebSocket server. This means you don't need to open firewall ports or expose your IP.
 */

// --- Configuration ---
// The remote server that will send us commands
const REMOTE_WS_URL = process.env.REMOTE_WS_URL || 'wss://your-relay-server.com';
const SHARED_SECRET = process.env.SIDECAR_SECRET || 'your-secure-secret';

function connect() {
  console.log(`🔌 Connecting to ${REMOTE_WS_URL}...`);
  const ws = new WebSocket(REMOTE_WS_URL, {
    headers: { 'Authorization': `Bearer ${SHARED_SECRET}` }
  });

  ws.on('open', () => {
    console.log('✅ Connected to Remote Relay. Waiting for commands...');
    // Optional: Identify ourselves
    ws.send(JSON.stringify({ type: 'register', client: 'openclaw-sidecar' }));
  });

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      
      // Expected Format: { type: 'notify', to: '123', message: 'Hello' }
      if (msg.type === 'notify') {
        const { to, message, channel = 'telegram' } = msg;
        
        if (!to || !message) {
          console.error('❌ Received invalid command:', msg);
          return;
        }

        console.log(`📩 Received Message: "${message}" -> ${to}`);

        // Safe execution
        const escapedMessage = String(message).replace(/'/g, "'\\''");
        const cmd = `./openclaw.mjs message send --channel ${channel} --target "${to}" --message '${escapedMessage}' --json`;

        exec(cmd, (error, stdout, stderr) => {
          if (error) {
            console.error(`❌ CLI Failed:`, stderr || error.message);
            ws.send(JSON.stringify({ type: 'ack', id: msg.id, status: 'error', error: error.message }));
          } else {
            console.log(`✅ Message Sent!`);
            ws.send(JSON.stringify({ type: 'ack', id: msg.id, status: 'sent' }));
          }
        });
      }
    } catch (err) {
      console.error('Error parsing message:', err);
    }
  });

  ws.on('close', () => {
    console.log('❌ Disconnected. Reconnecting in 5s...');
    setTimeout(connect, 5000);
  });

  ws.on('error', (err) => {
    console.error('WebSocket Error:', err.message);
    ws.close();
  });
}

connect();
