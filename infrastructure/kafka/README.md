# HackForge — Kafka Event Streaming Architecture

## 1. Broker Topology
- **Broker Mode:** Apache Kafka 3.8.0 in KRaft mode (No ZooKeeper required).
- **Cluster ID:** `4L622nShTUiAnsYh0ARBgQ`
- **Internal Listener:** `PLAINTEXT://kafka:29092` (Docker internal container network `hackforge-network`)
- **External Listener:** `PLAINTEXT_HOST://localhost:9092` (Host machine development)
- **Node ID:** `1` (Single broker / controller quorum)

---

## 2. Topics & Schema

### Topic 1: `team-events`
Carries team lifecycle domain events produced by `team-workspace-service` and consumed by `notification-service`:

| Event Type | Producer Context | Recipient | Payload Metadata |
| :--- | :--- | :--- | :--- |
| `TEAM_CREATED` | Leader creates a team | Team Leader | `teamName`, `requestId: null` |
| `JOIN_REQUEST_CREATED` | Developer applies to team | Team Leader | `teamName`, `requestId`, `message` |
| `JOIN_REQUEST_ACCEPTED` | Leader approves join request | Developer (Applicant) | `teamName`, `requestId` |
| `JOIN_REQUEST_REJECTED` | Leader declines join request | Developer (Applicant) | `teamName`, `requestId` |
| `TEAM_INVITATION_CREATED` | Leader sends team invitation | Invitee | `teamName`, `invitationId`, `message` |

**Standard Event Envelope:**
```json
{
  "eventId": "UUIDv4",
  "eventType": "TEAM_CREATED",
  "timestamp": "ISO8601",
  "teamId": "ObjectId",
  "actorId": "ObjectId",
  "recipientId": "ObjectId",
  "metadata": {
    "teamName": "Team Nexus AI",
    "requestId": "ObjectId|null",
    "invitationId": "ObjectId|null",
    "message": "string"
  }
}
```

---

### Topic 2: `workspace-events`
Carries sprint management and project execution events produced by `team-workspace-service` and consumed by `notification-service`:

| Event Type | Producer Context | Recipient | Payload Metadata |
| :--- | :--- | :--- | :--- |
| `TASK_CREATED` | Member/Leader adds task | Assignee or Leader | `title`, `assignedTo`, `teamName` |
| `TASK_UPDATED` | Member/Leader edits task details | Assignee or Leader | `title`, `updatedFields`, `teamName` |
| `TASK_STATUS_CHANGED` | Kanban status moved (TODO->DONE) | Assignee or Leader | `title`, `previousStatus`, `newStatus`, `teamName` |
| `MILESTONE_COMPLETED` | Sprint milestone finished | Team Leader | `title`, `teamName` |

**Standard Workspace Event Envelope:**
```json
{
  "eventId": "UUIDv4",
  "eventType": "TASK_CREATED",
  "timestamp": "ISO8601",
  "teamId": "ObjectId",
  "actorId": "ObjectId",
  "taskId": "ObjectId|null",
  "milestoneId": "ObjectId|null",
  "recipientId": "ObjectId",
  "metadata": {
    "title": "Task title",
    "teamName": "Team Nexus AI",
    "assignedTo": "ObjectId|null"
  }
}
```

---

## 3. Consumer Groups & Idempotency

- **Consumer Group ID:** `notification-service-group`
- **Offset Commit:** Automatic commit with partition offset tracking.
- **Deduplication / Idempotency:** The `eventId` is persisted in the MongoDB `Notification` collection with a unique sparse index. Replayed messages with an identical `eventId` are discarded automatically before writing.
