# HackForge — Phase 2: Microservice Skeletons & Express API Gateway

Welcome to the definitive architecture, implementation, and engineering handbook for **Phase 2** of HackForge. This guide explains how our eight business microservices and central API Gateway were designed, built, wired, and tested.

---

## 1. Core Architectural Concepts Explained

### 1. What is a Microservice?
A **microservice** is an autonomous, self-contained application designed to perform a single business responsibility (Single Responsibility Principle). It maintains its own runtime process, its own dependencies, its own configuration, and its own database. It communicates with other services strictly over standard network protocols (HTTP/REST or Kafka message streams).

> **HackForge Example:** `hackathon-service` has one job: manage hackathon listings, deadlines, eligibility rules, and bookmarking. It has zero knowledge of user passwords, chat rooms, or GitHub commits.

---

### 2. Monolith vs. Microservices

| Dimension | Monolithic Architecture | HackForge Microservices Architecture |
|---|---|---|
| **Process Model** | Single Node.js process running all controllers (`auth`, `teams`, `chat`, `ai`). | 8 independent Node.js Express processes + 1 API Gateway process. |
| **Fault Isolation** | A memory leak or uncaught exception in AI presentation generation crashes the entire server; all users are logged out. | If `ai-orchestration-service` crashes, `auth-user-service`, `hackathon-service`, and `chat-service` continue running with zero downtime. |
| **Database** | Single shared database with collections side-by-side. | Strict **Database-per-Service** (8 separate databases: `hackforge_auth_user`, `hackforge_hackathon`, etc.). |
| **Deployment** | Changing a single route requires rebuilding and redeploying the entire platform. | `team-workspace-service` can be deployed independently without touching any other service. |
| **Scaling** | Must duplicate the entire server cluster to handle traffic spikes. | Can run 10 instances of `chat-service` during a hackathon sprint while keeping `hackathon-service` at 1 instance. |

---

### 3. What is a Monorepo?
A **monorepo** (monolithic repository) is a version control strategy where multiple distinct projects and services live in a single Git repository. 
- **In Multi-Repo:** You would have 9 separate Git repositories (`hackforge-gateway`, `hackforge-auth`, etc.) requiring 9 PRs to coordinate a feature.
- **In Monorepo:** All 8 services, the API Gateway, shared infrastructure, and documentation live in `HACKFORGE/`. You can update documentation, inspect all services at a glance, and execute unified testing pipelines while keeping the codebases cleanly decoupled.

---

### 4. Why Do We Have Eight Services?
HackForge covers the complete hackathon lifecycle. We selected eight services to mirror distinct business boundaries:
1. `auth-user-service`: User identity, authentication, profiles, and declared skills.
2. `hackathon-service`: Hackathons, problem statements, eligibility, and bookmarks.
3. `team-workspace-service`: Team formation, vacancies, Kanban task boards, milestones, and pre-submission checklists.
4. `matching-service`: Multi-factor compatibility scoring for teammates and mentors.
5. `notification-service`: Real-time and persistent multi-channel alerts.
6. `chat-service`: WebSocket team rooms and message history.
7. `ai-orchestration-service`: Problem statement breakdown, task generation, and pitch deck synthesis.
8. `integration-service`: GitHub OAuth, webhook ingestion, and skill evidence analysis.

---

### 5. What is a Bounded Context?
Borrowed from Domain-Driven Design (DDD), a **Bounded Context** is a conceptual boundary within which a particular domain model applies consistently.
- In `auth-user-service`, a "User" is an authenticated human with an email and password hash.
- In `team-workspace-service`, that same human is represented simply as a string `memberId` or `assigneeId` on a Kanban task.
- By respecting bounded contexts, services don't share models or database schemas.

---

