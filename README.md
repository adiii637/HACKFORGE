# 🚀 HackForge — AI-Powered Hackathon Collaboration & Execution Platform

> *"From discovering a hackathon to submitting the final project, everything happens in one workspace."*

---

## 📖 Project Introduction

**HackForge** is an end-to-end, production-oriented microservices platform engineered for hackathon participants, team leads, mentors, and student developers. It serves as a unified command center connecting every stage of the hackathon lifecycle into a seamless developer journey.

### The Problem Being Solved
Competitive hackathons are intensive sprints with persistent logistical bottlenecks:
- **Fragmented Tooling:** Participants scramble across Devpost/Unstop for discovery, Discord/WhatsApp for team formation, Trello/Notion for project tracking, Google Slides for pitches, and separate submission portals at the deadline.
- **Skill Mismatch & Blind Recruitment:** Teams often assemble with redundant skill sets (e.g., three frontend developers and no backend or DevOps engineer) based on self-reported claims without verifiable project evidence.
- **Problem Statement Paralysis:** Beginners struggle to unpack ambiguous problem statements, identify a defensible Unique Selling Proposition (USP), select a viable tech stack, or scope an achievable Minimum Viable Product (MVP) within 24–48 hours.
- **Late-Stage Scramble:** Pitch decks, architectural diagrams, README documentation, and submission checklists are rushed in the final panicked minutes before submission deadlines.

### The Proposed Solution: HackForge
HackForge unites the entire hackathon journey into one integrated, AI-assisted workspace:
1. Intelligent discovery and AI-driven problem statement breakdown.
2. Skill-based teammate recommendations backed by optional GitHub contribution evidence.
3. Dedicated team workspaces featuring AI task generation, Kanban boards, and milestone tracking.
4. Integrated mentor matching and real-time team chat.
5. GitHub activity synchronization providing live commit and PR visibility.
6. Automated generation of READMEs, architectural blueprints, pitch decks, and demo scripts.
7. A pre-deadline Submission Centre ensuring complete, compliant, and verified deliverables.

---

## 🔄 The Complete Hackathon Lifecycle

```
+----------------------------------------------------------------------------------------------------+
|                                    THE HACKFORGE LIFECYCLE                                         |
+----------------------------------------------------------------------------------------------------+
|  1. DISCOVER     ──►  2. ANALYZE      ──►  3. ASSEMBLE    ──►  4. WORKSPACE   ──►  5. EXECUTE      |
|  Find events,        AI problem            Intelligent         Team creation,      AI execution    |
|  deadlines &         breakdown &           two-way team        Kanban boards,      plan, task      |
|  eligibility         stack advice          formation           shared resources    breakdowns      |
+----------------------------------------------------------------------------------------------------+
                                                  │
                                                  ▼
+----------------------------------------------------------------------------------------------------+
|  6. MENTOR       ──►  7. TRACK        ──►  8. GENERATE    ──►  9. SUBMIT                           |
|  Connect with        GitHub commit,        AI pitch decks,     Pre-deadline                        |
|  domain mentors      PR & activity         READMEs, demo       checklist &                         |
|  for guidance        syncing               scripts & docs      final validation                    |
+----------------------------------------------------------------------------------------------------+
```

1. **Discover a Hackathon:** Explore verified online, in-person, and hybrid events filtered by tracks, prizes, and dates.
2. **Analyze Problem Statement with AI:** Break down complex hackathon tracks into clear problem summaries, target demographics, USPs, suggested architectures, and MVP scopes.
3. **Find Suitable Teammates:** Match with complementary teammates using algorithmic compatibility scoring that combines self-reported proficiencies and GitHub-backed skill evidence.
4. **Create Team & Workspace:** Launch an isolated project workspace equipped with team roles, invitations, join requests, and shared resource hubs.
5. **Generate AI-Assisted Execution Plan:** Automatically convert problem statements into milestone-driven task breakdowns and sprint roadmaps directly on interactive Kanban boards.
6. **Find Mentors:** Connect with registered domain mentors for expert guidance, architecture reviews, and unblocking sessions.
7. **Track Development & GitHub Activity:** Connect GitHub repositories to synchronize commit history, pull request status, and member contributions in real time.
8. **Generate Presentations & Documentation:** Leverage AI orchestration to produce structured project READMEs, architecture summaries, pitch deck slides, and timed demo presentation scripts.
9. **Prepare & Validate Final Submissions:** Review all project requirements against a configurable submission checklist with deadline countdowns and team lead sign-off.

