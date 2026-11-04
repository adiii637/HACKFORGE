# HackForge — Project Overview

## 1. Executive Summary

**HackForge** is an open-source, production-grade microservices collaboration platform engineered for hackathon participants, team leads, and student developers. 

In competitive hackathons, one of the most persistent bottlenecks is **team assembly**. Developers either participate alone, scramble at the eleventh hour with mismatched skill sets, or struggle to find teammates across disparate social channels (Discord, WhatsApp, Slack). 

HackForge solves this problem through an integrated ecosystem featuring:
- Rich developer portfolio profiles and verified skill tags.
- Direct hackathon discovery and event tracking.
- Team workspace creation with precise skill vacancy posts.
- Two-way connection workflows (request to join teams vs. invite developers).
- Algorithmic skill-based matching recommendations.
- Team real-time chat and communication channels.
- Instant multi-channel notifications.
- Structured skill learning roadmaps to prepare for upcoming hackathons.

---

## 2. Target Users & Problem Statement

### The Problem
- **Skill Disparity:** Teams often end up with three frontend developers and no backend or UI/UX specialist.
- **Fragmentation:** Hackathon details, team chats, and teammate searches are scattered across multiple unconnected tools.
- **Cold Outreaches:** Reaching out to strangers lacks context about their past projects, actual stack proficiencies, and hackathon goals.
- **Skill Deficit Before Events:** Beginners hesitate to participate because they don't know what tech stack to learn before a hackathon starts.

### The Solution: HackForge
HackForge brings discovery, matching, real-time messaging, and learning paths into a cohesive, decoupled microservice platform.

---

## 3. Account Roles & Entity Relationships

HackForge maintains a clean, secure security and role model:

### Account Roles
1. **USER (Standard Developer Account):**
   - Can build and customize their developer profile (bio, GitHub, skills, portfolio links).
   - Can discover hackathons and bookmark events.
   - Can create new teams (becoming the team owner/leader).
   - Can post vacancy notices for specific tech skills (e.g., "Need 1 React + Tailwind dev").
   - Can search for open teams and submit "Request to Join" applications.
   - Can browse developers and send "Invite to Team" invitations.
   - Can participate in team chat rooms once accepted into a team.
   - Can track learning roadmaps.

2. **ADMIN (Platform Administrator):**
   - Has all USER privileges.
   - Can verify, create, edit, and moderate hackathon listings.
   - Can curate and update technology learning roadmaps.
   - Has global platform oversight and moderation tools.

> **Crucial Architecture Distinction: Teams are Entities, Not Account Roles**  
> A Team is NOT a separate login or account type. A team is an entity created and managed by an authenticated `USER`. The creator is granted team management permissions (e.g., accepting/declining requests, kicking members, closing vacancies), while all members remain individual user accounts.

---

## 4. Core Features & Capabilities

```
+---------------------------------------------------------------------------------+
|                                 HACKFORGE CORE                                  |
+---------------------------------------------------------------------------------+
|  1. Developer Profiles     | 2. Hackathon Discovery   | 3. Team Management      |
|  - Bio & Contact links     - Event listings & dates   - Create teams            |
|  - Verified skill tags     - Tags & prize details     - Define skill vacancies  |
|  - Portfolio & GitHub      - Bookmark favorites       - Member management       |
+----------------------------+--------------------------+-------------------------+
|  4. Matchmaking Engine     | 5. Team Real-Time Chat   | 6. Notifications        |
|  - Skill overlap scoring   - Dedicated team rooms     - Real-time alerts        |
|  - Vacancy recommendations - Socket.IO real-time      - Invite & join events    |
|  - Teammate discovery      - Message history          - Hackathon deadlines     |
+----------------------------+--------------------------+-------------------------+
|  7. Learning Roadmaps      | 8. API Gateway           | 9. Event-Driven Hub     |
|  - Technology tracks       - Central entry point      - Kafka event streaming   |
|  - Step-by-step milestones - JWT validation & proxy   - Decoupled async sync    |
+---------------------------------------------------------------------------------+
```

### Detailed Feature Breakdown

1. **Developer Profiles & Skills:**
   - Detailed user profiles with primary roles (Frontend, Backend, Fullstack, AI/ML, DevOps, UI/UX).
   - Tagged skill inventory with self-rated proficiencies (e.g., `Node.js: Advanced`, `Docker: Intermediate`).

2. **Hackathon Discovery:**
   - Searchable directory of upcoming, active, and past hackathons.
   - Filtering by format (Online, In-Person, Hybrid), themes (Web3, AI, Open Source), and dates.

3. **Team Workspaces & Skill Vacancies:**
   - Teams can be tied to a specific hackathon.
   - Team leads post open positions specifying exact skill requirements.
   - Two-sided workflow:
     - Developers apply to open team vacancies ("Request to Join").
     - Team leads recruit developers directly ("Invite to Team").

4. **Matching & Recommendations:**
   - Intelligent scoring engine comparing developer skills with open team vacancies.
   - Produces a match score percentage (e.g., "92% Skill Match").

5. **Real-Time Team Chat:**
   - Dedicated chat channels created automatically when a team is formed.
   - Fast, low-latency communication via Socket.IO backed by Redis pub/sub.

6. **Instant Notifications:**
   - Real-time and persistent inbox for invitations, application status changes, and hackathon deadline alerts.

7. **Learning Roadmaps:**
   - Curated step-by-step guides (e.g., "Fullstack MERN Hackathon Prep", "Docker for Hackathons").
   - Users can mark milestones as completed and build confidence before events.

---

## 5. Primary User Journeys

### Journey A: The Solo Developer Finding a Team
```
[User Registers / Logs in]
            |
            v
[Completes Profile: Adds React, Node.js, Tailwind]
            |
            v
[Browses "Hackathons" -> Selects "AI Global Hack 2026"]
            |
            v
[Views Matching Teams -> System recommends "Team CodeCraft" (Missing: Node.js)]
            |
            v
[Clicks "Request to Join" -> Notification sent to Team Lead]
            |
            v
[Team Lead accepts request -> User added to Team]
            |
            v
[Access granted to Team Chat Room -> Team begins collaboration]
```

### Journey B: The Team Lead Recruiting Teammates
```
[Team Lead creates "Project Apex" for "Devpost Spring Hack"]
            |
            v
[Posts Vacancy: "Need 1 UI/UX Designer with Figma experience"]
            |
            v
[Matching Service suggests top 5 available developers with Figma skill]
            |
            v
[Team Lead clicks "Invite to Team" -> Invite notification sent to candidate]
            |
            v
[Candidate reviews team details and accepts invitation]
            |
            v
[Vacancy marked as filled -> Team roster updated in real time]
```
