# HackForge — System Architecture & Microservices Design

## 1. Architectural Philosophy: Why Microservices for HackForge?

In a traditional **MERN Monolith**, the frontend speaks to a single Node/Express server, which reads from and writes to a single shared MongoDB database. 

While a monolith is fast to prototype initially, it encounters severe bottlenecks when scaling a multi-domain hackathon platform:
- **Tight Coupling:** If an intensive AI prompt pipeline or a high-traffic WebSocket chat spike causes high CPU/RAM usage, the entire application server crashes, taking down Authentication, Hackathon Discovery, and Project Submissions with it.
- **Independent Scaling Demands:** Real-time chat and AI orchestration require vastly different scaling profiles and resource allocations compared to read-heavy Hackathon Discovery.
- **Team Velocity:** Autonomous microservices allow independent developers to work on GitHub integration, team workspaces, or matching algorithms without merge conflicts or shared model locks.

**HackForge adopts an event-driven, production-oriented Microservices Architecture**:
- Each domain is encapsulated in an autonomous, single-purpose service.
- Services adhere strictly to the **Database-per-Service** pattern.
- Synchronous communication uses REST/HTTP routed through an **API Gateway**.
- Asynchronous communication uses **Apache Kafka** for loose coupling and resilience.
- Real-time communication uses **Socket.IO** backed by a **Redis** multi-node adapter.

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
|                                 API GATEWAY (Port 5000)                                           |
|                 - Unified Entry Point   - Reverse Proxy Routing   - Rate Limiting                 |
|                 - Client Authentication - Global Error Handling   - CORS Management               |
+---+---------------+---------------+---------------+---------------+---------------+---------------+---+
    |               |               |               |               |               |               |
    | HTTP          | HTTP          | HTTP          | HTTP          | HTTP          | Socket/HTTP   | HTTP
    v               v               v               v               v               v               v
+-------+       +-------+       +-------+       +-------+       +-------+       +-------+       +-------+
| auth- |       | hack- |       | team- |       | match-|       | ai-   |       | chat- |       | integ-|
| user- |       | athon-|       | work- |       | ing-  |       | orch- |       | serv- |       | ration|
| serv- |       | serv- |       | space-|       | serv- |       | serv- |       | ice   |       | serv- |
| ice   |       | ice   |       | ice   |       | ice   |       | ice   |       |       |       | ice   |
| (5001)|       | (5002)|       | (5003)|       | (5004)|       | (5007)|       | (5006)|       | (5008)|
+---+---+       +---+---+       +---+---+       +---+---+       +---+---+       +---+---+       +---+---+
    |               |               |               |               |               |               |
    | Mongoose      | Mongoose      | Mongoose      | Mongoose      | Mongoose      | Mongoose      | Mongoose
    v               v               v               v               v               v               v
[(DB: auth)]    [(DB: hack)]    [(DB: team)]    [(DB: match)]   [(DB: ai)]      [(DB: chat)]    [(DB: integ)]
    |               |               |               |               |               |               |
    +---------------+---------------+-------+-------+---------------+---------------+---------------+
                                            |
                               Event Publishing / Consuming
                                            v
                     +-----------------------------------------------------+
                     |             APACHE KAFKA MESSAGE BROKER             |
                     |  Topics: user-events, team-events, git-events, ...  |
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
                     |  - Discovery Caching  - Socket.IO Multi-Node        |
                     |  - Rate Limiting Counters                           |
                     +-----------------------------------------------------+
