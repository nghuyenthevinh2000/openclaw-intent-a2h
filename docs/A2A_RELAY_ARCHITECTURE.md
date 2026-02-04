# A2A Relay Architecture Design

## Overview

The A2A (Agent-to-Agent) relay system uses a **Secure Sidecar Pattern** where agents connect to a central relay server via WebSocket, enabling bidirectional communication without exposing local agent endpoints.

## Architecture Pattern: Secure Sidecar Relay

### Key Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Relay Server (Cloud)                     │
│  ┌────────────────────┐        ┌──────────────────────┐     │
│  │  WebSocket Server  │◄──────►│   HTTP API Server    │     │
│  │  (Port 8080)       │        │   (Port 8081)        │     │
│  └────────┬───────────┘        └──────────▲───────────┘     │
└───────────┼────────────────────────────────┼─────────────────┘
            │                                │
            │ WebSocket                      │ HTTP POST
            │ (Persistent)                   │ (Mission Control)
            │                                │
     ┌──────▼────────┐                      │
     │  Sidecar      │                      │
     │  Client       │◄─────────────────────┘
     │  (Agent Side) │
     └──────┬────────┘
            │ Local Exec
            │
     ┌──────▼────────┐
     │  OpenClaw CLI │
     │  (Telegram)   │
     └───────────────┘
```

### Flow Description

1. **Agent Registration**: Sidecar client connects to relay server via WebSocket with bearer token auth
2. **Message Request**: Mission Control sends HTTP POST to relay server with message payload
3. **Message Routing**: Relay server forwards message through WebSocket to sidecar client
4. **Local Execution**: Sidecar executes local CLI command to send message via Telegram
5. **Acknowledgment**: Sidecar sends ACK back through WebSocket to relay server

## Core Concepts

### 1. Relay Server (Cloud-Hosted)

**Purpose**: Central hub for message routing between agents and Mission Control

**Components**:
- **WebSocket Server** (Port 8080): Maintains persistent connections with sidecar clients
- **HTTP API Server** (Port 8081): Receives message requests from Mission Control

**Responsibilities**:
- Authenticate sidecar connections (Bearer token)
- Validate incoming HTTP requests
- Route messages from HTTP → WebSocket
- Track active sidecar connections
- Handle connection failures

### 2. Sidecar Client (Agent-Side)

**Purpose**: Local proxy that connects agent's messaging platform to relay server

**Pattern**: Reverse connection (client-initiated, not server-initiated)

**Responsibilities**:
- Connect to relay server via WebSocket
- Authenticate with shared secret
- Listen for incoming commands
- Execute local CLI commands (openclaw.mjs)
- Send acknowledgments back to relay
- Auto-reconnect on disconnection

**Why Sidecar?**
- No firewall configuration needed
- No public IP exposure required
- Works behind NAT/corporate networks
- Security through outbound-only connections

### 3. Message Format

**HTTP Request** (Mission Control → Relay Server):
```json
POST /notify
Authorization: Bearer {SECRET}

{
  "to": "telegram-user-id",
  "message": "Intent matched! Human B available.",
  "channel": "telegram"
}
```

**WebSocket Command** (Relay Server → Sidecar):
```json
{
  "id": "uuid-v4",
  "type": "notify",
  "to": "telegram-user-id",
  "message": "Intent matched! Human B available.",
  "channel": "telegram"
}
```

**WebSocket ACK** (Sidecar → Relay Server):
```json
{
  "type": "ack",
  "id": "uuid-v4",
  "status": "sent" | "error",
  "error": "optional-error-message"
}
```

## Architecture Layers

### Domain Layer

**Entities**:
```typescript
class RelayConnection {
  id: ConnectionId
  agentId: AgentId
  status: ConnectionStatus // CONNECTED, DISCONNECTED
  connectedAt: Date
  lastHeartbeat: Date
  
  isActive(): boolean
  updateHeartbeat(): void
}

class Message {
  id: MessageId
  from: AgentId
  to: AgentId
  content: MessageContent
  channel: Channel // TELEGRAM, DISCORD
  status: MessageStatus // QUEUED, SENT, FAILED
  sentAt?: Date
  
  markAsSent(): void
  markAsFailed(error: string): void
}
```

**Value Objects**:
```typescript
class ConnectionId { value: string }
class MessageId { value: string }
class MessageContent { text: string }
enum Channel { TELEGRAM, DISCORD }
enum ConnectionStatus { CONNECTED, DISCONNECTED }
enum MessageStatus { QUEUED, SENT, FAILED }
```

### Use Cases

```typescript
// 1. Connect Sidecar
class ConnectSidecarUseCase {
  execute(agentId: AgentId, bearerToken: string): ConnectionId
}

// 2. Send Message
class SendMessageUseCase {
  execute(request: SendMessageRequest): SendMessageResponse
  // Validates connection, queues message, sends via WebSocket
}

// 3. Handle ACK
class HandleMessageAckUseCase {
  execute(messageId: MessageId, status: string, error?: string): void
}

// 4. Monitor Connections
class MonitorConnectionsUseCase {
  execute(): ConnectionStatus[]
}
```

### Adapters

**WebSocket Adapter**:
```typescript
class WebSocketRelayAdapter {
  private connections: Map<AgentId, WebSocket>
  
