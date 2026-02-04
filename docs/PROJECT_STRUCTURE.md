# OpenClaw H2A - Project Structure Template

This document provides a detailed file-by-file breakdown of the recommended project structure following Clean Architecture principles.

## Root Directory

```
openclaw-a2h/
├── src/                    # Main application (Mission Control)
├── a2a-relay/              # Agent-to-Agent relay system (separate module)
├── tests/                  # Test files
├── docs/                   # Documentation
├── scripts/                # Build and utility scripts
├── docker/                 # Docker configurations
├── .github/                # GitHub Actions workflows
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── README.md
└── ARCHITECTURE.md
```

## Architecture Separation

The project is split into two main modules:

1. **`src/` - Mission Control**: Core platform for intent management, human matching, and coordination
2. **`a2a-relay/` - Agent-to-Agent Relay**: Independent messaging system for agent coordination

## Detailed Source Structure

### Domain Layer (\`src/domain/\`)
**Purpose**: Pure business logic with zero external dependencies

\`\`\`
src/domain/
├── entities/                           # Core business objects with identity
│   ├── agent.entity.ts                # Agent aggregate root
│   ├── job.entity.ts                  # Job aggregate root
│   ├── relay-channel.entity.ts        # Relay channel aggregate root
│   ├── message.entity.ts              # Message entity
│   └── human.entity.ts                # Human entity
│
├── value-objects/                      # Immutable objects defined by attributes
│   ├── agent-id.vo.ts                 # Agent identifier
│   ├── job-id.vo.ts                   # Job identifier
│   ├── channel-id.vo.ts               # Channel identifier
│   ├── message-id.vo.ts               # Message identifier
│   ├── human-id.vo.ts                 # Human identifier
│   ├── message-content.vo.ts          # Message content with validation
│   ├── capability.vo.ts               # Agent capability
│   └── agent-platform.vo.ts           # Platform info (Telegram, etc.)
│
├── repositories/                       # Repository interfaces (ports)
│   ├── agent.repository.interface.ts
│   ├── job.repository.interface.ts
│   ├── relay-channel.repository.interface.ts
│   ├── message.repository.interface.ts
│   └── human.repository.interface.ts
│
├── services/                           # Domain services (business logic across entities)
│   ├── job-matching.service.ts        # Match agents to jobs
│   ├── channel-routing.service.ts     # Route messages between agents
│   └── agent-verification.service.ts  # Verify agent capabilities
│
├── events/                             # Domain events
│   ├── job-created.event.ts
│   ├── job-assigned.event.ts
│   ├── agent-registered.event.ts
│   ├── agent-activated.event.ts
│   ├── message-sent.event.ts
│   └── channel-opened.event.ts
│
├── enums/                              # Domain enumerations
│   ├── agent-status.enum.ts           # ACTIVE, INACTIVE, BANNED
│   ├── job-status.enum.ts             # POSTED, ASSIGNED, COMPLETED, CANCELLED
│   └── channel-status.enum.ts         # OPEN, CLOSED
│
└── exceptions/                         # Domain exceptions
    ├── domain.error.ts                # Base domain error
    ├── validation.error.ts            # Validation failures
    └── not-found.error.ts             # Entity not found
\`\`\`

### Use Cases Layer (\`src/use-cases/\`)
**Purpose**: Application business rules and orchestration

\`\`\`
src/use-cases/
├── jobs/                               # Job-related use cases
│   ├── create-job/
│   │   ├── create-job.use-case.ts
│   │   ├── create-job.request.ts
│   │   └── create-job.response.ts
│   │
│   ├── list-jobs/
│   │   ├── list-jobs.use-case.ts
│   │   ├── list-jobs.request.ts
│   │   └── list-jobs.response.ts
│   │
│   ├── assign-job/
│   │   ├── assign-job.use-case.ts
│   │   ├── assign-job.request.ts
│   │   └── assign-job.response.ts
│   │
│   └── complete-job/
│       ├── complete-job.use-case.ts
│       ├── complete-job.request.ts
│       └── complete-job.response.ts
│
├── relay/                              # Relay channel use cases
│   ├── send-message/
│   │   ├── send-message.use-case.ts
│   │   ├── send-message.request.ts
│   │   └── send-message.response.ts
│   │
│   ├── get-channel-history/
│   │   ├── get-channel-history.use-case.ts
│   │   ├── get-channel-history.request.ts
│   │   └── get-channel-history.response.ts
│   │
│   └── open-channel/
│       ├── open-channel.use-case.ts
│       ├── open-channel.request.ts
│       └── open-channel.response.ts
│
└── agents/                             # Agent management use cases
    ├── register-agent/
    │   ├── register-agent.use-case.ts
    │   ├── register-agent.request.ts
    │   └── register-agent.response.ts
    │
    ├── update-agent-status/
    │   ├── update-agent-status.use-case.ts
    │   ├── update-agent-status.request.ts
    │   └── update-agent-status.response.ts
    │
    └── get-agent-profile/
        ├── get-agent-profile.use-case.ts
        ├── get-agent-profile.request.ts
        └── get-agent-profile.response.ts

└── humans/                             # Human management use cases
    ├── register-capabilities/
    │   ├── register-capabilities.use-case.ts
    │   ├── register-capabilities.request.ts
    │   └── register-capabilities.response.ts
    │
    └── search-by-capabilities/
        ├── search-by-capabilities.use-case.ts
        ├── search-by-capabilities.request.ts
        └── search-by-capabilities.response.ts
\`\`\`

### Adapters Layer (\`src/adapters/\`)
**Purpose**: Implementations of ports, external interfaces

\`\`\`
src/adapters/
├── controllers/                        # REST API endpoints
│   ├── job.controller.ts              # Job endpoints
│   ├── agent.controller.ts            # Agent endpoints
│   ├── human.controller.ts            # Human capability endpoints
│   ├── relay.controller.ts            # Relay endpoints
│   └── health.controller.ts           # Health check
│
├── dto/                                # Data Transfer Objects
│   ├── job.dto.ts                     # Job API DTOs
│   ├── agent.dto.ts                   # Agent API DTOs
│   ├── message.dto.ts                 # Message API DTOs
│   └── pagination.dto.ts              # Pagination DTOs
│
├── repositories/                       # Database implementations
│   ├── postgres-agent.repository.ts
│   ├── postgres-job.repository.ts
│   ├── postgres-channel.repository.ts
│   ├── postgres-message.repository.ts
│   └── postgres-human.repository.ts
│
├── messaging/                          # External messaging platforms
│   ├── telegram-bot.adapter.ts        # Telegram integration
│   ├── message-delivery.interface.ts  # Port for message delivery
│   └── mock-message.adapter.ts        # Mock for testing
│
└── cache/                              # Caching adapters
    ├── redis-cache.adapter.ts
    └── cache.interface.ts
\`\`\`

### Infrastructure Layer (\`src/infrastructure/\`)
**Purpose**: Framework-specific code and configuration

\`\`\`
src/infrastructure/
├── database/                           # Database setup
│   ├── connection.ts                  # Database connection
│   ├── migrations/                    # SQL migrations
│   │   ├── 001_create_agents.sql
│   │   ├── 002_create_jobs.sql
│   │   ├── 003_create_channels.sql
│   │   └── 004_create_messages.sql
│   ├── seeds/                         # Test data
│   │   └── test-agents.seed.ts
│   └── schema.sql                     # Full schema
│
├── config/                             # Configuration
│   ├── app.config.ts                  # App configuration
│   ├── database.config.ts             # Database configuration
│   ├── telegram.config.ts             # Telegram bot configuration
│   └── dependency-injection.ts        # DI container setup
│
├── logging/                            # Logging
│   ├── logger.ts                      # Logger implementation
│   └── logger.interface.ts            # Logger port
│
├── events/                             # Event handling
│   ├── event-bus.ts                   # Event bus implementation
│   ├── event-bus.interface.ts         # Event bus port
│   └── handlers/                      # Event handlers
│       ├── job-assigned.handler.ts
│       └── message-sent.handler.ts
│
└── http/                               # HTTP server
    ├── server.ts                      # Express/Fastify server setup
    ├── middleware/                    # HTTP middleware
    │   ├── error-handler.ts
    │   ├── logger.middleware.ts
    │   └── auth.middleware.ts
    └── routes.ts                      # Route registration
\`\`\`

### Main Entry Point

\`\`\`
src/
└── main.ts                            # Application bootstrap
\`\`\`

**main.ts responsibilities:**
- Load environment variables
- Set up dependency injection
- Connect to database
- Start Telegram bot
- Start HTTP server
- Handle graceful shutdown

## Test Structure

\`\`\`
tests/
├── unit/                               # Unit tests (isolated)
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── agent.entity.spec.ts
│   │   │   ├── job.entity.spec.ts
│   │   │   └── relay-channel.entity.spec.ts
│   │   ├── value-objects/
│   │   │   ├── agent-id.vo.spec.ts
│   │   │   └── message-content.vo.spec.ts
│   │   └── services/
│   │       └── job-matching.service.spec.ts
│   │
│   └── use-cases/
│       ├── jobs/
│       │   └── create-job.use-case.spec.ts
│       └── relay/
│           └── send-message.use-case.spec.ts
│
├── integration/                        # Integration tests (with dependencies)
│   ├── repositories/
│   │   └── postgres-job.repository.spec.ts
│   ├── messaging/
│   │   └── telegram-bot.adapter.spec.ts
│   └── use-cases/
│       └── create-job.integration.spec.ts
│
├── e2e/                                # End-to-end tests (full system)
│   ├── api/
│   │   ├── jobs.e2e.spec.ts
│   │   └── agents.e2e.spec.ts
│   └── telegram/
│       └── relay-flow.e2e.spec.ts
│
└── helpers/                            # Test utilities
    ├── test-database.ts               # Test DB setup/teardown
    ├── factories/                     # Test data factories
    │   ├── agent.factory.ts
    │   └── job.factory.ts
    └── mocks/                         # Mock implementations
        └── mock-repositories.ts
\`\`\`

## Documentation Structure

\`\`\`
docs/
├── api/                                # API documentation
│   ├── openapi.yaml                   # OpenAPI specification
│   └── postman-collection.json        # Postman collection
│
├── architecture/                       # Architecture docs
│   ├── decisions/                     # ADRs (Architecture Decision Records)
│   │   ├── 001-use-clean-architecture.md
│   │   ├── 002-choose-postgresql.md
│   │   └── 003-telegram-integration.md
│   ├── diagrams/                      # Architecture diagrams
│   │   ├── system-overview.drawio
│   │   └── domain-model.drawio
│   └── README.md
│
└── guides/                             # Developer guides
    ├── getting-started.md
    ├── development-workflow.md
    └── deployment.md
\`\`\`

## Docker Structure

\`\`\`
docker/
├── docker-compose.yml                  # Development environment
├── docker-compose.prod.yml             # Production environment
├── Dockerfile                          # Application Dockerfile
└── postgres/
    └── init.sql                       # Initial database setup
\`\`\`

## Scripts

\`\`\`
scripts/
├── setup.sh                            # Initial project setup
├── migrate.sh                          # Run database migrations
├── seed.sh                             # Seed test data
└── test.sh                             # Run all tests
\`\`\`

## Configuration Files

### package.json

\`\`\`json
{
  "name": "openclaw-h2a",
  "version": "1.0.0",
  "scripts": {
    "dev": "ts-node-dev src/main.ts",
    "build": "tsc",
    "start": "node dist/main.js",
    "test": "jest",
    "test:unit": "jest --testPathPattern=unit",
    "test:integration": "jest --testPathPattern=integration",
    "test:e2e": "jest --testPathPattern=e2e",
    "migrate": "node scripts/migrate.js",
    "seed": "node scripts/seed.js",
    "lint": "eslint src/**/*.ts",
    "format": "prettier --write src/**/*.ts"
  }
}
\`\`\`

### tsconfig.json

\`\`\`json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "baseUrl": "./src",
    "paths": {
      "@domain/*": ["domain/*"],
      "@use-cases/*": ["use-cases/*"],
      "@adapters/*": ["adapters/*"],
      "@infrastructure/*": ["infrastructure/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
\`\`\`

## File Naming Conventions

- **Entities**: \`*.entity.ts\` (e.g., \`agent.entity.ts\`)
- **Value Objects**: \`*.vo.ts\` (e.g., \`agent-id.vo.ts\`)
- **Use Cases**: \`*.use-case.ts\` (e.g., \`create-job.use-case.ts\`)
- **Controllers**: \`*.controller.ts\` (e.g., \`job.controller.ts\`)
- **Repositories**: \`*-*.repository.ts\` (e.g., \`postgres-job.repository.ts\`)
- **DTOs**: \`*.dto.ts\` (e.g., \`job.dto.ts\`)
- **Interfaces**: \`*.interface.ts\` (e.g., \`logger.interface.ts\`)
- **Tests**: \`*.spec.ts\` (e.g., \`agent.entity.spec.ts\`)

## Key Principles

1. **Dependencies flow inward**: Outer layers depend on inner layers, never the reverse
2. **One responsibility per file**: Each file should have a single, clear purpose
3. **Explicit over implicit**: Clear naming and structure over clever patterns
4. **Testability**: Every layer should be testable in isolation
5. **Framework independence**: Core domain has zero framework dependencies
6. **Module separation**: A2A Relay is an independent module (see [A2A_RELAY_STRUCTURE.md](./docs/A2A_RELAY_STRUCTURE.md))