---

## 📦 Eight Major Product Modules

### 1. Hackathon Discovery
- Comprehensive directory of upcoming, active, and past hackathons.
- Detailed event metadata: registration deadlines, eligibility criteria, theme tags, prizes, and organizer information.
- Rich search, multi-criteria filtering, and personal bookmarking.

### 2. AI Problem Statement Analyzer
- In-depth problem breakdown converting ambiguous prompts into actionable engineering goals.
- Proposed solution ideation tailored to hackathon judging criteria.
- Target audience definition and competitive Unique Selling Proposition (USP) formulation.
- Recommended technology stack options (frontend, backend, database, AI models).
- High-level system architecture recommendations.
- Feasibility analysis and realistic 24–48 hour MVP scope boundaries.

### 3. Intelligent Team Formation
- Comprehensive developer profiles showcasing technical skills, experience levels, and availability.
- Two-way matchmaking: developers discovering vacancy openings and team leaders discovering suitable candidates.
- Formal invitation and join-request workflows with approval controls.
- Explainable compatibility scores based on skill synergy, experience, and role balance.

### 4. AI Team Workspace & Project Management
- Dedicated, secure collaborative hub for every formed team.
- Interactive Kanban task boards with status lanes (`Backlog`, `To Do`, `In Progress`, `Review`, `Done`).
- Milestone management with milestone deadlines and progress indicators.
- Shared resource vaults for storing design links, API keys, research notes, and reference repos.
- Real-time project velocity and task completion metrics.

### 5. Mentor Matching
- Directory of verified mentors categorized by domain expertise (Cloud/DevOps, AI/ML, Fullstack, UI/UX, Product).
- Algorithmic mentor recommendations matching team project tracks with mentor skill sets.
- Mentorship request workflows, scheduled review sessions, and feedback logging.

### 6. GitHub Integration & Development Tracking
- Secure GitHub OAuth connection and personal access management.
- Team repository linking with automated webhook ingestion.
- Live telemetry: commits, branches, pull requests, and merged contributions mapped to team members.
- **GitHub-Backed Skill Evidence:** Transparent analysis of repository languages and commit recency used as supporting evidence in matchmaking.

### 7. AI Presentation & Documentation Generator
- Automated generation of professional, submission-ready project abstracts.
- Complete, GitHub-flavored `README.md` files with setup guides, features, and architecture diagrams.
- System architecture documentation explaining technical tradeoffs and data flows.
- Structured slide decks covering problem, solution, architecture, market, and business model.
- Timed 2-minute and 3-minute demo pitch scripts tailored for hackathon judges.

### 8. Final Submission Centre
- Centralized tracking of all mandatory hackathon deliverables (repo URL, live demo link, video pitch, slide deck).
- Configurable pre-submission verification checklist ensuring nothing is overlooked.
- Live countdown timers synced to the hackathon's submission deadline.
- Team lead final approval workflow and permanent submission audit trail.

---

## 🛠️ Technology Stack

