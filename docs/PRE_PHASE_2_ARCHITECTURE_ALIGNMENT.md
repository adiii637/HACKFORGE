# HackForge — Pre-Phase 2 Architectural & Vision Alignment

## 1. Executive Summary

This document establishes the strategic, architectural, and educational rationale for expanding the **HackForge** platform vision prior to commencing Phase 2.

HackForge has evolved from a simple hackathon teammate finder into an **AI-powered Hackathon Discovery, Team Formation, and Project Execution Platform**:
> *"From discovering a hackathon to submitting the final project, everything happens in one workspace."*

---

## 2. Why Did the Project Vision Expand?

In traditional hackathons, the biggest point of failure is **context fragmentation**:
- A developer discovers a hackathon on Devpost or Unstop.
- They jump onto Discord or WhatsApp to scramble for teammates.
- Once formed, they set up Trello or Notion for tasks, Google Docs for notes, and Figma for designs.
- They struggle to interpret the problem statement or figure out an achievable MVP scope in 24 hours.
- In the final 30 minutes, they panic trying to write a README, put together a slide deck, and record a video demo.

By unifying all 9 stages of the hackathon lifecycle into a single platform, HackForge eliminates this chaos. The platform does not just help you find teammates; it guides you from the moment you read a problem prompt to the moment you click "Submit Project".

---

## 3. Why Eight Microservices?

A critical challenge in microservices design is choosing the right **service granularity**:
- **Too few services (Macro-services):** You recreate a distributed monolith where independent domains remain coupled.
- **Too many services (Nano-services):** You create operational nightmares where managing 20+ microservices adds extreme network latency and orchestration complexity.

HackForge strikes the sweet spot with **eight business microservices**, each mapped directly to a distinct business bounded context:

```
+---------------------------------------------------------------------------------------------------+
|                                 THE 8 BUSINESS MICROSERVICES                                      |
+---------------------------------------------------------------------------------------------------+
| 1. auth-user-service       │ Identity, credentials, developer profiles, declared skills           |
| 2. hackathon-service       │ Hackathon catalog, problem statements, eligibility, bookmarks        |
| 3. team-workspace-service  │ Teams, memberships, Kanban task boards, milestones, checklists        |
| 4. matching-service        │ Algorithmic matching, compatibility scores, mentor recommendations   |
| 5. notification-service    │ In-app alerts, email dispatches, Kafka event consumption             |
| 6. chat-service            │ Real-time Socket.IO team messaging & conversation persistence        |
| 7. ai-orchestration-service│ LLM prompt pipelines, problem analysis, README/deck synthesis        |
| 8. integration-service     │ GitHub OAuth, webhook ingestion, commit/PR sync & skill evidence     |
+---------------------------------------------------------------------------------------------------+
```

---

## 4. Why Do Some Features Share a Service? (High Cohesion)

It is just as important to know what **not** to separate into a new microservice:

1. **Why is Mentor Matching inside `matching-service`?**  
   Both teammate matching and mentor matching use the same core mathematical algorithms (Jaccard similarity, weighted vector scoring, and availability filters). Creating a separate "mentor-matching-service" would duplicate 90% of the code and require synchronous inter-service data replication.
2. **Why are Kanban Tasks and Submissions inside `team-workspace-service`?**  
   Tasks, milestones, and pre-submission checklists are lifecycle states of a single entity: the **Team Workspace**. Splitting tasks into a "task-service" and submissions into a "submission-service" would force high-frequency distributed transactions and cross-service joins for simple board updates.
3. **Why are all AI features inside `ai-orchestration-service`?**  
   Handling LLMs involves API key protection, token quota management, rate limiting, prompt template management, and retry fallbacks. Centralizing these in one service keeps other services completely decoupled from third-party AI provider APIs.

---

## 5. Domain Ownership & Database-per-Service

In HackForge, **each microservice owns its private MongoDB database**:

```
[auth-user-service]      ──► hackforge_auth_user
[hackathon-service]      ──► hackforge_hackathon
[team-workspace-service] ──► hackforge_team_workspace
[matching-service]       ──► hackforge_matching
[notification-service]   ──► hackforge_notification
[chat-service]           ──► hackforge_chat
[ai-orchestration-service]──► hackforge_ai
[integration-service]    ──► hackforge_integration
```

### The Iron Rule of Database-per-Service
- A microservice **never** queries or writes to another service's database directly.
- Cross-domain queries are performed via **REST APIs** (synchronous queries) or **Kafka events** (asynchronous data projections).
- If the schema of `hackforge_auth_user.users` changes, `team-workspace-service` does not break because it only stores the `userId` string.

---

## 6. Role of the API Gateway

The **API Gateway** is an **application infrastructure component**, not a business microservice:
- **Port:** `5000`
- **Responsibilities:**
  1. Single point of entry for client web traffic.
  2. Reverse-proxy routing (`/api/auth/*` &rarr; `5001`, `/api/teams/*` &rarr; `5003`, etc.).
  3. Centralized CORS policy enforcement.
  4. Global rate limiting via Redis.
  5. Stateless JWT verification before forwarding requests to internal services.

