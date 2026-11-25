import { callGemini } from './geminiClient.js';

/**
 * AI Problem Statement Analyzer (Part A)
 */
export async function analyzeProblemStatement({ problemStatement, constraints = '', hackathonId = null }) {
  const systemPrompt = `You are an elite hackathon mentor and solutions architect. Analyze the hackathon problem statement and return a comprehensive, highly practical breakdown in strict JSON format.`;

  const userPrompt = `
Problem Statement:
"${problemStatement}"

Constraints:
"${constraints || 'None specified'}"

Return JSON adhering to this exact schema:
{
  "problemSummary": "A concise 1-2 sentence executive summary of the problem.",
  "problemUnderstanding": "Deep breakdown of the root causes and market gap.",
  "targetUsers": ["User persona 1", "User persona 2"],
  "coreChallenges": ["Technical challenge 1", "Adoption challenge 2", "Compliance challenge 3"],
  "proposedSolution": "Clear conceptual overview of the proposed platform/system.",
  "uniqueSellingProposition": "What makes this approach distinctive in a hackathon setting.",
  "recommendedFeatures": [
    { "name": "Feature 1", "priority": "P0", "description": "Core capability description" },
    { "name": "Feature 2", "priority": "P1", "description": "Supporting capability description" }
  ],
  "suggestedTechnologyStack": ["Frontend (React/Next)", "Backend (Node/Express)", "Database (MongoDB)", "AI/LLM (Gemini)"],
  "feasibility": "HIGH",
  "complexity": "MEDIUM",
  "potentialRisks": ["Risk 1 and mitigation", "Risk 2 and mitigation"],
  "mvpScope": "Must-have deliverable scope achievable within a 36-48 hour hackathon window."
}
`;

  // 1. Attempt Gemini LLM Call
  const aiResult = await callGemini(userPrompt, systemPrompt);
  if (aiResult && aiResult.problemSummary && aiResult.proposedSolution) {
    return { ...aiResult, hackathonId };
  }

  // 2. Intelligent Structured Fallback Engine
  const trimmed = problemStatement.trim();
  const titleWords = trimmed.split(/\s+/).slice(0, 8).join(' ');

  const defaultTechStack = [
    'Node.js & Express (API Layer)',
    'React & TailwindCSS (Client Portal)',
    'MongoDB & Mongoose (Document Store)',
    'Apache Kafka (Event-Driven Stream)',
    'Redis (Real-time Caching)',
    'Google Gemini AI (Intelligence Engine)',
  ];

  return {
    hackathonId: hackathonId || null,
    problemSummary: `Platform addressing ${titleWords}... by streamlining end-to-end workflows with automated intelligence and structured collaboration.`,
    problemUnderstanding: `The core challenge stems from fragmented tools and unstructured information flows, causing delays and lack of visibility for stakeholders.`,
    targetUsers: [
      'Hackathon participants & technical developers',
      'Team leads, organizers, and project mentors',
      'Domain experts seeking automated workflow synthesis',
    ],
    coreChallenges: [
      'Real-time synchronization across cross-functional team members',
      'Minimizing latency while orchestrating multi-step AI reasoning',
      'Ensuring role-based authorization across collaborative workspaces',
    ],
    proposedSolution: `A modular, microservice-powered platform providing unified discovery, AI-assisted planning, milestone tracking, and real-time collaboration.`,
    uniqueSellingProposition: `Automated lifecycle integration: from discovery and AI-assisted task breakdown to real-time execution in a single workspace.`,
    recommendedFeatures: [
      {
        name: 'AI-Powered Problem Statement & Roadmap Generator',
        priority: 'P0',
        description: 'Instant conversion of raw problem statements into actionable technical epics and milestones.',
      },
      {
        name: 'Interactive Kanban & Milestone Tracker',
        priority: 'P0',
        description: 'Drag-and-drop task management synced with team members and deadline alerts.',
      },
      {
        name: 'Real-Time Collaboration & Mentor Assistance',
        priority: 'P1',
        description: 'Direct team messaging and automated mentor matching based on required expertise.',
      },
    ],
    suggestedTechnologyStack: defaultTechStack,
    feasibility: 'HIGH',
    complexity: 'MEDIUM',
    potentialRisks: [
      'Scope creep within hackathon time constraints (mitigate with strict P0 MVP scope)',
      'External API rate limits (mitigate with Redis caching and fallback heuristics)',
    ],
    mvpScope: 'End-to-end user journey: Problem intake -> AI Project Plan -> Team Workspace -> Milestone verification.',
  };
}

/**
 * AI Project Planner (Part B)
 */
