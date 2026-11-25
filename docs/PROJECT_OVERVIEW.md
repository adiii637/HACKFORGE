# HackForge — Product Overview & Requirements Specification

> *"From discovering a hackathon to submitting the final project, everything happens in one workspace."*

---

## 1. Executive Summary & Product Vision

**HackForge** is an open-source, AI-powered Hackathon Discovery, Team Formation, and Project Execution Platform.

In competitive hackathons, participants face severe friction: discovering viable events, deciphering ambiguous problem statements, assembling well-balanced teams, structuring rapid project execution, connecting with domain mentors, keeping track of development progress, and preparing polish-grade submissions under extreme time pressure.

HackForge transforms this fragmented ordeal into a unified, intelligent command center. It unifies the complete 9-stage hackathon lifecycle—from initial event discovery to final project submission—into a single collaborative workspace.

---

## 2. Target Users & Problem Statement

### Target User Segments
1. **Solo Developers & Students:** Seeking balanced, complementary teammates and guidance on hackathon problem statements and viable tech stacks.
2. **Team Leaders:** Looking to recruit developers with specific skills backed by real evidence, organize sprint tasks, and manage project deliverables.
3. **Domain Mentors:** Technical experts and industry veterans looking to guide teams, review system designs, and conduct targeted mentorship sessions.
4. **Hackathon Organizers & Platform Administrators:** Curating hackathon listings, managing problem statement tracks, and moderating platform health.

### The Problem
- **Scattered Ecosystem:** Teams waste critical hours hopping between discovery directories, chat apps (Discord, Telegram), task managers (Trello, Jira), design tools (Figma), and submission forms (Devpost).
- **Asymmetric Teammate Discovery:** Recruitment relies on self-reported bios without objective evidence of past repository contributions or actual stack familiarity.
- **Scoping Paralysis:** Teams frequently fail to deliver because they over-engineer early or choose an unviable architecture for a 24–48 hour sprint.
- **Submission Crunch:** Critical deliverables (pitch decks, demo scripts, READMEs, architecture summaries) are rushed at the deadline, leading to disqualified or poorly scored submissions.

### The HackForge Solution
A unified microservices platform providing automated problem analysis, evidence-backed matching, real-time collaboration, GitHub integration, AI artifact generation, and submission readiness checklists in one workspace.

---

## 3. Account Roles & Contextual Responsibilities

HackForge enforces a secure, decoupled role and entity architecture:

```
+-----------------------------------------------------------------------------------+
|                              HACKFORGE ROLE MODEL                                 |
+-----------------------------------------------------------------------------------+
|  ACCOUNT ROLES (Global Identity)                                                  |
|  - USER: Authenticated developer/mentor account.                                   |
|  - ADMIN: Platform supervisor, content curator, and moderator.                    |
+-----------------------------------------------------------------------------------+
|  CONTEXTUAL ROLES (Scoped to a Team Workspace Entity)                             |
|  - TEAM LEADER: Creator/owner of a team; manages vacancies, tasks, and submission.|
|  - TEAM MEMBER: Collaborator; executes tasks, pushes code, and chats.             |
|  - MENTOR: Assigned advisor; reviews design, attends sessions, provides feedback. |
+-----------------------------------------------------------------------------------+
```

### A. Account Roles (Global Identity)
- **`USER`:**
  - Manages developer profile, declared skills, and portfolio links.
  - Optionally connects GitHub OAuth for verified skill evidence.
  - Can register as available for team formation or offer mentorship expertise.
  - Discovers hackathons, bookmarks events, and analyzes problem statements.
- **`ADMIN`:**
  - Has all `USER` privileges.
  - Moderates hackathon listings, verified problem tracks, and platform roadmaps.
  - Global oversight on platform security, reports, and audit logs.

### B. Contextual Roles (Team Workspace Level)
A **Team** is an entity created and managed by users, not a separate account type:
- **Team Leader:**
  - Creates the team workspace for a specific hackathon.
  - Defines skill vacancies (e.g. *"Need 1 React + Tailwind dev"*).
  - Approves/rejects join requests and sends invitations.
  - Creates and assigns Kanban tasks and milestones.
  - Connects the team's GitHub repository.
  - Signs off on final submission checklists.