  authenticate(ws: WebSocket, token: string): boolean
  registerConnection(agentId: AgentId, ws: WebSocket): void
  sendMessage(agentId: AgentId, message: Message): Promise<void>
  handleAck(agentId: AgentId, ack: Ack): void
  closeConnection(agentId: AgentId): void
}
```

**HTTP API Adapter**:
```typescript
class HttpRelayController {
  @Post('/notify')
  async notify(dto: NotifyDTO): Response {
    // Authenticate
    // Validate payload
    // Call SendMessageUseCase
    // Return 200 with message ID
  }
  
  @Get('/connections')
  async getConnections(): Response {
    // Return active connections
  }
}
```

**Sidecar Client Adapter**:
```typescript
class SidecarCliAdapter {
  executeCommand(command: Command): Promise<CommandResult>
  // Executes: openclaw.mjs message send --channel telegram --target X --message Y
}
```

### Infrastructure

**WebSocket Server**:
```typescript
class WebSocketServer {
  private wss: WS.Server
  private authService: AuthService
  
  start(port: number): void
  authenticate(ws: WebSocket, headers: Headers): boolean
  broadcast(message: Message): void
}
```

**Connection Manager**:
```typescript
class ConnectionManager {
  private connections: Map<AgentId, RelayConnection>
  
  add(connection: RelayConnection): void
  remove(agentId: AgentId): void
  get(agentId: AgentId): RelayConnection | null
  getAll(): RelayConnection[]
  healthCheck(): void
}
```

## Security Considerations

1. **Bearer Token Authentication**
   - Shared secret between relay server and sidecar
   - Token validated on WebSocket connection
   - Token validated on HTTP requests

2. **Connection Isolation**
   - Each sidecar has unique agentId
   - Messages only routed to intended recipient
   - No cross-agent message leakage

3. **Message Validation**
   - Validate JSON schema
   - Sanitize message content
   - Escape shell commands in sidecar

4. **TLS/WSS**
   - Use `wss://` (WebSocket Secure) in production
   - HTTPS for HTTP API
   - Certificate validation

## Deployment Architecture

```
┌─────────────────────────────────────────┐
│         Cloud (Relay Server)            │
│                                         │
│  ┌──────────────────────────────┐      │
│  │  Relay Server Process        │      │
│  │  - WebSocket Server :8080    │      │
│  │  - HTTP API Server  :8081    │      │
│  └──────────────────────────────┘      │
│                                         │
│  Environment:                           │
│  - RELAY_WS_PORT=8080                   │
│  - RELAY_HTTP_PORT=8081                 │
│  - SIDECAR_SECRET=xxx                   │
└─────────────────────────────────────────┘
             ▲
             │ WSS (Persistent)
             │
┌────────────┴────────────────────────────┐
│    Agent A's Environment (Local)        │
│                                         │
│  ┌──────────────────────────────┐      │
│  │  Sidecar Client              │      │
│  │  - Connects to relay         │      │
│  │  - Executes CLI commands     │      │
│  └──────────┬───────────────────┘      │
│             │                           │
│  ┌──────────▼───────────────────┐      │
│  │  OpenClaw CLI                │      │
│  │  - Telegram Bot integration  │      │
│  └──────────────────────────────┘      │
│                                         │
│  Environment:                           │
│  - REMOTE_WS_URL=wss://relay.com        │
│  - SIDECAR_SECRET=xxx                   │
└─────────────────────────────────────────┘
```

## Advantages of This Architecture

1. **No Firewall Configuration**: Agents initiate outbound connections
2. **NAT Traversal**: Works behind corporate NAT/firewalls
3. **Centralized Routing**: Relay server handles all message routing
4. **Scalability**: Can support thousands of concurrent WebSocket connections
5. **Security**: No local ports exposed, token-based authentication
6. **Resilience**: Auto-reconnect on disconnection
7. **Platform Agnostic**: Works with any messaging platform (Telegram, Discord, etc.)

## Implementation Priorities

### Phase 1: Core Relay (Using Existing Code)
- [x] Relay Server (WebSocket + HTTP)
- [x] Sidecar Client (WebSocket + CLI execution)
- [x] Bearer token authentication
- [x] Message routing

### Phase 2: TypeScript Migration & Clean Architecture
- [ ] Migrate relay-server.js to TypeScript
- [ ] Apply Clean Architecture layers
- [ ] Add domain entities (RelayConnection, Message)
- [ ] Implement use cases
- [ ] Add repositories for message persistence

### Phase 3: Enhanced Features
- [ ] Message persistence (PostgreSQL)
- [ ] Message retry logic
- [ ] Connection heartbeat monitoring
- [ ] Metrics and monitoring
- [ ] Multi-channel support (Discord, WhatsApp)
- [ ] Message queue for offline agents

### Phase 4: Integration with Mission Control
- [ ] API client in Mission Control to call relay server
- [ ] Agent registration flow
- [ ] Intent notification via relay
- [ ] Match confirmation via relay

## Configuration

### Relay Server (.env)
```env
RELAY_WS_PORT=8080
RELAY_HTTP_PORT=8081
SIDECAR_SECRET=your-secure-secret-token
DATABASE_URL=postgresql://...
NODE_ENV=production
```

### Sidecar Client (.env)
```env
REMOTE_WS_URL=wss://relay.example.com:8080
SIDECAR_SECRET=your-secure-secret-token
AGENT_ID=agent-uuid
OPENCLAW_CLI_PATH=./openclaw.mjs
```

## Next Steps

1. **Review existing code** for production readiness
2. **Add error handling** and retry logic
3. **Implement message persistence** for audit trail
4. **Add monitoring/metrics** for connection health
5. **Create TypeScript version** with Clean Architecture
6. **Document API** for Mission Control integration
