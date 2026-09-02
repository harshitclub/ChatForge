# ChatForge — Backend Blueprint & Prototype Architecture

> **A Clean, Secure, and Highly Optimized Modular Monolith Chat Backend**  
> Built with **Node.js, Express, TypeScript, `ws` (Native WebSockets), Zod, PostgreSQL (Docker), and Prisma**.

---

## Table of Contents
1. [Project Overview & Architectural Philosophy](#1-project-overview--architectural-philosophy)
2. [Tech Stack & Decision Rationale](#2-tech-stack--decision-rationale)
3. [Dockerized Database Setup](#3-dockerized-database-setup)
4. [Modular Monolith Directory Layout](#4-modular-monolith-directory-layout)
5. [Database Schema & Indexing (Prisma)](#5-database-schema--indexing-prisma)
6. [WebSocket Communication Protocol](#6-websocket-communication-protocol)
7. [Security & Optimization Blueprint](#7-security--optimization-blueprint)
8. [Step-by-Step Implementation Milestones](#8-step-by-step-implementation-milestones)
9. [Interview Mastery & Senior Talking Points](#9-interview-mastery--senior-talking-points)

---

## 1. Project Overview & Architectural Philosophy

ChatForge is designed to showcase core backend engineering principles without unnecessary bloat:
* **Modular Monolith**: Organized into self-contained vertical feature modules (`auth`, `chat`, `websocket`) with a shared infrastructure layer.
* **Protocol-Level WebSocket Mastery**: Uses the native standard `ws` library (RFC 6455) instead of abstractions like Socket.IO to demonstrate a deep understanding of TCP handshakes, framing, and lifecycle events.
* **Zero-Overengineering**: Avoids distributed queue bloat (Redis/BullMQ) for a single instance while retaining in-memory state structures that can easily be adapted for distributed scaling.
* **Fail-Safe & Type-Safe**: Strict TypeScript configuration, compile-time types, and runtime schema enforcement using Zod.

```
                                  CHATFORGE ARCHITECTURE
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                                       HTTP SERVER                                       │
│                                (Node.js http.createServer)                              │
├─────────────────────────────────────────────┬───────────────────────────────────────────┤
│           Express REST APIs (HTTP)          │         WebSocket Engine (ws)             │
├──────────────────────┬──────────────────────┼───────────────────────────────────────────┤
│     Auth Module      │     Chat Module      │             WebSocket Module              │
│  - POST /signup      │  - POST /rooms       │  - Handshake Auth & CSWSH Protection      │
│  - POST /login       │  - GET  /rooms       │  - ConnectionManager (Multi-tab support)  │
│  - GET  /me          │  - GET  /messages    │  - Event Dispatcher (Zod Validation)      │
│  - 7-Day JWT         │  - Cursor Pagination │  - Heartbeat Engine (Zombie Killer)       │
├──────────────────────┴──────────────────────┴───────────────────────────────────────────┤
│                                      SHARED LAYER                                       │
│          - Prisma Client (PostgreSQL)  - Error Handler  - Config & Env Validation       │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│                             DOCKERIZED DATABASE (PostgreSQL)                            │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack & Decision Rationale

| Tool | Purpose | Why Chosen for ChatForge |
| :--- | :--- | :--- |
| **Node.js + TypeScript** | Runtime & Language | Static type safety across REST contracts, WS events, and database models. |
| **Express.js** | HTTP Framework | Lightweight, clean routing for authentication and message history retrieval. |
| **`ws` Library** | WebSocket Protocol | Pure implementation of RFC 6455. Gives granular control over TCP upgrades, ping/pong frames, and binary/text frames. |
| **Zod** | Data Validation | Runtime schema validation for both incoming HTTP request bodies and WS JSON payloads. |
| **PostgreSQL + Docker** | Database & Container | Robust relational database running in a lightweight local container. |
| **Prisma ORM** | Data Access Layer | Type-safe query building, effortless migrations, and clean model definitions. |
| **Bcrypt & JWT** | Simple Auth | Secure password hashing (`bcrypt`) and stateless token verification (7-day single token). |

---

## 3. Dockerized Database Setup

To keep local development clean and isolated, PostgreSQL will run inside a Docker container via `docker-compose.yml`.

### `docker-compose.yml` (located in `backend/`):
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: chatforge_postgres
    restart: always
    environment:
      POSTGRES_USER: chatforge_user
      POSTGRES_PASSWORD: chatforge_password
      POSTGRES_DB: chatforge_db
    ports:
      - "5432:5432"
    volumes:
      - chatforge_pgdata:/var/lib/postgresql/data

volumes:
  chatforge_pgdata:
```

### Environment Variable (`.env`):
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://chatforge_user:chatforge_password@localhost:5432/chatforge_db?schema=public"
JWT_SECRET="super_secret_chatforge_jwt_key_change_in_production"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="http://localhost:3000"
```

---

## 4. Modular Monolith Directory Layout

```text
backend/
├── docker-compose.yml             # PostgreSQL container definition
├── .env.example                   # Environment configuration template
├── package.json
├── tsconfig.json                  # Strict TypeScript configuration
├── prisma/
│   ├── schema.prisma              # Data models: User, Room, RoomMember, Message
│   └── migrations/                # Generated SQL migration history
└── src/
    ├── config/
    │   └── env.ts                 # Validates process.env with Zod at startup
    ├── shared/
    │   ├── prisma.ts              # Singleton Prisma Client
    │   ├── errors/
    │   │   ├── AppError.ts        # Custom HTTP & WS error classes
    │   │   └── errorHandler.ts    # Centralized Express error handler
    │   ├── middlewares/
    │   │   └── auth.middleware.ts # Protects REST routes with JWT
    │   └── types/
    │       └── index.ts           # Global interfaces & ambient declarations
    ├── modules/
    │   ├── auth/                  # === AUTH MODULE ===
    │   │   ├── auth.controller.ts # Route handlers (signup, login, me)
    │   │   ├── auth.service.ts    # Business logic (hash, verify, token issue)
    │   │   ├── auth.routes.ts     # Express router definition
    │   │   └── auth.schema.ts     # Zod input validation schemas
    │   ├── chat/                  # === CHAT REST MODULE ===
    │   │   ├── chat.controller.ts # REST handlers (create room, get history)
    │   │   ├── chat.service.ts    # Room queries & cursor-based message pagination
    │   │   ├── chat.routes.ts     # Express router definition
    │   │   └── chat.schema.ts     # Zod query & body schemas
    │   └── websocket/             # === REAL-TIME WS MODULE ===
    │       ├── wsServer.ts        # WebSocket initialization & upgrade handler
    │       ├── ConnectionManager.ts # Active sockets, user mappings & room state
    │       ├── Heartbeat.ts       # Ping/Pong liveness tracker (zombie killer)
    │       ├── dispatcher.ts      # Event router: incoming frame -> validator -> handler
    │       ├── events/
    │       │   ├── ws.events.ts   # Enum of all WS event types
    │       │   └── ws.schemas.ts  # Zod schemas for every incoming WS frame
    │       └── handlers/
    │           ├── message.handler.ts # Handles MESSAGE:SEND & persistence
    │           ├── room.handler.ts    # Handles ROOM:JOIN & ROOM:LEAVE
    │           └── typing.handler.ts  # Handles ephemeral USER:TYPING indicators
    ├── app.ts                     # Express application configuration
    └── server.ts                  # HTTP + WS server entry point & graceful shutdown
```

---

## 5. Database Schema & Indexing (Prisma)

Optimized for high read performance on chat histories and relational integrity.

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id           String       @id @default(uuid())
  email        String       @unique
  username     String       @unique
  passwordHash String
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt

  memberships  RoomMember[]
  messages     Message[]

  @@map("users")
}

model Room {
  id          String       @id @default(uuid())
  name        String?      // Optional for 1-on-1 direct messages
  isGroup     Boolean      @default(false)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  members     RoomMember[]
  messages    Message[]

  @@map("rooms")
}

model RoomMember {
  id        String   @id @default(uuid())
  userId    String
  roomId    String
  joinedAt  DateTime @default(now())

  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  room      Room     @relation(fields: [roomId], references: [id], onDelete: Cascade)

  @@unique([userId, roomId]) // Prevent duplicate room memberships
  @@index([userId])
  @@index([roomId])
  @@map("room_members")
}

model Message {
  id        String   @id @default(uuid())
  roomId    String
  senderId  String
  content   String   @db.Text
  createdAt DateTime @default(now())

  room      Room     @relation(fields: [roomId], references: [id], onDelete: Cascade)
  sender    User     @relation(fields: [senderId], references: [id], onDelete: Cascade)

  // CRITICAL INDEX: Composite index for lightning-fast cursor-based history pagination
  @@index([roomId, createdAt(sort: Desc)])
  @@map("messages")
}
```

---

## 6. WebSocket Communication Protocol

### 6.1 Standard JSON Envelope Format
All messages exchanged over WebSocket follow this standard envelope:

```typescript
export interface WSEventEnvelope<T = unknown> {
  event: WSEventType;       // e.g., "MESSAGE:SEND"
  data: T;                  // Typed payload validated with Zod
  meta?: {
    clientMsgId?: string;   // Optimistic UI tracking
    timestamp?: number;     // Epoch millisecond timestamp
  };
}
```

### 6.2 Event Types Enum
```typescript
export enum WSEventType {
  // Client -> Server
  JOIN_ROOM = 'ROOM:JOIN',
  LEAVE_ROOM = 'ROOM:LEAVE',
  SEND_MESSAGE = 'MESSAGE:SEND',
  TYPING = 'USER:TYPING',

  // Server -> Client
  NEW_MESSAGE = 'MESSAGE:NEW',
  MESSAGE_ACK = 'MESSAGE:ACK',
  USER_JOINED = 'ROOM:USER_JOINED',
  USER_LEFT = 'ROOM:USER_LEFT',
  TYPING_STATUS = 'USER:TYPING_STATUS',
  ERROR = 'SYSTEM:ERROR',
}
```

### 6.3 Example Frame Payloads

#### **Client Sending a Message:**
```json
{
  "event": "MESSAGE:SEND",
  "data": {
    "roomId": "e3b0c442-98fc-1c14-9afb-4c8996fb9242",
    "content": "Hey team, the backend is ready!"
  },
  "meta": {
    "clientMsgId": "temp-client-uuid-001",
    "timestamp": 1717001234567
  }
}
```

#### **Server Broadcasting to Room Members:**
```json
{
  "event": "MESSAGE:NEW",
  "data": {
    "id": "db-msg-uuid-999",
    "roomId": "e3b0c442-98fc-1c14-9afb-4c8996fb9242",
    "sender": {
      "id": "user-uuid-123",
      "username": "alex"
    },
    "content": "Hey team, the backend is ready!",
    "createdAt": "2026-09-01T12:00:00.000Z"
  }
}
```

#### **Server Acknowledging the Sender (Optimistic UI Confirmation):**
```json
{
  "event": "MESSAGE:ACK",
  "data": {
    "clientMsgId": "temp-client-uuid-001",
    "messageId": "db-msg-uuid-999",
    "status": "DELIVERED"
  }
}
```

---

## 7. Security & Optimization Blueprint

### 1. Cross-Site WebSocket Hijacking (CSWSH) Defense
* When the client initiates the WebSocket upgrade request, the server inspects the `Origin` header.
* If the origin does not match the allowed whitelist (`CORS_ORIGIN`), reject immediately with `403 Forbidden` before establishing TCP connection.

### 2. Handshake-Level Authentication
* The client passes the JWT as a query parameter (or header): `ws://localhost:5000/ws?token=<JWT>`.
* The server extracts and verifies the token **before** completing `wss.handleUpgrade()`.
* Unauthorized attempts receive `401 Unauthorized` without consuming memory or socket file descriptors.

### 3. Heartbeat & Zombie Socket Killer
* Dead TCP connections (e.g., abrupt client power loss or network drop) can linger indefinitely, exhausting server memory.
* The server executes a **Ping/Pong interval** every 30 seconds:
  1. Set `socket.isAlive = false`.
  2. Send a `ping` control frame.
  3. When client responds with `pong`, set `socket.isAlive = true`.
  4. Any socket still marked `isAlive === false` on the next interval is forcefully terminated (`socket.terminate()`).

### 4. Per-Socket Rate Limiting & DoS Protection
* Enforce `maxPayload: 64 * 1024` (64 KB) in `ws.Server` options to reject oversized frames.
* Implement a sliding window counter per connection: max **10 messages per second**. Exceeding clients receive a `SYSTEM:ERROR` frame; persistent violators are disconnected.

### 5. Memory Leak Prevention
* Sockets stored in `ConnectionManager` are bound to `Set<WebSocket>` references.
* When a socket closes (`'close'` event), it is automatically pruned from all user maps and room sets.

### 6. Graceful Shutdown
* On `SIGINT` / `SIGTERM`:
  1. Stop accepting new HTTP requests and WS upgrades.
  2. Broadcast a `1001 Going Away` close code to all connected sockets.
  3. Close all active sockets cleanly.
  4. Disconnect Prisma client.
  5. Terminate the Node process gracefully.

---

## 8. Step-by-Step Implementation Milestones

---

### **Milestone 1: Project Skeleton & Dockerized PostgreSQL**
* [ ] Initialize `package.json` with dependencies (`express`, `ws`, `zod`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `@prisma/client`).
* [ ] Initialize dev dependencies (`typescript`, `@types/*`, `tsx`, `prisma`).
* [ ] Configure `tsconfig.json` with strict mode, ES2022 target, and path aliases (`@config/*`, `@shared/*`, `@modules/*`).
* [ ] Create `docker-compose.yml` and start PostgreSQL container.
* [ ] Create `prisma/schema.prisma` with `User`, `Room`, `RoomMember`, and `Message` models.
* [ ] Run `npx prisma migrate dev --name init` and generate Prisma Client.
* [ ] Build `src/config/env.ts` with Zod validation.

---

### **Milestone 2: Shared Infrastructure & Minimal Auth Module**
* [ ] Create singleton `src/shared/prisma.ts`.
* [ ] Build custom `AppError` and centralized Express error handling middleware.
* [ ] Implement `auth.schema.ts` (Zod validation for signup & login).
* [ ] Implement `auth.service.ts` (password hashing with bcrypt, single 7-day JWT generation).
* [ ] Implement `auth.controller.ts` & `auth.routes.ts`:
  * `POST /api/auth/signup`
  * `POST /api/auth/login`
  * `GET  /api/auth/me` (protected with `auth.middleware.ts`).
* [ ] Test Auth routes using HTTP client.

---

### **Milestone 3: HTTP + WebSocket Unified Server & Secure Handshake**
* [ ] Create `src/app.ts` (Express middlewares, CORS, JSON parsing, routes).
* [ ] Create `src/server.ts` with Node's native `http.createServer(app)`.
* [ ] Instantiate `WebSocketServer({ noServer: true })` in `src/modules/websocket/wsServer.ts`.
* [ ] Handle `server.on('upgrade', ...)`:
  * Validate `Origin` header.
  * Extract token from query params (`/ws?token=...`).
  * Verify JWT and resolve `userId`.
  * Complete `handleUpgrade()` and attach `userId` to the custom socket context.
  * Reject unauthenticated requests with `401 Unauthorized`.

---

### **Milestone 4: In-Memory Connection & Room Manager**
* [ ] Build `src/modules/websocket/ConnectionManager.ts`:
  * `userSockets: Map<string, Set<AuthenticatedSocket>>` (Multi-tab support).
  * `roomMembers: Map<string, Set<string>>` (RoomId -> UserIds).
  * `addSocket()`, `removeSocket()`.
  * `joinRoom()`, `leaveRoom()`.
  * `broadcastToRoom()`, `sendToUser()`.
* [ ] Attach connection lifecycle listeners (`'close'`, `'error'`) to auto-cleanup connections.

---

### **Milestone 5: WS Event Dispatcher & Zod Validation Engine**
* [ ] Define event constants in `ws.events.ts` and Zod schemas in `ws.schemas.ts`.
* [ ] Implement `src/modules/websocket/dispatcher.ts`:
  * Safely parse raw incoming frames with `JSON.parse` (prevent server crashes).
  * Validate event name and data payload against corresponding Zod schema.
  * Route valid frames to dedicated handler functions.
  * Send structured `SYSTEM:ERROR` back to client on invalid payload.

---

### **Milestone 6: Real-Time Chat Handlers & Persistence**
* [ ] Build `room.handler.ts` (handle `ROOM:JOIN` & `ROOM:LEAVE`, verify room membership).
* [ ] Build `message.handler.ts`:
  * Verify sender belongs to `roomId`.
  * Persist message to PostgreSQL via Prisma.
  * Broadcast `MESSAGE:NEW` to room members.
  * Send `MESSAGE:ACK` back to sender.
* [ ] Build `typing.handler.ts` (ephemeral broadcast to room members without DB write).

---

### **Milestone 7: Chat REST APIs (Rooms & Cursor Pagination)**
* [ ] Implement `chat.schema.ts` (Zod schemas for room creation & history pagination).
* [ ] Implement `chat.service.ts`:
  * Create direct (1-on-1) or group rooms.
  * Fetch user's active rooms with latest message preview.
  * Fetch message history with cursor-based pagination (`take: 50, cursor: { id: ... }`).
* [ ] Implement `chat.controller.ts` & `chat.routes.ts`:
  * `POST /api/rooms`
  * `GET  /api/rooms`
  * `GET  /api/rooms/:roomId/messages`

---

### **Milestone 8: Heartbeat, Rate Limiting & Graceful Shutdown**
* [ ] Implement `src/modules/websocket/Heartbeat.ts` (30s ping/pong zombie socket termination).
* [ ] Add per-connection message rate limiter (max 10 msgs/sec).
* [ ] Configure `maxPayload: 64 * 1024` on `WebSocketServer`.
* [ ] Implement `SIGINT` / `SIGTERM` graceful shutdown logic in `server.ts`.

---

## 9. Interview Mastery & Senior Talking Points

When presenting this project in backend engineering interviews, highlight these architectural decisions:

### Q1: Why did you use `ws` instead of `socket.io`?
> **Answer:** *"Socket.io includes custom framing, auto-reconnection, and fallback to HTTP long-polling, which hides how WebSockets actually function. I chose `ws` to implement the raw RFC 6455 standard, giving me full control over TCP upgrades, ping/pong frames, custom JSON envelope dispatching, and handshake authentication."*

### Q2: How do you handle zombie connections (dropped connections)?
> **Answer:** *"When a client loses network without sending a TCP FIN/RST packet, the OS socket stays open. I implemented a Heartbeat manager that sends `ping` control frames every 30 seconds and tracks `isAlive` flags. If a client fails to reply with `pong` before the next cycle, the server terminates the socket to free memory and file descriptors."*

### Q3: How do you prevent memory leaks when managing in-memory rooms?
> **Answer:** *"In `ConnectionManager`, sockets are stored in Maps of Sets. Each socket has a `'close'` listener that removes itself from the user's socket set and purges empty sets and room subscriber maps immediately upon disconnection."*

### Q4: How would you scale this backend horizontally across multiple servers?
> **Answer:** *"Currently, this backend operates as a single-instance modular monolith using in-memory connection management. To scale across multiple instances behind a load balancer:*
> 1. *We enable sticky sessions at the load balancer (e.g., NGINX or AWS ALB) for the initial handshake.*
> 2. *We replace the in-memory room broadcast with a **Redis Pub/Sub** bus: when Server A receives a message, it publishes it to Redis channel `room:<roomId>`, and all subscribing backend instances deliver the message to their locally connected clients."*

### Q5: Why cursor-based pagination instead of offset-based for chat history?
> **Answer:** *"In a high-velocity chat app, offset pagination (`OFFSET 50 LIMIT 50`) suffers from data shifting (duplicate or missed messages when new messages arrive while scrolling) and performance degradation on large tables ($O(N)$ scan). Cursor-based pagination (`WHERE createdAt < :cursor ORDER BY createdAt DESC LIMIT 50`) uses our composite index `(roomId, createdAt)` for predictable $O(\log N)$ performance and consistent pagination."*

---

## Summary

With this prototype blueprint saved, ChatForge is ready to be built step-by-step into an exemplary backend project for technical interviews!