- **Team Member:**
  - Assigned to specific tasks on the team Kanban board.
  - Pushes code to the connected GitHub repository (tracked by integration service).
  - Participates in real-time team chat and AI artifact generation.
- **Mentor:**
  - Reviews project architecture and milestone progress.
  - Participates in scheduled mentorship sessions.
  - Provides qualitative feedback and recommendations on team deliverables.

---

## 4. The Complete Hackathon Lifecycle & User Journey

```
[1. Discover Hackathon]
         │
         ▼
[2. Analyze Problem Statement with AI]
         │
         ▼
[3. Form Balanced Team (Matching Engine + GitHub Evidence)]
         │
         ▼
[4. Create Team Workspace]
         │
         ▼
[5. Generate AI Project Execution Plan (Kanban & Milestones)]
         │
         ▼
[6. Connect with Domain Mentors]
         │
         ▼
[7. Collaborate & Track Development (Socket.IO Chat + GitHub Sync)]
         │
         ▼
[8. Generate Deliverables (AI Pitch Deck, Demo Script, README)]
         │
         ▼
[9. Review Pre-Deadline Checklist & Submit Project]
```

### Detailed Lifecycle Stages
1. **Discover:** Filter upcoming online/offline hackathons by tracks, dates, and prize pools.
2. **Analyze:** Submit problem prompts to the AI analyzer to receive problem clarity, target users, USPs, suggested tech stacks, and realistic MVP boundaries.
3. **Assemble:** Team leads post skill vacancies; matching service suggests developers based on declared proficiencies, availability, and GitHub evidence. Developers apply with one click.
4. **Workspace:** Once accepted, team members enter a dedicated private workspace containing chat, tasks, notes, and milestones.
5. **Execute:** AI generates a complete sprint breakdown from the analyzed problem statement, populating the Kanban board with tagged tasks.
6. **Mentor:** The team requests mentorship from domain experts who review the architecture before heavy coding begins.
7. **Track:** Team connects their GitHub repo; commits, PRs, and language stats are synchronized into the workspace dashboard.
8. **Synthesize:** As coding wraps up, AI generates a polished README, system architecture summary, slide deck outlines, and a 2-minute pitch script.
9. **Submit:** The team verifies all items against the Final Submission Centre's checklist (demo video link, live URL, repo public, slides uploaded) and marks the project submitted.

---

## 5. Eight Major Product Modules

### 1. Hackathon Discovery
- **Event Directory:** Centralized catalog of online, hybrid, and in-person hackathons.
- **Rich Metadata:** Registration deadlines, submission cutoffs, eligibility criteria, problem tracks, prizes, and official links.
- **Search & Filtering:** Search by keyword, filter by technology track (AI, Web3, FinTech), location, format, and dates.
- **Bookmarking:** Save upcoming hackathons to personal watchlists with deadline reminders.

### 2. AI Problem Statement Analyzer
- **Problem Deconstruction:** Extracts core requirements, hidden complexities, and judging criteria from messy hackathon briefs.
- **Solution Ideation:** Suggests 2–3 creative, high-impact approaches addressing the prompt.
- **Value Proposition (USP):** Defines target demographics and competitive differentiators.
- **Tech Stack Advisory:** Recommends optimal frontend, backend, database, and AI models for rapid prototyping.
- **Architecture Blueprints:** Proposes clean service boundaries and API workflows.
- **Feasibility & MVP Scoping:** Warns against over-scoping and specifies what must be built for demo day.

### 3. Intelligent Team Formation
- **Developer Profiles:** Verified skill tags, self-rated proficiencies, and experience metrics.
- **Two-Way Matchmaking:** Developers discover teams with matching vacancies; team leaders receive ranked candidate suggestions.
- **Algorithmic Compatibility:** Multi-factor scoring combining technical skills (35%), GitHub evidence (20%), role balance (20%), experience (10%), availability (10%), and domain interests (5%).
- **Request & Invite Workflows:** Formal invitation and application flows with automated notifications.

### 4. AI Team Workspace & Project Management
- **Dedicated Team Hub:** Unified project workspace automatically created upon team formation.
- **Kanban Board:** Interactive drag-and-drop task management (`Backlog`, `To Do`, `In Progress`, `Review`, `Done`).
- **Milestone Sprints:** Group tasks by project phase (e.g., "Phase 1: DB & Auth", "Phase 2: Core API", "Phase 3: Pitch Demo").
- **Shared Resource Vault:** Central store for Figma links, API documentation, environment variables, and meeting notes.
- **Progress Telemetry:** Real-time completion progress bars and velocity charts.