```

---

## 3. The Eight Business Microservices

HackForge structures its domain logic into **eight autonomous microservices**:

| Service | Port | Database | Primary Responsibilities |
|---|---|---|---|
| **`auth-user-service`** | `5001` | `hackforge_auth_user` | User registration, authentication, JWT issuance & refresh, developer profiles, declared skills, availability status, `USER` and `ADMIN` role management. |
| **`hackathon-service`** | `5002` | `hackforge_hackathon` | Hackathon directory, event dates, problem statements, eligibility rules, prizes, categories, and user bookmarking. |
| **`team-workspace-service`** | `5003` | `hackforge_team_workspace` | Team formation, vacancies, join requests, invitations, member management, project workspaces, Kanban task boards, milestones, deadlines, shared resources, and submission checklists. *(Consolidates team and workspace management)*. |
| **`matching-service`** | `5004` | `hackforge_matching` | Algorithmic skill matching, two-way team/developer recommendations, mentor matching, weighted compatibility scoring, and explainable match justifications. |
| **`notification-service`** | `5005` | `hackforge_notification` | Multi-channel user notifications (in-app alerts, email dispatches), notification inbox, delivery tracking, and Kafka event consumption. |
| **`chat-service`** | `5006` | `hackforge_chat` | Real-time team messaging via Socket.IO, channel routing, conversation persistence, and message pagination. |
| **`ai-orchestration-service`** | `5007` | `hackforge_ai` | AI problem statement breakdown, solution ideation, tech stack and architecture recommendations, automated Kanban task generation, README synthesis, and pitch deck creation. |
| **`integration-service`** | `5008` | `hackforge_integration` | GitHub OAuth authentication, GitHub API syncing, repository connections, webhook ingestion, language analysis, commit/PR activity aggregation, and GitHub-backed skill evidence generation. |

### Architectural Boundary Decisions: What Did We NOT Separate?
To maintain high cohesion and prevent microservice bloat:
1. **Mentor Matching is part of `matching-service`:** Mentor discovery uses the same underlying vector/compatibility scoring engine as teammate matching; creating a 9th microservice for mentors would introduce unnecessary duplication.
2. **Submission Management is part of `team-workspace-service`:** Submissions, deliverables, and checklists are directly tied to the team's project workspace entity and team leader permissions.
3. **AI Features are centralized in `ai-orchestration-service`:** All LLM prompts, token tracking, retry mechanisms, and template synthesizers belong to one service rather than scattering AI clients across every microservice.
4. **API Gateway is Application Infrastructure:** The Gateway is NOT a business microservice; it is a stateless reverse-proxy router, token validator, and security firewall.

---

## 4. The Database-per-Service Principle

A cornerstone of production microservices architecture is **Loose Coupling and High Cohesion**.

### The Anti-Pattern: Shared Database
In naive architectures, multiple services connect to a single database. This creates an invisible monolith:
- A change to the `User` schema in Auth immediately breaks the Team service.
- Unindexed queries from one service lock tables or starve CPU resources for all other services.
- Data encapsulation boundaries are destroyed.

### The HackForge Rule: Strict Database Ownership
In HackForge, **each microservice connects exclusively to its dedicated MongoDB database**:
- `auth-user-service` connects **only** to `hackforge_auth_user`.
- `team-workspace-service` connects **only** to `hackforge_team_workspace`.
- `ai-orchestration-service` connects **only** to `hackforge_ai`.
- **Zero cross-database queries:** A service is physically incapable of querying another service's MongoDB database.

### How Are Cross-Domain Relationships Handled?
Since database-level `$lookup` across databases is prohibited:
1. **Reference by Canonical ID:** Services store canonical entity IDs as strings or ObjectIds. For instance, a `Task` document in `hackforge_team_workspace` stores `assigneeId: "664fa18..."` and `teamId: "664fa29..."`.
2. **Eventual Consistency via Kafka:** When a user updates their profile, `auth-user-service` publishes a `USER_PROFILE_UPDATED` event to Kafka. Downstream services update their cached projections asynchronously.
3. **Gateway Aggregation:** When the frontend client needs a composite view (e.g., rendering a team page with member names, avatars, and GitHub activity), the API Gateway or client orchestrates concurrent REST requests.

---

## 5. GitHub-Based Skill Evidence Engine

A core innovation in HackForge is replacing unverified, self-reported claims with **GitHub-backed skill evidence**.

### How It Works
```
[User Connects GitHub via OAuth]
                 │
                 ▼
     [integration-service]
                 │
                 ├── 1. Fetches public/authorized repos via GitHub API
                 ├── 2. Analyzes language byte distribution (e.g. TypeScript: 72%, Go: 28%)
                 ├── 3. Aggregates commit recency, merged PRs & code reviews
                 └── 4. Evaluates activity consistency (commits within past 3-6 months)
                 │
                 ▼
      Emits: GITHUB_EVIDENCE_UPDATED (Kafka)
                 │
                 ▼
       [matching-service]
                 │
  Synthesizes Evidence into Compatibility Engine