### 6. What is an API Gateway?
An **API Gateway** is a specialized server that acts as the single point of entry for all incoming client requests (from web browsers or mobile apps). 
- Instead of the React frontend needing to know 8 different ports (`5001` through `5008`), it makes every request to `http://localhost:5000/api/...`.
- The Gateway intercepts the request, validates security tokens, applies rate limiting, and forwards the request to the correct internal microservice.

---

### 7. What is a Reverse Proxy?
A **Forward Proxy** sits in front of clients (e.g. a corporate VPN hiding employee IP addresses from the internet).
A **Reverse Proxy** sits in front of servers (e.g. HackForge API Gateway hiding internal microservice topology from the client). 

Clients believe they are communicating directly with `localhost:5000`. The reverse proxy quietly dispatches requests to downstream internal services and relays the responses back to the client.

---

### 8. How Does `http-proxy-middleware` Work?
`http-proxy-middleware` is a battle-tested Node.js reverse proxy library built on `http-proxy`.
When an HTTP request arrives at Express matching a route pattern (e.g. `/api/teams/*`):
1. The middleware pauses Express execution.
2. It parses the incoming HTTP method, headers, and stream.
3. It applies our `pathRewrite` rule (`^/api/teams` &rarr; `""`).
4. It opens a high-speed HTTP connection to the downstream target (`http://localhost:5003`).
5. It streams the downstream response back to the client.

```
Client Request:      GET http://localhost:5000/api/teams/health
                           │
                           ▼ (API Gateway Rewrites Path)
Downstream Request:  GET http://localhost:5003/health
```

---

### 9. How Does Express Middleware Work?
Express middleware functions are functions that have access to the request object (`req`), response object (`res`), and the `next` function in the application's request-response cycle:
```
Incoming Request ──► [Logger Middleware] ──► [Route Handler] ──► [Error Handler] ──► Response
```
- A middleware can execute code, modify `req` or `res`, end the request-response cycle, or call `next()` to pass control to the next middleware.
- If a middleware passes an argument to `next(err)`, Express skips all remaining normal middleware and jumps straight to the registered **error handling middleware**.

---

### 10. How Does Request Routing Work?
In our API Gateway, routing is defined hierarchically:
- Specific native routes (`GET /health`, `GET /api/health`) are evaluated first.
- Proxy routes (`/api/auth`, `/api/hackathons`, `/api/teams`, etc.) are mounted next.
- The 404 handler (`notFound`) catches any unmapped URLs.
- The 500 handler (`errorHandler`) catches any runtime exceptions.

---

### 11. What Happens When a Downstream Service is Unavailable?
If a client requests `GET /api/notifications/health` while `notification-service` is stopped:
1. The Gateway attempts a TCP connection to `http://localhost:5005`.
2. The operating system returns `ECONNREFUSED` (Connection Refused).
3. The `error` handler in `createProxyMiddleware` intercepts the error.
4. Instead of crashing the Gateway or hanging the client connection, the Gateway returns a clean **HTTP 503 (Service Unavailable)** response:
   ```json
   {
     "success": false,
     "message": "Service unavailable: notification-service could not be reached"
   }
   ```
5. If the service takes longer than 5000ms to respond, it triggers `ETIMEDOUT` and returns **HTTP 504 (Gateway Timeout)**.

---

### 12. What is a Health Endpoint?
A **health endpoint** (`GET /health`) is a lightweight, standardized API route used by load balancers, orchestrators (like Kubernetes or Docker Compose), and developers to verify that a service process is alive and responsive.
- Every HackForge service returns an unambiguous HTTP 200 JSON payload:
  ```json
  {
    "success": true,
    "service": "hackathon-service",
    "status": "healthy",
    "timestamp": "2026-11-26T01:25:00.000Z"
  }
  ```

---

### 13. What is Graceful Shutdown?
When an operating system or container orchestrator terminates a process, it sends a POSIX signal:
- `SIGINT`: Sent when you press `Ctrl+C` in the terminal.
- `SIGTERM`: Sent by Docker or Kubernetes when stopping a container.

