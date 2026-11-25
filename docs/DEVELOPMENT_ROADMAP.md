# HackForge — Engineering Development Roadmap

This document defines the 11-phase development roadmap for building **HackForge** from scratch into a production-grade microservices platform.

---

## 🗺️ High-Level Roadmap Overview

```
Phase 0: Project Foundation (Completed)
   │
   ▼
Phase 1: Dockerized Infrastructure (MongoDB, Redis, Kafka KRaft) (Completed)
   │
   ▼
Phase 2: Microservice Skeletons & API Gateway
   │
   ▼
Phase 3: Auth/User Service (JWT, Profiles, Skills Management)
   │
   ▼
Phase 4: Hackathon & Team Services (Listings, Vacancies, Requests, Invites)
   │
   ▼
Phase 5: Kafka Event-Driven Architecture (Producers, Consumers, Event Bus)
   │
   ▼
Phase 6: Matching Service & Redis (Compatibility Algorithms, Recommendations)
   │
   ▼
Phase 7: Workspace, Tasks, Chat & Collaboration (Kanban, Socket.IO, Milestones)
   │
   ▼
Phase 8: AI Capabilities, Mentor Workflows & GitHub Integration (OAuth, Prompts)
   │
   ▼
Phase 9: AI Documentation & Presentation Generation, Final Submission Centre, Production Docker & CI/CD
   │
   ▼
Phase 10: AWS Deployment of the Complete Application
```

---

## 📋 Detailed Phase Breakdown