export async function generateProjectPlan({ teamId, projectDescription, techStack = [], deadline = null, teamMembers = [] }) {
  const stackArray = Array.isArray(techStack) ? techStack : [String(techStack)];
  const stackStr = stackArray.join(', ');

  const memberNames = teamMembers.map((m) => m.name || m.userId || 'Team Member');
  const leadMember = memberNames[0] || 'Team Lead';
  const secondMember = memberNames[1] || leadMember;

  const userPrompt = `
Generate a realistic hackathon project execution plan.
Project Description: "${projectDescription}"
Tech Stack: "${stackStr}"
Deadline: "${deadline || '48 hours from now'}"
Team: ${memberNames.join(', ')}

Return JSON with:
{
  "milestones": [
    { "title": "Milestone Title", "description": "Details", "dueDate": "ISO Date string", "status": "PENDING" }
  ],
  "tasks": [
    { "title": "Task Title", "description": "Details", "priority": "HIGH", "suggestedAssignee": "${leadMember}", "estimatedDuration": "2h", "dependencies": [] }
  ]
}
`;

  const aiResult = await callGemini(userPrompt);
  if (aiResult && Array.isArray(aiResult.milestones) && Array.isArray(aiResult.tasks)) {
    return {
      teamId,
      status: 'PENDING_APPROVAL',
      milestones: aiResult.milestones,
      tasks: aiResult.tasks,
    };
  }

  // Deterministic high-quality plan
  const now = Date.now();
  const d1 = new Date(now + 8 * 3600000).toISOString();
  const d2 = new Date(now + 24 * 3600000).toISOString();
  const d3 = new Date(now + 40 * 3600000).toISOString();

  return {
    teamId,
    status: 'PENDING_APPROVAL',
    milestones: [
      {
        title: 'Phase 1: Foundation & Data Modeling',
        description: 'Architecture setup, database schemas, and authentication baseline.',
        dueDate: d1,
        status: 'PENDING',
      },
      {
        title: 'Phase 2: Core Business Logic & AI Pipeline',
        description: 'Complete API endpoints, AI orchestration, and real-time event publishing.',
        dueDate: d2,
        status: 'PENDING',
      },
      {
        title: 'Phase 3: Integration, UI Polish & Final Demo Prep',
        description: 'End-to-end smoke verification, demo pitch slides, and final deployment.',
        dueDate: d3,
        status: 'PENDING',
      },
    ],
    tasks: [
      {
        title: 'Initialize repository and service configuration',
        description: `Configure environment, dependencies, and Docker compose bindings for ${stackStr}.`,
        priority: 'HIGH',
        suggestedAssignee: leadMember,
        estimatedDuration: '2 hours',
        dependencies: [],
      },
      {
        title: 'Design domain schemas and REST routes',
        description: 'Implement Mongoose models, validation middleware, and route handlers.',
        priority: 'HIGH',
        suggestedAssignee: secondMember,
        estimatedDuration: '4 hours',
        dependencies: ['Initialize repository and service configuration'],
      },
      {
        title: 'Implement AI orchestration engine',
        description: 'Integrate prompt synthesis, fallback heuristics, and response parsing.',
        priority: 'MEDIUM',
        suggestedAssignee: leadMember,
        estimatedDuration: '3 hours',
        dependencies: ['Design domain schemas and REST routes'],
      },
      {
        title: 'Real-time WebSocket & Event Stream verification',
        description: 'Connect Socket.IO rooms and verify Kafka domain event publishing.',
        priority: 'MEDIUM',
        suggestedAssignee: secondMember,
        estimatedDuration: '3 hours',
        dependencies: ['Design domain schemas and REST routes'],
      },
      {
        title: 'End-to-End Smoke Testing & Demo Walkthrough',
        description: 'Run comprehensive smoke tests across all user journeys.',
        priority: 'URGENT',
        suggestedAssignee: leadMember,
        estimatedDuration: '2 hours',
        dependencies: ['Real-time WebSocket & Event Stream verification'],
      },
    ],
  };
}

/**
 * AI Architecture Generator (Part C)
 */
