# HackForge — Development Roadmap

This document outlines the phased engineering blueprint for building **HackForge** from scratch into a production-oriented microservices platform.

---

## Roadmap Overview

```
Phase 0: Project Foundation (Completed)
   │
   ▼
Phase 1: Infrastructure & Containerized Environment (Docker, Mongo, Redis, Kafka)
   │
   ▼
Phase 2: API Gateway & Microservice Skeletons (Health Checks, Routing)
   │
   ▼
Phase 3: Auth & User Service (JWT, Profiles, Skills Management)
   │
   ▼
Phase 4: Hackathon & Team Services (Listings, Vacancies, Requests, Invites)
   │
   ▼
Phase 5: Event-Driven Messaging & Matching Engine (Kafka, Matchmaking)
   │
   ▼
Phase 6: Real-Time Team Chat & Notifications (Socket.IO, Redis, Async Inbox)
   │
   ▼
Phase 7: Roadmap Service & Skill Trackers (Curated Learning Paths)
   │
   ▼
Phase 8: Frontend Client (React + Vite + Tailwind CSS + Responsive UI)
   │
   ▼
Phase 9: Automated Testing & Observability (Jest, Supertest, Prometheus, Grafana)
   │
   ▼
Phase 10: CI/CD Pipelines & Deployment Readiness (GitHub Actions)
```

---

## Detailed Phase Breakdown

### Phase 0: Project Foundation (Current)
- [x] Workspace environment verification (Node.js, npm, Git, Docker).
- [x] Clean monorepo directory layout.
- [x] Comprehensive `.gitignore` and `.env.example`.
- [x] Initial `README.md` and project documentation (`docs/`).
- [x] Architecture design: microservice boundaries, database-per-service mapping.
- [x] Git initialization.

---

### Phase 1: Infrastructure & Containerized Environment (Completed)
- [x] Define `docker-compose.yml` for local infrastructure dependencies:
  - MongoDB 7.0 instance (with named persistent volume and ping health check).
  - Redis 7.2 container (with AOF persistence, auth, and PING health check).
  - Apache Kafka 3.8.0 with KRaft mode (no ZooKeeper, dual internal/external listeners, and health check).
- [x] Configure dedicated `hackforge-network` bridge network.
- [x] Implement and verify health checks for all infrastructure containers.
- [x] Verify data persistence across container restarts for MongoDB and Redis.
- [x] Update root `.env.example` with infrastructure ports, credentials, and settings.
- [x] Create comprehensive infrastructure documentation (`docs/PHASE_1_INFRASTRUCTURE.md`).

---

### Phase 2: API Gateway & Service Skeletons
- [ ] Initialize Node.js ES Modules configuration (`"type": "module"`) for each service and the gateway.
- [ ] Build the **API Gateway**:
  - Express.js base setup.
  - Reverse proxy routing rules (`http-proxy-middleware`).
  - Centralized CORS and global error handling.
  - `/health` endpoint aggregation.
- [ ] Scaffold standardized skeletons for all 7 microservices:
  - Common project structure: `src/config/`, `src/controllers/`, `src/routes/`, `src/services/`.
  - Service health check routes (`GET /health`).

---

### Phase 3: Auth & User Service
- [ ] MongoDB connection for `hackforge_auth_user`.
- [ ] User schema definition (Username, Email, Password Hash, Role: `USER` | `ADMIN`).
- [ ] Profile schema extension (Bio, GitHub, Portfolio, Location, Available for Hackathons boolean).
- [ ] Skill tags sub-document (Skill name, proficiency level, category).
- [ ] Secure registration and login endpoints (bcrypt password hashing).
- [ ] JWT token issuance and refresh token rotation.
- [ ] Profile CRUD endpoints and public developer search endpoints.

---

