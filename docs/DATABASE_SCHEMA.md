# HackForge — Database Schema Documentation: Users Collection

## 1. Overview & Collection Purpose

The `users` collection is the authoritative identity and profile repository for the **HackForge** platform. It belongs **exclusively** to [`services/auth-user-service/`](file:///Users/AdityaRaj1/Desktop/HACKFORGE/services/auth-user-service/).

In HackForge, a user is both:
1. **An authenticated account:** With credentials (`email`, `passwordHash`), administrative permissions (`role: USER | ADMIN`), and account state (`isActive`).
2. **A hackathon developer candidate:** With portfolio links (`github`, `linkedin`), verified tech stack inventory (`skills`), hackathon categories of interest (`interests`), and teammate recruitment status (`availability: AVAILABLE | BUSY | NOT_LOOKING`).

---

## 2. Fields, Data Types, and Validation Rules

| Field Name | BSON / Schema Type | Required | Constraints & Validation | Default Value | Description |
|---|---|---|---|---|---|
| `_id` | `ObjectId` | Auto | Unique 12-byte identifier | Auto-generated | Canonical primary key. |
| `name` | `String` | **Yes** | Trimmed, max 100 characters | N/A | Developer's full name. |
| `email` | `String` | **Yes** | Unique, lowercase, trimmed, standard RFC email regex | N/A | Login identifier and primary contact email. |
| `passwordHash` | `String` | **Yes** | Trimmed, `select: false` | N/A | One-way bcrypt hash of user's password. Excluded from query results by default. |
| `role` | `String` | No | Enum: `['USER', 'ADMIN']` | `'USER'` | Access control role. |
| `isActive` | `Boolean` | No | Boolean | `true` | Account status flag (used for account suspensions or deactivations). |
| `avatar` | `String` | No | Trimmed URL string | `''` | Profile avatar image link (e.g. Gravatar or S3 URL). |
| `bio` | `String` | No | Trimmed, max 500 characters | `''` | Brief self-introduction and hackathon goals. |
| `github` | `String` | No | Trimmed URL string | `''` | GitHub profile link for portfolio inspection. |
| `linkedin` | `String` | No | Trimmed URL string | `''` | LinkedIn profile link. |
| `skills` | `Array<Skill>` | No | Custom validator preventing case-insensitive duplicate skill names | `[]` | Embedded array of technical competencies. |
| `interests` | `Array<String>` | No | Trimmed, deduplicated array | `[]` | Hackathon themes (e.g., `['AI', 'Web3', 'HealthTech']`). |
| `availability` | `String` | No | Enum: `['AVAILABLE', 'BUSY', 'NOT_LOOKING']` | `'AVAILABLE'` | Recruitment status for team formation. |
| `createdAt` | `Date` | Auto | Managed by Mongoose | Timestamp | Record creation timestamp. |
| `updatedAt` | `Date` | Auto | Managed by Mongoose | Timestamp | Record last update timestamp. |

---

## 3. Nested Skills Sub-Document Schema

Each element in the `skills` array represents a concrete technology capability:

```javascript
{
  name: {
    type: String,
    required: true,
    trim: true
  },
  proficiency: {
    type: String,
    required: true,
    enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'],
    uppercase: true,
    trim: true
  },
  yearsExperience: {
    type: Number,
    min: 0,
    default: 0
  }
}
```

### Why Embed Skills as Nested Sub-documents?
- **High Read Locality:** When viewing a developer's profile or rendering their teammate card, skills are always requested together with the developer's name and bio. Storing them embedded avoids expensive `$lookup` queries.
- **Bounded Growth:** A developer rarely possesses more than 20–30 core skills, well within MongoDB's 16MB document limit.
- **Duplicate Prevention:** A custom validator enforces that `skills` cannot contain duplicate names (e.g. adding `React` when `react` already exists triggers a validation error).

---

## 4. Example MongoDB Document

Here is an authentic JSON representation of a stored user document in `hackforge_auth_user.users`:

```json
{
  "_id": { "$oid": "664fa180b91e7c001a52de19" },
  "name": "Aditya Raj",
  "email": "aditya.dev@hackforge.io",
  "role": "USER",
  "isActive": true,
  "avatar": "https://avatars.githubusercontent.com/u/100001",
  "bio": "Fullstack engineer building microservices architectures and real-time collaboration platforms.",
  "github": "https://github.com/adiii637",
  "linkedin": "https://linkedin.com/in/adiii637",
  "skills": [
    {
      "name": "JavaScript",
      "proficiency": "EXPERT",
      "yearsExperience": 4
    },
    {
      "name": "Node.js",
      "proficiency": "ADVANCED",
      "yearsExperience": 3
    },
    {
      "name": "MongoDB",
      "proficiency": "ADVANCED",
      "yearsExperience": 2
    },
    {
      "name": "Docker",
      "proficiency": "INTERMEDIATE",
      "yearsExperience": 1
    }
  ],
  "interests": ["AI/ML", "Microservices", "Hackathons", "DevOps"],
  "availability": "AVAILABLE",
  "createdAt": { "$date": "2026-11-04T06:00:00.000Z" },
  "updatedAt": { "$date": "2026-11-04T06:05:00.000Z" },
  "__v": 0
}
```

> **Notice:** `passwordHash` is omitted from the JSON output above because `select: false` prevents it from being serialized during normal queries and projections.

---

## 5. Indexes and Query Optimization

Indexes are specialized B-Tree data structures maintained by MongoDB to turn $O(N)$ full-collection scans into fast $O(\log N)$ index lookups.

The `users` collection maintains the following indexes:

| Index Keys | Options | Justification & Query Pattern |
|---|---|---|
| `{ email: 1 }` | `unique: true` | **Login & Registration Lookup:** Fast authentication query (`User.findOne({ email })`) and strict database-level prevention of duplicate accounts. |
| `{ "skills.name": 1 }` | Standard (Multikey) | **Candidate Skill Discovery:** Allows the platform to quickly find developers with specific skills (e.g., `User.find({ "skills.name": "Node.js" })`). |
| `{ availability: 1 }` | Standard | **Teammate Filtering:** Allows team leads to filter only users actively seeking teams (`User.find({ availability: "AVAILABLE" })`). |
| `{ role: 1 }` | Standard | **Access Control Queries:** Fast indexing for administrative filtering and moderator queries. |

---

## 6. Security: Why `passwordHash` and `select: false`?

1. **Never Store Plaintext Passwords:** Storing plaintext passwords exposes user accounts to immediate breach if database backups or logs are compromised. We only store one-way cryptographic hashes generated via bcrypt.
2. **Prevent Accidental Hash Leakage (`select: false`):**
   - By default, Mongoose queries (`User.findById(id)`, `User.find()`) will **not** include the `passwordHash` field in query results.
   - If a controller accidentally calls `res.json(user)`, the password hash is never exposed over the network.
   - Only during authentication will the auth controller explicitly request the hash via `.select('+passwordHash')`.

---

## 7. Database Ownership: Database-Per-Service

In HackForge, the `users` collection resides exclusively in the `hackforge_auth_user` database.

```
                      +-----------------------------+
                      |      auth-user-service      |
                      +--------------+--------------+
                                     |
                                     v (Exclusive connection)
                       [(DB: hackforge_auth_user)]
                                     |
                                     v
                             [users collection]
```

### Why Other Microservices Cannot Directly Query This Database
1. **Encapsulation:** If `team-service` directly read `hackforge_auth_user`, any schema modification (e.g. renaming `name` to `displayName`) would immediately break `team-service`.
2. **Security:** Only `auth-user-service` has access to credentials, password reset flows, and sensitive account state.
3. **Independent Scaling:** The authentication database can be scaled, optimized, or migrated without coordinating with the chat or hackathon databases.

---

## 8. How Other Microservices Consume User Data

If `team-service` or `matching-service` cannot join the `users` collection, how do they get developer data?

### Pattern A: Entity Reference by Canonical ID
When a team is created in `team-service`, it only stores the user's `ObjectId` as a string:
```json
{
  "_id": "664fa290...",
  "teamName": "ByteBusters",
  "leaderId": "664fa180b91e7c001a52de19",
  "memberIds": ["664fa180b91e7c001a52de19"]
}
```

### Pattern B: API Gateway Aggregation
When the React frontend needs to render the team page with member names and avatars:
1. Frontend requests `GET /api/teams/:id` from the API Gateway.
2. The Gateway fetches the team from `team-service` and hydrates user summaries from `auth-user-service` before responding, or the frontend makes concurrent queries.

### Pattern C: Asynchronous Kafka Events for the Matching Service
1. When a user updates their skills in `auth-user-service`, it publishes a `USER_SKILLS_UPDATED` event to the Kafka topic `user-events`:
   ```json
   {
     "userId": "664fa180b91e7c001a52de19",
     "skills": [
       { "name": "Node.js", "proficiency": "ADVANCED" },
       { "name": "Docker", "proficiency": "INTERMEDIATE" }
     ],
     "availability": "AVAILABLE"
   }
   ```
2. `matching-service` consumes this event and updates its in-memory skill similarity graph without touching MongoDB.
