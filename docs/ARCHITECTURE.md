# HackForge — System Architecture

## 1. Architectural Philosophy: Why Microservices for HackForge?

In a traditional **MERN Monolith**, the frontend speaks to a single Node/Express server, which reads from and writes to a single shared MongoDB database. 

While a monolith is fast to start with, it presents severe architectural hurdles as the platform grows:
- **Tight Coupling:** If the Chat feature experiences a high-traffic spike or memory leak, the entire server crashes, taking down Login and Hackathon discovery with it.
- **Scaling Inefficiencies:** You cannot scale only the real-time chat or matching calculation without replicating the entire backend.
- **Team Velocity:** Multiple developers working on different domains (e.g. Teams vs. Notifications) frequently encounter merge conflicts in shared models and controllers.

**HackForge adopts a production-oriented Microservices Architecture**:
- Each business domain is encapsulated in an independent, single-purpose service.
- Services can be developed, tested, deployed, and scaled independently.
- Communication happens over clear contracts: HTTP/REST for synchronous queries and Apache Kafka for asynchronous events.

---

## 2. High-Level System Architecture Diagram

```
                                  +-----------------------------+
                                  |   React + Vite Frontend     |
                                  |   (Browser Client / User)   |
                                  +--------------+--------------+
                                                 |
                                         HTTP / WebSocket
                                                 |
                                                 v
+---------------------------------------------------------------------------------------------------+
|                                      API GATEWAY (Port 5000)                                      |
|                 - Unified Entry Point   - Routing & Reverse Proxy   - Rate Limiting               |
+---+----------------+-----------------+-----------------+-----------------+----------------+-------+
    |                |                 |                 |                 |                |
    | HTTP           | HTTP            | HTTP            | HTTP            | Socket/HTTP    | HTTP
    v                v                 v                 v                 v                v
+----------+   +-----------+     +-----------+     +------------+    +-----------+    +-----------+
| auth-    |   | hackathon-|     | team-     |     | matching-  |    | chat-     |    | roadmap-  |
| user-    |   | service   |     | service   |     | service    |    | service   |    | service   |
| service  |   |           |     |           |     |            |    |           |    |           |
| (5001)   |   | (5002)    |     | (5003)    |     | (5004)     |    | (5006)    |    | (5007)    |
+----+-----+   +-----+-----+     +-----+-----+     +-----+------+    +-----+-----+    +-----+-----+
     |               |                 |                 |                 |                |
     | Mongoose      | Mongoose        | Mongoose        | Mongoose        | Mongoose       | Mongoose
     v               v                 v                 v                 v                v
[(DB: auth)]   [(DB: hack)]      [(DB: team)]      [(DB: match)]     [(DB: chat)]     [(DB: road)]
     |               |                 |                 |                 |                |
     +---------------+-----------------+-----------------+-----------------+----------------+
                                                 |
                                    Event Publishing / Listening
                                                 v
                      +-----------------------------------------------------+
                      |             APACHE KAFKA MESSAGE BROKER             |
                      |  Topics: user-events, team-events, match-events     |
                      +--------------------------+--------------------------+
                                                 |
                                                 v (Consumes Events)
                                      +---------------------+
                                      | notification-       |
                                      | service (5005)      |
                                      +----------+----------+
                                                 |
                                                 v
                                           [(DB: notif)]
                                                 
                                                 
                      +-----------------------------------------------------+
                      |                     REDIS CACHE                     |
                      |  - Session / Token Cache  - Socket.IO Multi-node    |
                      +-----------------------------------------------------+
```

---

## 3. Microservice Inventory & Responsibilities

| Service | Port | Database | Primary Responsibility |
|---|---|---|---|
| **api-gateway** | `5000` | *None (Stateless)* | Reverse proxy routing, client traffic entry point, rate limiting, request validation. |
| **auth-user-service** | `5001` | `hackforge_auth_user` | User registration, authentication, JWT issuing/verification, user profiles, tech skills management. |
| **hackathon-service** | `5002` | `hackforge_hackathon` | Hackathon event listings, organizers, dates, tags, rules, and bookmarking. |
| **team-service** | `5003` | `hackforge_team` | Team creation, roster management, vacancies definition, join requests, invites. |
| **matching-service** | `5004` | `hackforge_matching` | Algorithmic matching between user skills and team vacancy requirements, recommendations. |
| **notification-service** | `5005` | `hackforge_notification` | Consumes async Kafka events to generate user notifications, delivery tracking. |
| **chat-service** | `5006` | `hackforge_chat` | Real-time team chat rooms, Socket.IO channels, conversation message persistence. |
| **roadmap-service** | `5007` | `hackforge_roadmap` | Hackathon technology roadmaps, guides, milestones, and step-by-step progress tracking. |