```

### Configurable Initial Compatibility Weights
When calculating match percentages between a candidate and an open team vacancy, `matching-service` computes a multi-factor score:

| Dimension | Initial Weight | Description |
|---|---|---|
| **Technical Skill Compatibility** | **35%** | Overlap between team's required skills and candidate's declared competencies. |
| **GitHub Evidence** | **20%** | Corroborating repository language usage, recent merged code, and commit recency. |
| **Role Compatibility** | **20%** | Alignment with required vacancy role (e.g., Frontend, Backend, AI/ML, DevOps). |
| **Experience Level** | **10%** | Years of experience and self-assessed proficiency alignment. |
| **Availability Status** | **10%** | Active `AVAILABLE` recruitment status vs. `BUSY`. |
| **Domain Interest** | **5%** | Shared interest in the hackathon's specific theme (e.g., FinTech, Web3, Healthcare). |

> *Note: These are initial configurable baseline weights, not final rigid constants.*

### Critical Engineering Boundaries & Privacy
- **Supporting Evidence, Not Certification:** GitHub activity is supporting evidence, not a test or proof of genius. Someone may be a brilliant developer whose primary work is in private enterprise repositories or who recently learned a new stack.
- **Never Equate Raw Commit Counts with Skill:** Commit quantity is easily manipulated and says nothing about code quality, architectural depth, or team collaboration.
- **Privacy & Consent:** GitHub connection is strictly **optional**. Users can disconnect at any time.
- **Minimal OAuth Scopes:** HackForge requests only `read:user` and public repository read permissions (`repo` only if the user explicitly authorizes private hackathon repo tracking).
- **Token Security:** OAuth access tokens are encrypted at rest inside `hackforge_integration` using AES-256 and are never exposed to the frontend.
- **Rate Limit Defense:** The integration service caches GitHub metadata with Redis TTLs to respect GitHub's 5,000 requests/hour authenticated rate limit.

---

## 6. Inter-Service Communication Patterns

### A. Synchronous Communication (REST / HTTP via API Gateway)
- All client-to-backend traffic hits `http://localhost:5000/api/...`.
- The Gateway acts as a reverse proxy:
  - `/api/auth` & `/api/users` &rarr; `http://localhost:5001`
  - `/api/hackathons` &rarr; `http://localhost:5002`
  - `/api/teams` & `/api/workspaces` &rarr; `http://localhost:5003`
  - `/api/matching` &rarr; `http://localhost:5004`
  - `/api/notifications` &rarr; `http://localhost:5005`
  - `/api/chat` &rarr; `http://localhost:5006`
  - `/api/ai` &rarr; `http://localhost:5007`
  - `/api/integrations` &rarr; `http://localhost:5008`

### B. Asynchronous Communication (Apache Kafka)
For non-blocking operations, services publish domain events to Kafka topics:
- **`user-events`:** `USER_REGISTERED`, `USER_SKILLS_UPDATED`.
- **`team-events`:** `TEAM_CREATED`, `VACANCY_POSTED`, `JOIN_REQUEST_SUBMITTED`, `MEMBER_JOINED`.
- **`workspace-events`:** `TASK_CREATED`, `TASK_MOVED`, `MILESTONE_COMPLETED`, `SUBMISSION_READY`.
- **`github-events`:** `GITHUB_CONNECTED`, `REPO_LINKED`, `EVIDENCE_UPDATED`.
- **`ai-events`:** `PROBLEM_ANALYSIS_COMPLETED`, `DECK_GENERATED`.

### C. Real-Time Communication (Socket.IO + Redis)
- Live team chat, Kanban task card dragging, and instant notification popups flow over WebSockets.
- Redis acts as the multi-node Socket.IO adapter so connected clients stay synchronized across multiple chat server instances.