| Domain | Technology | Description |
|---|---|---|
| **Frontend** | React, JavaScript, Vite, Tailwind CSS | High-performance Single Page Application with modern responsive styling. |
| **Backend Framework** | Node.js, Express.js (JavaScript ES Modules) | Autonomous, decoupled microservice backends following the single-responsibility principle. |
| **Database** | MongoDB & Mongoose | Database-per-service pattern with dedicated logical databases per domain. |
| **Event Streaming** | Apache Kafka (KRaft Mode) | High-throughput asynchronous message broker enabling event-driven choreography without ZooKeeper. |
| **Caching & Fast Storage** | Redis 7.2 | In-memory key-value cache, rate limiting, and real-time Socket.IO multi-node backplane. |
| **Real-Time Communication** | Socket.IO | Bi-directional WebSocket channels for live team messaging, notifications, and board updates. |
| **API Gateway** | Node.js + Express.js + Reverse Proxy | Central entry point handling client routing, CORS, rate limiting, and token verification. |
| **Testing** | Jest & Supertest | Automated unit, schema, and API integration test suites. |
| **Containerization** | Docker & Docker Compose | Containerized local infrastructure running MongoDB, Redis, and Kafka in an isolated bridge network. |
| **CI/CD** | GitHub Actions | Automated linting, test execution, container builds, and deployment workflows. |
| **Production Cloud** | Amazon Web Services (AWS) | Target cloud infrastructure for production deployment in Phase 10. |

---

## 🎨 Frontend Design Vision

HackForge is designed to look, feel, and operate like a modern, top-tier SaaS platform (inspired by Linear, Vercel, and GitHub):

- **Opening Experience:** Short, memorable, lightweight SVG/CSS brand animation welcoming users.
- **Landing Page:** Compelling hero presentation with high-contrast typography, interactive product previews, and animated feature highlights.
- **Visual Assets:** Curated illustrations, iconography (Lucide), and visual diagrams explaining workflows at a glance.
- **Typography & Aesthetics:** Modern, clean typography with a dark-mode first design palette, subtle borders, and smooth hover states.
- **Micro-Interactions & Transitions:** Fluid page transitions, skeleton loaders, and drag-and-drop feedback.
- **Premium Dashboards:** Clean analytics cards with progress rings, activity feeds, and compact metadata badges.
- **Interactive Kanban Workspace:** Drag-and-drop task management with color-coded priority tags, assignee avatars, and milestone filters.
- **AI Interactive Panels:** Dedicated chat and prompt interfaces with streaming typing indicators, structured code blocks, and markdown rendering.
- **GitHub Evidence Visualizer:** Visual contribution graphs, language breakdown rings, and commit timelines.
- **Responsive Layout:** Pixel-perfect adaptability across desktop monitors, laptops, tablets, and mobile devices.

> *Note: Frontend client implementation will take place in Phase 8.*

---

## 📁 Monorepo Directory Layout

```
HACKFORGE/
├── frontend/                     # React + Vite client application
├── api-gateway/                  # Central Express reverse proxy & request router
├── services/                     # 8 Autonomous Business Microservices
│   ├── auth-user-service/        # Auth, JWT, user accounts, profiles & skills
│   ├── hackathon-service/        # Hackathon directory, problem statements, bookmarks
│   ├── team-workspace-service/   # Teams, memberships, Kanban boards, tasks, submissions
│   ├── matching-service/         # Algorithmic matching, GitHub evidence, mentor matching
│   ├── notification-service/     # Event-driven in-app & email notification dispatch
│   ├── chat-service/             # Real-time WebSocket team chat rooms & history
│   ├── ai-orchestration-service/ # AI problem analysis, task generation & deck synthesis
│   └── integration-service/      # GitHub OAuth, webhooks & contribution sync
├── infrastructure/               # Orchestration & infrastructure definitions
│   ├── docker/                   # Docker Compose & service container definitions
│   ├── kafka/                    # Kafka topic provisioning & broker configuration
│   └── monitoring/               # Prometheus scrape configs & Grafana dashboards
├── docs/                         # In-depth architectural & project documentation
│   ├── PROJECT_OVERVIEW.md       # Product vision, user roles, 8 modules & journeys
│   ├── ARCHITECTURE.md           # System design, 8 microservices, data flows & Kafka
│   ├── DEVELOPMENT_ROADMAP.md    # Phased engineering blueprint (Phases 0–10)
│   ├── DATABASE_SCHEMA.md        # Data models, validation rules & index specs
│   └── PRE_PHASE_2_ARCHITECTURE_ALIGNMENT.md # Architectural alignment rationale & guide
├── .env                          # Active local environment variables (Git-ignored)
├── .env.example                  # Environment configuration template
├── .gitignore                    # Comprehensive repository gitignore rules
└── README.md                     # Project overview and entry point (This file)
```