export async function generateArchitecture({ projectName = 'HackForge Solution', problemStatement = '', techStack = [] }) {
  const stack = Array.isArray(techStack) ? techStack.join(', ') : String(techStack || 'Node.js, MongoDB, React, Redis, Kafka');

  const userPrompt = `
Generate a system architecture breakdown for:
Project: "${projectName}"
Problem: "${problemStatement}"
Tech Stack: "${stack}"

Return JSON matching:
{
  "mainComponents": [
    { "name": "Component Name", "role": "Role description", "technology": "Tech used" }
  ],
  "componentResponsibilities": {
    "Component Name": ["Responsibility 1", "Responsibility 2"]
  },
  "dataFlow": [
    "Step 1: User action...",
    "Step 2: Processing..."
  ],
  "suggestedDatabaseDesign": [
    { "collection": "users", "keyFields": ["email", "role", "skills"] }
  ],
  "apiBoundaries": [
    { "service": "API Gateway", "endpoint": "/api/v1/...", "method": "POST" }
  ],
  "mermaidDiagram": "graph TD\\n  A --> B"
}
`;

  const aiResult = await callGemini(userPrompt);
  if (aiResult && aiResult.mainComponents && aiResult.mermaidDiagram) {
    return aiResult;
  }

  // Robust fallback architecture specification
  const mermaidDiagram = `graph TD
  Client[Web Client / React SPA] -->|HTTPS / WSS| Gateway[API Gateway :5000]
  Gateway -->|Auth & Token Verification| AuthSvc[Auth & User Service :5001]
  Gateway -->|Hackathon Discovery| HackSvc[Hackathon Service :5002]
  Gateway -->|Kanban & Workspace| TeamSvc[Team & Workspace Service :5003]
  Gateway -->|Smart Scoring| MatchSvc[Matching Service :5004]
  Gateway -->|Real-Time Chat| ChatSvc[Chat Service :5006]
  Gateway -->|Prompt Synthesis| AISvc[AI Orchestration Service :5007]
  Gateway -->|GitHub OAuth & Repos| IngestSvc[Integration Service :5008]

  TeamSvc -->|Publish Domain Events| Kafka[(Apache Kafka KRaft)]
  Kafka -->|Consume Events| NotifySvc[Notification Service :5005]
  MatchSvc -->|Fast Cache Lookups| Redis[(Redis Cache)]
  TeamSvc --> MongoTeam[(MongoDB: team_workspace)]
  ChatSvc --> MongoChat[(MongoDB: chat)]
  AISvc --> GeminiAPI[Google Gemini 1.5 Flash]`;

  return {
    projectName,
    mainComponents: [
      { name: 'API Gateway', role: 'Reverse proxy, JWT token gate, header sanitation', technology: 'Express, http-proxy-middleware' },
      { name: 'AI Orchestration Service', role: 'Problem statement decomposition, project planning, architecture synthesis', technology: 'Node.js, Gemini API' },
      { name: 'Team & Workspace Service', role: 'Team formation, Kanban task management, milestone progress tracking', technology: 'Express, Mongoose, KafkaJS' },
      { name: 'Chat Service', role: 'Real-time team messaging rooms and message persistence', technology: 'Socket.IO, MongoDB' },
      { name: 'Integration Service', role: 'GitHub OAuth, repository analysis, and verifiable skill evidence', technology: 'GitHub REST API, Express' },
      { name: 'Matching Service', role: 'Intelligent multi-criteria recommendation and mentor matching engine', technology: 'Node.js, Redis, Mongoose' },
    ],
    componentResponsibilities: {
      'API Gateway': [
        'Single entry point on port 5000',
        'Strips client-supplied identity headers to prevent spoofing',
        'Enforces authentication on protected routes',
      ],
      'AI Orchestration': [
        'Parses problem statements into structured business challenges and tech stacks',
        'Generates actionable task roadmaps with dependency graphs',
        'Provides approved plan insertion directly into team workspaces',
      ],
      'Team & Workspace': [
        'Enforces team membership checks on workspaces, tasks, and milestones',
        'Computes dynamic completion percentages from actual task records',
        'Publishes domain lifecycle events to Kafka',
      ],
    },
    dataFlow: [
      '1. Client authenticates via API Gateway and receives signed JWT access token.',
      '2. Client submits problem statement to AI Orchestration Service for structured feasibility analysis.',
      '3. Team Lead requests an AI project plan; AI proposes milestones and prioritized tasks.',
      '4. Team Lead reviews and approves the plan; AI service commits records directly into Team Workspace.',
      '5. Team members move tasks across Kanban columns; events trigger real-time workspace updates.',
    ],
    suggestedDatabaseDesign: [
      { collection: 'workspaces', keyFields: ['teamId', 'projectName', 'projectStatus', 'resources'] },
      { collection: 'tasks', keyFields: ['teamId', 'title', 'assignedTo', 'status', 'priority', 'position'] },
      { collection: 'milestones', keyFields: ['teamId', 'title', 'dueDate', 'status', 'linkedTasks'] },
      { collection: 'messages', keyFields: ['teamId', 'senderId', 'content', 'type', 'createdAt'] },
      { collection: 'integrations', keyFields: ['userId', 'githubUsername', 'skillsEvidence', 'repositories'] },
      { collection: 'mentor_requests', keyFields: ['teamId', 'mentorId', 'status', 'message'] },
    ],
    apiBoundaries: [
      { service: 'ai-orchestration-service', endpoint: 'POST /api/ai/analyze-problem', method: 'POST' },
      { service: 'ai-orchestration-service', endpoint: 'POST /api/ai/generate-project-plan', method: 'POST' },
      { service: 'ai-orchestration-service', endpoint: 'POST /api/ai/apply-project-plan', method: 'POST' },
      { service: 'ai-orchestration-service', endpoint: 'POST /api/ai/generate-architecture', method: 'POST' },
      { service: 'integration-service', endpoint: 'GET /api/integrations/github/connect', method: 'GET' },
      { service: 'integration-service', endpoint: 'GET /api/integrations/github/repositories', method: 'GET' },
      { service: 'matching-service', endpoint: 'GET /api/matching/teams/:teamId/mentors', method: 'GET' },
      { service: 'matching-service', endpoint: 'POST /api/matching/mentor-requests', method: 'POST' },
    ],
    mermaidDiagram,
  };
}