### 5. Mentor Matching
- **Mentor Directory:** Profiles of verified technical and domain advisors with expertise tags.
- **Track-Based Matching:** Recommends mentors whose specialties match the team's hackathon track and stack.
- **Mentorship Requests:** Teams send session requests with specific questions or architecture links.
- **Session Notes:** Mentors log review feedback and recommendations directly into the team workspace.

### 6. GitHub Integration & Development Tracking
- **OAuth Connection:** Secure authorization using minimal read scopes (`read:user`, `repo`).
- **Repository Sync:** Connects team GitHub repos to the workspace with automated webhook ingestion.
- **Activity Streams:** Visualizes commit frequency, active branches, PR statuses, and merged code.
- **Skill Evidence Engine:** Analyzes repository languages, commit recency, and merged contributions to provide supporting evidence for developer skill cards.

### 7. AI Presentation & Documentation Generator
- **README Synthesis:** Generates comprehensive, production-grade project READMEs with installation instructions and feature lists.
- **Abstract & Summary:** Drafts punchy, persuasive executive summaries for hackathon submission portals.
- **Architecture Documentation:** Generates markdown documentation detailing system components, data flow, and tradeoffs.
- **Pitch Deck Outline:** Synthesizes standard 10-slide hackathon presentations (Problem, Solution, Market, Tech Architecture, Demo, Business Model, Team).
- **Timed Demo Scripts:** Generates 2-minute and 3-minute pitch walkthrough scripts with timing cues for the live presenter.

### 8. Final Submission Centre
- **Deliverables Management:** Tracks mandatory assets (GitHub URL, live deployment URL, video demo link, pitch deck).
- **Configurable Checklist:** Pre-submission verification list tailored to specific hackathon rules (e.g. "Public repo verified", "README present", "Video under 3 minutes").
- **Deadline Countdown:** Live countdown timers synchronized to the hackathon's submission deadline.
- **Approval & Audit Trail:** Team leader sign-off lock with immutable timestamped submission records.

---

## 6. Functional & Non-Functional Requirements

### Functional Requirements
- **FR-01 (Auth):** Secure registration, login, JWT token issuance, password hashing via bcrypt, and role-based access control.
- **FR-02 (Discovery):** Search, filter, and bookmark hackathons with real-time deadline warnings.
- **FR-03 (Profiles & Skills):** Profile customization with validated, non-duplicate skill tags and proficiency ratings.
- **FR-04 (Team Formation):** Team creation, vacancy publishing, join requests, invitations, and member status transitions.
- **FR-05 (Workspace & Tasks):** Interactive Kanban board with task creation, assignment, status movement, and milestone grouping.
- **FR-06 (Real-Time Chat):** Instant team messaging via Socket.IO with message persistence and channel history.
- **FR-07 (Notifications):** Event-driven notification delivery (in-app alerts and email dispatches) via Kafka consumers.
- **FR-08 (AI Orchestration):** Structured AI prompt pipelines generating problem analyses, task breakdowns, READMEs, and pitch decks.
- **FR-09 (GitHub Integration):** OAuth token storage, repo connection, webhook event ingestion, and language/commit aggregation.
- **FR-10 (Submission):** Pre-submission validation checklist enforcement and submission logging.

### Non-Functional Requirements
- **NFR-01 (Loose Coupling):** Microservices must be strictly autonomous with private MongoDB databases (Database-per-Service). Direct cross-service database access is prohibited.
- **NFR-02 (Resilience & Asynchrony):** Inter-service notifications and integration updates must use Apache Kafka. Downstream service restarts must not drop events.
- **NFR-03 (Performance & Caching):** Read-heavy discovery and active session data must be cached in Redis with sub-10ms response times.
- **NFR-04 (Security & Privacy):** Passwords must be hashed with bcrypt; `passwordHash` must use `select: false`. GitHub OAuth tokens must be encrypted at rest.
- **NFR-05 (Scalability):** Stateless Express microservices and API Gateway instances capable of horizontal scaling behind a reverse proxy.
- **NFR-06 (Modern SaaS UX):** Dark-mode responsive design, sub-100ms UI interactions, and mobile-friendly layouts.