In our `server.js`:
```javascript
const handleShutdown = (signal) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('Server closed.');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000); // Failsafe
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
```
**Why this matters:** `server.close()` stops accepting new connections and finishes processing in-flight client requests before exiting, preventing corrupted database writes or abruptly dropped client requests.

---

### 14. How Do Environment Variables Work?
Environment variables allow software configuration to vary across environments (Local Dev, Staging, Production) without changing source code (The 12-Factor App methodology).
- We use `dotenv` to load key-value pairs from `.env`.
- In `config/env.js`, we parse and validate values with fallback defaults:
  ```javascript
  port: parseInt(process.env.AUTH_USER_PORT || process.env.PORT || '5001', 10)
  ```

---

### 15. Why Does `localhost` Behave Differently Inside Docker?
This is one of the most common beginner traps in DevOps:
- **On the Host Machine:** `localhost` refers to your computer. Port 5001 is `auth-user-service`, 5002 is `hackathon-service`, etc.
- **Inside a Docker Container:** Each container is an isolated virtual network namespace. Inside a container, `localhost` refers **only to that single container itself**!
- To communicate between containers on the same Docker network (`hackforge-network`), containers must use **Docker service DNS names** (e.g. `http://auth-user-service:5001` or `mongodb:27017`), NOT `localhost`.

---

### 16. Synchronous REST vs. Asynchronous Kafka Communication

| Feature | Synchronous REST (HTTP) | Asynchronous Event Streaming (Kafka) |
|---|---|---|
| **Paradigm** | Request / Response (Caller waits). | Fire-and-Forget / Publish-Subscribe (Caller does not wait). |
| **Coupling** | Temporal coupling: both client and server must be online simultaneously. | Fully decoupled: messages are buffered in Kafka topic logs. |
| **HackForge Use Case** | User queries hackathons (`GET /api/hackathons`); client logs in (`POST /api/auth/login`). | A user requests to join a team &rarr; `team-events` topic &rarr; notification sent & matching cache updated asynchronously. |
| **Resilience** | If the receiver is down, the request fails immediately. | If `notification-service` is down, messages wait safely in Kafka until it boots. |

---

## 2. Standardized Microservice Architecture