---

## 🗄️ Database-per-Service Architecture

In HackForge, **each microservice owns its private MongoDB database**:

| Microservice | Database Name | Managed Domain Data |
|---|---|---|
| `auth-user-service` | `hackforge_auth_user` | User accounts, credentials, profiles, declared skills, availability |
| `hackathon-service` | `hackforge_hackathon` | Hackathons, problem statements, eligibility, tags, bookmarks |
| `team-workspace-service` | `hackforge_team_workspace` | Teams, members, Kanban tasks, milestones, checklists |
| `matching-service` | `hackforge_matching` | Weighted compatibility scores, recommendations, cache |
| `notification-service` | `hackforge_notification` | Notification inbox, delivery statuses, email audit logs |
| `chat-service` | `hackforge_chat` | Channels, conversation messages, delivery metadata |
| `ai-orchestration-service` | `hackforge_ai` | Problem analyses, generated plans, synthesized decks & docs |
| `integration-service` | `hackforge_integration` | GitHub OAuth tokens, repo metadata, commit/PR summaries |

Cross-service data access is performed strictly via **REST APIs** (synchronous) or **Apache Kafka events** (asynchronous). Direct cross-database joins are prohibited.

---

## 📊 Current Development Status

| Component | Status | Details |
|---|---|---|
| **Phase 0: Project Foundation** | ✅ **Completed** | Monorepo structure, Git baseline, architectural blueprints, `.env.example`, `.gitignore`. |
| **Phase 1: Infrastructure** | ✅ **Completed** | Docker Compose running MongoDB 7.0 (port 27018), Redis 7.2 (port 6379), and Kafka 3.8 in KRaft mode (port 9092) with health checks and persistence. |
| **Auth User Schema** | ✅ **Completed** | Mongoose User model with 26-assertion automated validation suite in `auth-user-service`. |
| **Architecture Alignment** | ✅ **Completed** | Product vision and 8-microservice structure alignment (Pre-Phase 2). |
| **Phase 2: API Gateway & Skeletons** | ✅ **Completed** | Express Gateway reverse proxy (port 5000), 8 service skeletons (ports 5001–5008), path-rewriting, 503 fault tolerance, and 28 passing Jest tests. |
| **Phases 3–7: Core Backend** | ⏳ *Planned* | Auth, Hackathon, Team Workspace, Kafka events, Matching, Chat, Notifications. |
| **Phases 8–10: AI, Frontend & Cloud**| ⏳ *Planned* | AI orchestration, GitHub OAuth, React frontend, testing, CI/CD, and AWS deployment. |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18+ or v20+ recommended, tested on v26+)
- **npm** (v9+)
- **Git**
- **Docker & Docker Compose**

### Quick Start
1. Clone the repository:
   ```bash
   git clone https://github.com/adiii637/HACKFORGE.git
   cd HACKFORGE
   ```

2. Configure environment:
   ```bash
   cp .env.example .env
   ```

3. Start supporting infrastructure:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml --env-file .env up -d
   ```

4. Verify running infrastructure:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml ps
   ```

5. Explore the architectural documentation:
   - [Project Overview](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/PROJECT_OVERVIEW.md)
   - [System Architecture](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/ARCHITECTURE.md)
   - [Development Roadmap](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/DEVELOPMENT_ROADMAP.md)
   - [Database Schema](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/DATABASE_SCHEMA.md)
   - [Pre-Phase 2 Alignment Guide](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/PRE_PHASE_2_ARCHITECTURE_ALIGNMENT.md)