---

## 4. The Database-Per-Service Principle

A core tenet of production microservices architecture is **Loose Coupling and High Cohesion**. 

### The Anti-Pattern: Shared Database
In a naive microservices implementation, developers often run multiple services that connect to the same database. This creates a hidden monolith:
- Changing the schema of the `User` table/collection in `auth-service` can silently break `team-service`.
- Database performance bottlenecks in one service degrade all other services.
- Data access boundaries become blurred.

### The HackForge Architecture: Database-Per-Service
In HackForge, **each microservice owns its private MongoDB database**:
- `auth-user-service` connects **only** to `hackforge_auth_user`.
- `team-service` connects **only** to `hackforge_team`.
- `chat-service` connects **only** to `hackforge_chat`.
- No service can directly query or write to another service's database.

### How are Relationships Handled Without Foreign Keys / Cross-DB Joins?
Since MongoDB collections are physically in different databases:
1. **Reference by ID:** Instead of database-level `populate()`, services store canonical IDs. For example, the `Team` document in `hackforge_team` stores `leaderId: "65f1..."` and `memberIds: ["65f1...", "65f2..."]`.
2. **Eventual Consistency via Kafka:** When a user changes their display name or profile picture, `auth-user-service` publishes a `UserUpdated` event to Kafka. Interested services update their local cached projections if needed.
3. **Gateway / Client Aggregation:** When the frontend needs a complete view of a team and its members' profiles, it either makes concurrent calls through the gateway or uses a lightweight composer endpoint.

---

## 5. Communication Patterns

### A. Synchronous Communication (REST / HTTP)
- **Client to Gateway:** The React frontend makes all REST calls to `http://localhost:5000/api/...`.
- **Gateway to Services:** The API Gateway proxies incoming requests to internal service addresses based on path prefixes:
  - `/api/auth` & `/api/users` &rarr; `http://localhost:5001`
  - `/api/hackathons` &rarr; `http://localhost:5002`
  - `/api/teams` &rarr; `http://localhost:5003`
  - `/api/matching` &rarr; `http://localhost:5004`
  - `/api/notifications` &rarr; `http://localhost:5005`
  - `/api/chat` &rarr; `http://localhost:5006`
  - `/api/roadmaps` &rarr; `http://localhost:5007`

### B. Asynchronous Communication (Apache Kafka)
For events where the caller does not need to wait for downstream work to finish, we use **event-driven choreography**:
- **Topic `team-events`:** When a user requests to join a team, `team-service` writes the request to its database and publishes `TeamJoinRequested`.
- **Consumers:**
  - `notification-service` consumes `TeamJoinRequested` and inserts a notification for the team leader.
  - `matching-service` updates availability metrics.
- **Advantage:** If `notification-service` is temporarily restarting, the team request still succeeds! The notification will be processed automatically the moment `notification-service` reconnects to Kafka.

### C. Real-Time Communication (Socket.IO + Redis)
- Real-time chat messages and instant notification popups flow over WebSockets.
- Redis serves as the message backplane (Redis Adapter for Socket.IO), ensuring horizontal scalability across multiple chat instances.

---

## 6. Infrastructure, Observability & Security

1. **Docker & Docker Compose:**
   - Every service contains its own container configuration.
   - `docker-compose.yml` orchestrates all 7 microservices, the API gateway, MongoDB instances, Kafka, and Redis in an isolated bridge network.
2. **Observability (Prometheus & Grafana):**
   - Each Express service exposes a standardized `/metrics` endpoint using `prom-client`.
   - Prometheus scrapes metrics (request latency, HTTP status codes, memory usage).
   - Grafana dashboards visualize service health and traffic in real time.
3. **Security:**
   - Stateless JWT tokens for authentication.
   - Centralized token verification at the API Gateway before routing requests to internal microservices.