Every service inside [`services/`](file:///Users/AdityaRaj1/Desktop/HACKFORGE/services/) follows an identical, predictable directory layout:

```
services/<service-name>/
├── package.json               # Autonomous package with ES Modules enabled
├── src/
│   ├── config/
│   │   └── env.js             # Environment loading, port parsing & fallbacks
│   ├── middleware/
│   │   ├── errorHandler.js    # Centralized catch-all error handling (no stack leaks)
│   │   └── notFound.js        # Standardized 404 handler for unknown routes
│   ├── routes/
│   │   └── health.routes.js   # GET /health endpoint returning consistent JSON
│   ├── utils/
│   │   └── logger.js          # Lightweight structured console logger
│   ├── app.js                 # Express app assembly & middleware pipeline (export app)
│   └── server.js              # Server listener, port binding & graceful shutdown
```

### Port Allocation Reference
- **API Gateway:** `5000`
- **Auth & User Service:** `5001`
- **Hackathon Service:** `5002`
- **Team & Workspace Service:** `5003`
- **Matching Service:** `5004`
- **Notification Service:** `5005`
- **Chat Service:** `5006`
- **AI Orchestration Service:** `5007`
- **Integration Service:** `5008`

---

## 3. API Gateway Routing Table & Path Rewriting

The API Gateway ([`api-gateway/`](file:///Users/AdityaRaj1/Desktop/HACKFORGE/api-gateway/)) acts as the single reverse proxy for all client traffic:

| Incoming Gateway Route | Target Downstream Service | Path Rewrite Rule | Downstream Received Path |
|---|---|---|---|
| `GET /health` | *Gateway Native Handler* | None | Handled directly by Gateway |
| `GET /api/auth/health` | `http://localhost:5001` | `^/api/auth` &rarr; `""` | `GET /health` |
| `GET /api/users/profile` | `http://localhost:5001` | `^/api/users` &rarr; `""` | `GET /profile` |
| `GET /api/hackathons/health` | `http://localhost:5002` | `^/api/hackathons` &rarr; `""` | `GET /health` |
| `GET /api/teams/health` | `http://localhost:5003` | `^/api/teams` &rarr; `""` | `GET /health` |
| `GET /api/workspaces/health` | `http://localhost:5003` | `^/api/workspaces` &rarr; `""` | `GET /health` |
| `GET /api/matching/health` | `http://localhost:5004` | `^/api/matching` &rarr; `""` | `GET /health` |
| `GET /api/notifications/health`| `http://localhost:5005` | `^/api/notifications` &rarr; `""`| `GET /health` |
| `GET /api/chat/health` | `http://localhost:5006` | `^/api/chat` &rarr; `""` | `GET /health` |
| `GET /api/ai/health` | `http://localhost:5007` | `^/api/ai` &rarr; `""` | `GET /health` |
| `GET /api/integrations/health`| `http://localhost:5008` | `^/api/integrations` &rarr; `""`| `GET /health` |

---

## 4. Operating Instructions

### Running Individual Services
From the repository root:
```bash
# Start API Gateway (Port 5000)
npm --prefix api-gateway start

# Start Auth & User Service (Port 5001)
npm --prefix services/auth-user-service start

# Start Team & Workspace Service (Port 5003)
npm --prefix services/team-workspace-service start
```

### Running the Automated Test Suites
```bash
# Run complete test suite across all 8 services and Gateway
npm test

# Run API Gateway test suite specifically
npm --prefix api-gateway test
```

---

## 5. Technical Interview Questions & Answers

### Q1: "Why did you separate the API Gateway from your business microservices?"
> *"The API Gateway acts as an application infrastructure boundary, not a business domain. Its sole responsibility is reverse proxying, path rewriting, centralized request logging, client rate limiting, and security termination. Keeping it decoupled prevents cross-contamination: the Gateway doesn't own business data, and individual business microservices remain isolated from direct client exposure."*

### Q2: "How does your API Gateway handle a situation where a downstream service crashes or is unreachable?"
> *"Our proxy middleware intercepts downstream socket errors such as `ECONNREFUSED` or `ENOTFOUND` through its error event listener. Instead of crashing the Gateway process or leaving client requests hanging indefinitely, the Gateway returns a clean, standardized HTTP 503 (Service Unavailable) JSON response with a 5000ms timeout threshold for `ETIMEDOUT` (HTTP 504 Gateway Timeout)."*

### Q3: "Why did you separate `app.js` and `server.js` in every microservice?"
> *"Separating `app.js` (Express configuration, middleware, and route mounting) from `server.js` (`app.listen` and process signal bindings) is a vital testing design pattern. When writing automated tests with Supertest, we import `app` directly into our test runners without binding to a physical network port. This eliminates port conflicts during parallel test execution and allows lightning-fast in-memory integration testing."*

### Q4: "Why shouldn't you place `app.use(express.json())` before proxy middleware in an API Gateway?"
> *"Express body-parser middleware consumes the incoming readable stream of POST or PUT request bodies into memory. If placed before `createProxyMiddleware`, the stream is already drained and closed before the proxy tries to pipe it to the downstream microservice, causing downstream requests to hang indefinitely or receive empty bodies. In our Gateway, proxy routes are mounted before body parsers."*

### Q5: "How does the Gateway's path rewriting work in practice?"
> *"Clients use public domain prefixes such as `GET /api/teams/health`. The Gateway's proxy middleware strips the `/api/teams` prefix using the regex rule `^/api/teams -> ''`. The downstream `team-workspace-service` receives `GET /health`. This allows internal microservices to maintain clean, simple route definitions relative to their own root, without needing to know their public gateway mount path."*

### Q6: "What is the difference between an API Gateway and a Load Balancer?"
> *"A Load Balancer operates primarily at Layer 4 (TCP) or Layer 7 (HTTP) to evenly distribute identical traffic across multiple instances of the same service. An API Gateway operates at Layer 7 and performs content-aware application routing across distinct heterogeneous microservices (e.g. routing `/api/auth` to service A and `/api/chat` to service B), along with token validation, rate limiting, and path rewriting."*

### Q7: "Why did you enforce the Database-per-Service pattern?"
> *"Sharing a database between microservices creates tight coupling and eliminates the benefits of microservices. If multiple services access the same database, one service's schema migration can silently break other services, and slow queries in one domain starve the entire database. In HackForge, each service connects exclusively to its own database (`hackforge_auth_user`, `hackforge_team_workspace`, etc.)."*

### Q8: "How does graceful shutdown prevent data corruption?"
> *"When a process receives `SIGTERM` or `SIGINT`, our shutdown handler calls `server.close()`. This stops the HTTP server from accepting new incoming requests while allowing current in-flight requests to complete execution and flush their database writes. A 5-second failsafe timer ensures the process eventually terminates if a connection hangs."*

### Q9: "Why does `localhost` inside a Docker container fail to reach another container?"
> *"In Docker, each container operates in its own network namespace. Inside a container, `localhost` (127.0.0.1) refers strictly to that container's own loopback interface. To connect to another container, services must communicate over a shared Docker bridge network using Docker service DNS names (e.g. `mongodb:27017` or `kafka:29092`)."*

### Q10: "What is the difference between synchronous and asynchronous communication in HackForge?"
> *"Synchronous communication (REST via API Gateway) is used when the caller immediately requires the response data (e.g., retrieving hackathon listings or logging in). Asynchronous communication (Apache Kafka) is used when an event occurs and downstream services must react without blocking the user (e.g., publishing a `USER_SKILLS_UPDATED` event so the Matching Service can update recommendation graphs in the background)."*

### Q11: "How do you ensure consistent error responses across all microservices?"
> *"Every service implements a standardized error handling middleware (`src/middleware/errorHandler.js`) and a 404 handler (`src/middleware/notFound.js`). All failure responses follow a predictable JSON schema: `{ success: false, message: '...' }`. Furthermore, in production mode, internal server errors mask internal stack traces to prevent security leakage."*

### Q12: "What is the purpose of the `x-forwarded-by` header injected by the Gateway?"
> *"When the Gateway forwards a request, it injects the header `x-forwarded-by: hackforge-api-gateway`. This allows downstream microservices to verify that incoming traffic arrived through the sanctioned Gateway rather than a direct, unauthenticated internal network call."*

### Q13: "How would you scale `chat-service` horizontally across multiple containers?"
> *"Because WebSocket connections are stateful, running 3 instances of `chat-service` means User A might be connected to Instance 1 while User B is connected to Instance 3. To allow them to chat in the same room, we configure Socket.IO with a Redis Pub/Sub adapter. When User A sends a message on Instance 1, Redis broadcasts the message to Instances 2 and 3 so User B receives it instantly."*

### Q14: "Why did you choose Node.js with ES Modules (`import`/`export`) over CommonJS (`require`)?"
> *"ES Modules are the official standard for JavaScript, offering static module analysis, tree-shaking support, seamless interoperability with modern client frameworks (Vite/React), and native top-level `await` support."*

### Q15: "Why do we avoid connecting all services to MongoDB in Phase 2?"
> *"In Phase 2, our objective was establishing the minimal independent skeleton and routing topology. Connecting services prematurely to databases, Kafka brokers, or Redis instances before their domain schemas and routes exist creates artificial dependencies and fragile startup failures. Services are wired to backing stores incrementally in their respective phases."*