### Phase 4: Hackathon Service & Team Service
- [ ] **Hackathon Service (`hackforge_hackathon`):**
  - Hackathon schema (Title, Organizer, Dates, Format, Themes, Prizes, Registration Link).
  - Admin-only routes for creating and editing hackathons.
  - Public search and filtering endpoints.
  - User bookmarking / saving functionality.
- [ ] **Team Service (`hackforge_team`):**
  - Team schema (Name, Hackathon ID reference, Leader ID reference, Member IDs list, Max Size).
  - Vacancy schema (Required skills, description, status: `OPEN` | `FILLED`).
  - Application schema (Applicant ID, Team ID, Status: `PENDING` | `ACCEPTED` | `REJECTED`).
  - Invitation schema (Invited User ID, Team ID, Status: `PENDING` | `ACCEPTED` | `REJECTED`).
  - Team management endpoints (create team, update vacancy, accept/reject applicants).

---

### Phase 5: Event-Driven Messaging & Matching Service
- [ ] Kafka producer abstraction and topic configuration:
  - `user-events` (User created, skill updated).
  - `team-events` (Vacancy opened, vacancy filled, member joined).
  - `hackathon-events` (Hackathon announced, deadline approaching).
- [ ] **Matching Service (`hackforge_matching`):**
  - Algorithmic matchmaking: Jaccard similarity & weighted skill overlap between user profile skills and team vacancy requirements.
  - Recommendations API: "Top Teams for You" and "Top Candidates for Your Vacancy".
  - Kafka consumer to invalidate match caches on profile/vacancy updates.

---

### Phase 6: Real-Time Chat & Notification Service
- [ ] **Chat Service (`hackforge_chat`):**
  - Chat message schema (Team ID, Sender ID, Message, Timestamp).
  - Socket.IO connection gateway with JWT token verification.
  - Team room auto-joining based on team membership.
  - Persistent message history pagination.
  - Redis adapter for multi-instance socket synchronization.
- [ ] **Notification Service (`hackforge_notification`):**
  - Notification schema (Recipient ID, Title, Message, Type, Read Status, Metadata).
  - Kafka consumer listening to team invites, join requests, and acceptances.
  - Real-time notification dispatch via WebSockets.
  - Notification inbox API (`GET /notifications`, `PATCH /notifications/:id/read`).

---

### Phase 7: Roadmap Service & Advanced Features
- [ ] **Roadmap Service (`hackforge_roadmap`):**
  - Roadmap schema (Track title, difficulty, estimated hours, prerequisite skills).
  - Milestone and step sub-schemas (Topic, description, curated resource links, code snippet).
  - User progress tracking (User ID, completed step IDs).
  - Roadmap browsing and step completion toggle endpoints.

---

### Phase 8: Frontend Client Development
- [ ] Initialize React + Vite + Tailwind CSS project in `frontend/`.
- [ ] Design system tokens: dark mode theme, typography, interactive states, responsive navbar.
- [ ] Auth state management (JWT storage, login/signup forms, protected routes).
- [ ] Pages & Views:
  - Landing & Hero page.
  - Hackathon Explorer & Filter grid.
  - Developer Profile & Skill manager.
  - Team Explorer & Vacancy board.
  - Matchmaking Recommendations dashboard.
  - Real-Time Team Chat interface.
  - Notification Center dropdown/drawer.
  - Interactive Learning Roadmaps.

---

### Phase 9: Automated Testing & Observability
- [ ] Unit & integration tests with **Jest** and **Supertest** across critical service endpoints.
- [ ] Instrument services with `prom-client` exposing `/metrics`.
- [ ] Configure Prometheus scraping jobs.
- [ ] Build Grafana dashboards (HTTP throughput, latency percentiles, error rates).

---

### Phase 10: CI/CD Pipelines & Production Readiness
- [ ] GitHub Actions workflow for linting, testing, and container build checks.
- [ ] Production-ready Dockerfiles (multi-stage builds, non-root user).
- [ ] Deployment documentation and security audits.
