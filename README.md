# 🚀 HackForge — Hackathon Collaboration Platform

> A production-oriented microservices platform built for student developers and hackathon participants to discover events, assemble balanced teams, chat in real-time, and follow curated learning roadmaps.

---

## 📖 Overview

Finding the right teammates with complementary skills is one of the biggest challenges hackathon participants face. **HackForge** removes this friction by offering an intelligent, decoupled collaboration hub:

- 👤 **Developer Profiles:** Showcase verified tech skills, GitHub repos, and portfolios.
- 🏆 **Hackathon Discovery:** Browse upcoming online and in-person hackathons.
- 👥 **Team Workspaces & Vacancies:** Form teams, post missing skill requirements, and review applications.
- 🎯 **Algorithmic Matchmaking:** Get ranked teammate and vacancy recommendations based on skill alignment.
- 💬 **Real-Time Team Chat:** Instant messaging powered by WebSockets and Redis.
- 🔔 **Asynchronous Notifications:** Real-time and persistent alerts powered by Apache Kafka.
- 🗺️ **Learning Roadmaps:** Guided step-by-step tracks to upskill before hackathons.

---

## 🛠️ Technology Stack

| Domain | Technology | Description |
|---|---|---|
| **Frontend** | React (Vite) + JavaScript + Tailwind CSS | Single-page application with modern responsive UI and fast build times. |
| **Backend Framework** | Node.js + Express.js (ES Modules) | High-performance, decoupled microservice backends. |
| **Database** | MongoDB + Mongoose | Independent document databases per microservice (Database-per-Service). |
| **Event Streaming** | Apache Kafka | Asynchronous event communication between decoupled microservices. |
| **Caching & Pub/Sub** | Redis | Fast in-memory key-value cache, rate limiting, and Socket.IO multi-node adapter. |
| **Real-Time** | Socket.IO | Bi-directional WebSocket communication for live team chat and alerts. |
| **API Gateway** | Node.js + Express + Reverse Proxy | Central entry point for routing, client authentication, and traffic control. |
| **Containerization** | Docker + Docker Compose | Containerized development and production environments. |
| **Testing** | Jest + Supertest | Automated unit and integration testing suites. |
| **Observability** | Prometheus + Grafana | Service metrics scraping, latency monitoring, and visual dashboards. |
| **CI/CD** | GitHub Actions | Automated linting, test execution, and image build validation. |

---

## 📁 Monorepo Directory Layout

```
HACKFORGE/
├── frontend/                     # React + Vite client application
├── api-gateway/                  # Central Express reverse proxy & request router
├── services/                     # Autonomous microservices (Independent domains)
│   ├── auth-user-service/        # Auth, JWT, user accounts & developer skills
│   ├── hackathon-service/        # Hackathon directory, dates, rules & bookmarks
│   ├── team-service/             # Teams, vacancies, join requests & member management
│   ├── matching-service/         # Algorithmic skill matching & recommendation engine
│   ├── notification-service/     # Event-driven notifications consumer & inbox
│   ├── chat-service/             # Real-time WebSocket team chat rooms & history
│   └── roadmap-service/          # Technology learning roadmaps & progress tracking
├── infrastructure/               # Orchestration & infrastructure definitions
│   ├── docker/                   # Docker Compose & service container definitions
│   ├── kafka/                    # Kafka topic provisioning & broker configuration
│   └── monitoring/               # Prometheus scrape configs & Grafana dashboards
├── docs/                         # In-depth architectural & project documentation
│   ├── PROJECT_OVERVIEW.md       # Detailed features, user roles & user journeys
│   ├── ARCHITECTURE.md           # System design, data flows & database-per-service
│   └── DEVELOPMENT_ROADMAP.md    # Step-by-step phased engineering roadmap
├── .gitignore                    # Comprehensive repository gitignore rules
├── .env.example                  # Environment configuration template
└── README.md                     # Project overview and entry point (This file)
```

---

## 🗄️ Database-per-Service Principle

In HackForge, **each microservice owns its own isolated MongoDB database**:

| Microservice | Database Name | Managed Domain Data |
|---|---|---|
| `auth-user-service` | `hackforge_auth_user` | Users, credentials, developer profiles, skill inventory |
| `hackathon-service` | `hackforge_hackathon` | Hackathon events, categories, organizers, bookmarks |
| `team-service` | `hackforge_team` | Teams, members, vacancies, join requests, invites |
| `matching-service` | `hackforge_matching` | Skill matrices, cached recommendation scores |
| `notification-service` | `hackforge_notification` | Notification items, delivery status, user inboxes |
| `chat-service` | `hackforge_chat` | Channels, conversation messages, delivery metadata |
| `roadmap-service` | `hackforge_roadmap` | Roadmaps, step definitions, user completion logs |

Cross-service data queries are never performed via direct database joins. Instead, services reference entities by their canonical ID and synchronize state via **Apache Kafka events**.

---

## 🚀 Prerequisites & Getting Started

### Prerequisites
Make sure the following tools are installed on your machine:
- **Node.js** (v18+ or v20+ recommended, tested on v26+)
- **npm** (v9+)
- **Git**
- **Docker** and **Docker Compose**

### Setup
1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd HACKFORGE
   ```

2. Copy the environment configuration template:
   ```bash
   cp .env.example .env
   ```

3. Review the architectural blueprints:
   - [Project Overview](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/PROJECT_OVERVIEW.md)
   - [Architecture Design](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/ARCHITECTURE.md)
   - [Development Roadmap](file:///Users/AdityaRaj1/Desktop/HACKFORGE/docs/DEVELOPMENT_ROADMAP.md)

---

## 🗺️ Next Steps

We are executing this project in structured phases. Next up is **Phase 1: Infrastructure & Dockerized Environment Setup**.