```
Client (Port 5173) ──► API Gateway (Port 5000) ──► Internal Microservices (5001–5008)
```

---

## 7. How Apache Kafka Connects the Architecture

Kafka provides **event-driven choreography**, allowing services to react to domain changes without blocking the user:

```
[User updates skills in auth-user-service]
                   │
                   ▼
  Publishes event: USER_SKILLS_UPDATED (Kafka: user-events)
                   │
       ┌───────────┴───────────┐
       ▼                       ▼
[matching-service]     [notification-service]
Invalidates match      Logs audit trail
cache in Redis
```

If `matching-service` is temporarily restarting during deployment, Kafka safely retains the message. Once the service restarts, it resumes consuming messages with zero data loss.

---

## 8. How GitHub-Backed Skill Evidence Improves Matchmaking

### The Flaw with Self-Reported Skills
Anyone can list *"Node.js: Expert"* on their profile. In competitive hackathons, this leads to mismatched teams where a team expects an experienced backend engineer but gets a beginner who just started learning Express yesterday.

### The HackForge Evidence Engine
When a user optionally connects GitHub via OAuth:
1. `integration-service` inspects their public/authorized repositories.
2. It analyzes language byte distributions (e.g. 80,000 bytes of JavaScript, 45,000 bytes of Python).
3. It checks commit recency (e.g. actively pushed code within the past 6 months).
4. It checks merged pull requests and code reviews.
5. It emits `GITHUB_EVIDENCE_UPDATED` to Kafka.

### Multi-Factor Compatibility Weights
`matching-service` combines multiple signals into an explainable percentage score:
- **Technical Skill Compatibility:** 35%
- **GitHub Evidence:** 20%
- **Role Compatibility:** 20%
- **Experience Level:** 10%
- **Availability:** 10%
- **Domain Interest:** 5%

> **Crucial Distinction:** GitHub evidence is **supporting evidence**, not proof or certification. We never equate raw commit counts with skill, and connection is strictly optional.

---

## 9. Modern SaaS Frontend Vision

The React + Vite frontend (Phase 8) will be built with a modern, high-polish developer aesthetic (inspired by Linear, Vercel, and GitHub):
- **Memorable Brand Intro:** Lightweight SVG/CSS opening animation.
- **Dark-Mode First Palette:** Neutral grays, sleek card borders, and high-contrast typography.
- **Interactive Kanban:** Drag-and-drop cards with smooth animations and status lanes.
- **AI Streaming Panels:** Real-time typewriter responses for problem statement deconstruction and deck synthesis.
- **Evidence Badges:** Visual GitHub language rings and verified contributor badges.

---

## 10. Technical Interview Preparation (DevOps & Microservices)

### Q1: "Why did you choose an 8-service microservices architecture instead of a monolith?"
> *"In HackForge, the system comprises distinct operational domains with vastly different scaling, security, and concurrency characteristics. For example, the real-time chat service maintains thousands of persistent WebSocket connections using Redis pub/sub, while the AI orchestration service makes long-running, CPU-intensive HTTP calls to external LLM providers. By decoupling these into independent microservices behind an Express API Gateway, a traffic surge or latency spike in AI generation or chat will never degrade core user authentication or hackathon discovery."*

### Q2: "How do you maintain data consistency across microservices without distributed SQL transactions?"
> *"We follow the Database-per-Service pattern paired with asynchronous event-driven choreography using Apache Kafka in KRaft mode. Instead of executing distributed two-phase commits (which are brittle and slow), services maintain local consistency within their own MongoDB databases and publish domain events (e.g. `MEMBER_JOINED`). Downstream services like the Notification and Matching services consume these events and update their local projections. This guarantees eventual consistency and fault tolerance."*

### Q3: "How does your GitHub integration prevent API rate limiting while analyzing developer skills?"
> *"GitHub's REST API enforces a strict rate limit of 5,000 requests per hour for authenticated OAuth requests. Our Integration Service handles this through three architectural defenses: first, we request minimal OAuth scopes (`read:user`, `repo`). Second, we ingest asynchronous GitHub webhooks rather than repeatedly polling. Third, analyzed language distributions and commit summaries are cached in Redis with configurable time-to-live (TTL) expiration, ensuring repeat queries hit in-memory cache."*

---

## 11. What We Will Implement in Phase 2

When Phase 2 begins, we will execute:
1. Initialize ES Modules `package.json` across all 8 microservices and the API Gateway.
2. Build the **API Gateway** on port 5000 with reverse-proxy routing rules (`http-proxy-middleware`).
3. Scaffold standardized service skeletons (`src/config/`, `src/controllers/`, `src/routes/`).
4. Implement `/health` check endpoints on every service verifying database connectivity before accepting incoming traffic.