### Phase 0: Project Foundation (Status: Completed ✅)
- [x] Workspace environment verification (Node.js v26, npm v11, Git, Docker).
- [x] Clean monorepo directory layout (`frontend/`, `api-gateway/`, `services/`, `infrastructure/`, `docs/`).
- [x] Comprehensive root `.gitignore` and `.env.example`.
- [x] Core documentation blueprints (`PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `DEVELOPMENT_ROADMAP.md`).
- [x] Initialized Git repository and established clean remote sync.

---

### Phase 1: Dockerized Infrastructure Foundation (Status: Completed ✅)
- [x] Declarative `infrastructure/docker/docker-compose.yml` configuration:
  - **MongoDB 7.0:** Initialized on port 27018 with authentication, persistent named volume, and automated ping health check.
  - **Redis 7.2-Alpine:** Initialized on port 6379 with AOF persistence, password protection, and PING health check.
  - **Apache Kafka 3.8.0:** Initialized on port 9092 in native **KRaft mode** (no ZooKeeper), dual internal/external listeners, and metadata health check.
- [x] Dedicated bridge network `hackforge-network`.
- [x] Verified data persistence across container restarts.
- [x] Auth-User schema and automated 26-assertion validation suite (`User.js`, `verify-user-model.js`).
- [x] Infrastructure guide in `docs/PHASE_1_INFRASTRUCTURE.md` and database schema reference in `docs/DATABASE_SCHEMA.md`.

---

### Phase 2: Microservice Skeletons & API Gateway (Status: Completed ✅)
- [x] Initialize standard Node.js ES Modules packages (`package.json`, `"type": "module"`) across all 8 microservices and the API Gateway.
- [x] Build the **API Gateway**:
  - Express.js base setup on port 5000.
  - Central reverse proxy routing (`http-proxy-middleware`) mapping paths to internal microservices.
  - Path rewriting (`^/api/<service>` -> `""`), proxy timeout, and 503 error handling.
  - Centralized request logging and global error handling middleware.
  - Gateway health check route (`GET /health` and `GET /api/health`).
- [x] Scaffold standardized skeletons for all 8 business microservices:
  - Standard directory layout: `src/config/env.js`, `src/middleware/`, `src/routes/health.routes.js`, `src/utils/logger.js`, `src/app.js`, `src/server.js`.
  - Service health check routes (`GET /health`) returning consistent JSON.
  - Graceful shutdown handling for `SIGINT` and `SIGTERM`.
- [x] Full automated Jest + Supertest verification suite (28/28 tests passing).
- [x] Comprehensive architectural and educational handbook in `docs/PHASE_2_MICROSERVICES_AND_API_GATEWAY.md`.

---

### Phase 3: Auth/User Service
- [ ] MongoDB connection established for `hackforge_auth_user`.
- [ ] Integrate existing User schema (`services/auth-user-service/src/models/User.js`).
- [ ] Password hashing utility with `bcrypt`.
- [ ] JWT authentication pipeline (access token issuance, verification, and refresh token rotation).
- [ ] Auth endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`.
- [ ] Developer profile endpoints: `GET /api/users/profile`, `PATCH /api/users/profile`, `PUT /api/users/skills`.
- [ ] Public developer search and availability filtering endpoints.

---

### Phase 4: Hackathon and Team Services
- [ ] **Hackathon Service (`hackforge_hackathon`):**
  - Hackathon schema: Title, organizer, dates, format, eligibility, prizes, problem statements, tags.
  - Public search, track filtering, and details endpoints.
  - Admin endpoints for curating hackathons.
  - User bookmarking / watchlist endpoints.
- [ ] **Team Service Foundation (`hackforge_team_workspace`):**
  - Team schema: Name, hackathonId reference, leaderId reference, memberIds list, max members.
  - Vacancy schema: Required skills, role description, status (`OPEN` | `FILLED`).
  - Join request and invitation models.
  - Team creation, vacancy posting, invite sending, and applicant review endpoints.

---

### Phase 5: Kafka Event-Driven Architecture
- [ ] Reusable Kafka producer and consumer abstractions in ES Modules.
- [ ] Topic provisioning and configuration:
  - `user-events` (e.g. `USER_REGISTERED`, `USER_SKILLS_UPDATED`).
  - `team-events` (e.g. `TEAM_CREATED`, `VACANCY_POSTED`, `JOIN_REQUEST_SUBMITTED`, `MEMBER_JOINED`).
  - `hackathon-events` (e.g. `HACKATHON_ANNOUNCED`, `DEADLINE_APPROACHING`).
- [ ] Event dispatch integration inside Auth, Hackathon, and Team services.
- [ ] Notification service Kafka consumers processing incoming events into user notification records.

---

### Phase 6: Matching Service and Redis
- [ ] Matching service schema and Redis cache setup for `hackforge_matching`.
- [ ] Algorithmic matching engine: Jaccard similarity and weighted skill overlap scoring.
- [ ] Two-way matching APIs:
  - `GET /api/matching/teams-for-user`: Ranked team vacancy recommendations for developers.
  - `GET /api/matching/candidates-for-team`: Ranked developer candidates for open vacancies.
- [ ] Explainable match score breakdowns (transparency on why a candidate/team matched).
- [ ] Kafka event consumers invalidating match caches upon skill or vacancy updates.

---

### Phase 7: Workspace, Tasks, Chat and Collaboration
- [ ] **Team Workspace & Tasks (`hackforge_team_workspace`):**
  - Kanban task schema: Title, description, status (`BACKLOG`, `TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`), priority, assigneeId.
  - Milestone schema: Milestone name, deadline, completion status.
  - Shared resource schema: Links, documentation, design files.
  - Workspace task CRUD and drag-and-drop state transition APIs.
- [ ] **Chat Service (`hackforge_chat`):**
  - Socket.IO connection gateway with JWT authentication.
  - Team room auto-joining based on verified team membership.
  - Message schema and MongoDB persistence.
  - Redis multi-node Socket.IO adapter configuration.
  - Paginated chat history retrieval endpoint.

---

### Phase 8: AI Capabilities, Mentor Workflows and GitHub Integration
- [ ] **AI Orchestration Service (`hackforge_ai`):**
  - LLM client integration (e.g. Google Gemini API).
  - Problem Statement Analyzer: Structured prompt engineering extracting problem breakdown, target users, USPs, tech stacks, and MVP boundaries.
  - AI Task Generator: Automatically converts problem analysis into structured Kanban tasks and milestones.
- [ ] **Mentor Matching Workflow (`hackforge_matching`):**
  - Mentor profile extensions in `auth-user-service`.
  - Mentor discovery and track-based recommendation endpoints in `matching-service`.
  - Mentorship request and feedback session flows.
- [ ] **GitHub Integration Service (`hackforge_integration`):**
  - GitHub OAuth 2.0 flow (`read:user`, `repo`).
  - Encrypted token storage.
  - Repository linking and webhook event handler.
  - Language byte analysis and commit/PR aggregation.
  - GitHub-backed skill evidence engine publishing `GITHUB_EVIDENCE_UPDATED` to Kafka.

---

### Phase 9: AI Documentation & Presentation Generation, Final Submission Centre, Production Docker & CI/CD
- [ ] **AI Artifact Generation (`ai-orchestration-service`):**
  - Automatic `README.md` generator.
  - Executive project abstract generator.
  - 10-slide pitch deck generator.
  - Timed 2-minute and 3-minute demo pitch scripts.
- [ ] **Final Submission Centre (`team-workspace-service`):**
  - Deliverable tracking (demo URL, repo link, video URL, presentation).
  - Configurable pre-submission checklist engine with rule verification.
  - Deadline countdown timer integration.
  - Final approval lock and immutable submission records.
- [ ] **Production Docker Configuration:**
  - Multi-stage Dockerfiles for microservices and API Gateway.
  - Non-root user execution and security hardening.
- [ ] **CI/CD Pipelines:**
  - GitHub Actions workflow for linting, test execution, and image build validation.

---

### Phase 10: AWS Deployment of the Complete Application
- [ ] Infrastructure as Code (IaC) or container orchestration on AWS (e.g. Amazon ECS / EKS).
- [ ] Managed MongoDB (MongoDB Atlas) or containerized replica set.
- [ ] Managed Redis (Amazon ElastiCache) and Kafka (Amazon MSK or Strimzi).
- [ ] Production API Gateway routing with SSL/TLS termination.
- [ ] Frontend client deployment (AWS CloudFront + S3 or Vercel).
- [ ] Domain name configuration and HTTPS security hardening.

---

## 🔮 Post-Deployment Improvements (Not Blockers)
- **Prometheus & Grafana:** Comprehensive service metric scraping, latency percentiles, and dashboards.
- **OpenTelemetry:** Distributed tracing across asynchronous Kafka boundaries.
- **k6 Load Testing:** Stress-testing the WebSocket chat layer and API Gateway under high concurrency.
- **Advanced Performance Optimization:** Database index tuning and Redis caching optimization.
