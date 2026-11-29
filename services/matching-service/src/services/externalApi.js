import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const REQUEST_TIMEOUT_MS = 3500;

function getSystemAuthHeader() {
  const token = jwt.sign(
    { sub: 'system-matching-service', role: 'ADMIN' },
    config.jwtAccessSecret || 'dev-jwt-secret-change-in-production-must-be-32-chars',
    { expiresIn: '5m', issuer: 'hackforge-auth-service', audience: 'hackforge-platform' }
  );
  return `Bearer ${token}`;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { ok: response.ok, status: response.status, data };
}

export async function fetchMyProfile(authHeader) {
  const res = await fetchJson(`${config.authUserServiceUrl}/users/profile`, {
    headers: { Authorization: authHeader },
  });

  if (!res.ok || !res.data?.user) {
    const err = new Error(res.data?.message || 'Unable to fetch authenticated user profile');
    err.statusCode = res.status || 502;
    throw err;
  }

  return res.data.user;
}

export async function fetchDeveloperById(userId, authHeader) {
  const res = await fetchJson(`${config.authUserServiceUrl}/users/${userId}`, {
    headers: { Authorization: authHeader },
  });

  if (res.status === 404) return null;

  if (!res.ok || !res.data?.developer) {
    const err = new Error(res.data?.message || 'Unable to fetch developer profile');
    err.statusCode = res.status || 502;
    throw err;
  }

  return res.data.developer;
}

export async function fetchDevelopers(authHeader, { limit = 100 } = {}) {
  const res = await fetchJson(`${config.authUserServiceUrl}/users?limit=${limit}`, {
    headers: { Authorization: authHeader },
  });

  if (!res.ok || !Array.isArray(res.data?.developers)) {
    const err = new Error(res.data?.message || 'Unable to fetch developers from Auth Service');
    err.statusCode = res.status || 502;
    throw err;
  }

  return res.data.developers;
}

export async function fetchRecruitingTeams({ hackathonId, limit = 50 } = {}) {
  const params = new URLSearchParams({
    status: 'RECRUITING',
    limit: String(limit),
  });
  if (hackathonId) {
    params.set('hackathonId', hackathonId);
  }

  const res = await fetchJson(`${config.teamWorkspaceServiceUrl}/teams?${params.toString()}`);

  if (!res.ok || !Array.isArray(res.data?.teams)) {
    const err = new Error(res.data?.message || 'Unable to fetch teams from Team Service');
    err.statusCode = res.status || 502;
    throw err;
  }

  return res.data.teams.filter(
    (t) => t.status === 'RECRUITING' && (t.vacancies === undefined || t.vacancies > 0)
  );
}

export async function fetchTeamById(teamId) {
  const res = await fetchJson(`${config.teamWorkspaceServiceUrl}/teams/${teamId}`);

  if (res.status === 404) return null;

  if (!res.ok || !res.data?.team) {
    const err = new Error(res.data?.message || 'Unable to fetch team details');
    err.statusCode = res.status || 502;
    throw err;
  }

  return res.data.team;
}

export async function fetchHackathonById(hackathonId) {
  if (!hackathonId) return null;
  try {
    const res = await fetchJson(`${config.hackathonServiceUrl}/hackathons/${hackathonId}`);
    if (!res.ok) return null;
    return res.data?.hackathon || res.data?.data || null;
  } catch {
    return null;
  }
}

/**
 * Fetch verifiable GitHub evidence from Integration Service (Part F)
 */
export async function fetchGitHubEvidence(userId) {
  if (!userId) return { connected: false };
  try {
    const res = await fetchJson(`${config.integrationServiceUrl}/github/skills/${userId}`);
    if (!res.ok || !res.data) return { connected: false };
    return res.data;
  } catch {
    return { connected: false };
  }
}

/**
 * Fetch available mentors for recommendation (Part D)
 */
export async function fetchMentors(authHeader) {
  try {
    const tokenHeader = authHeader || getSystemAuthHeader();
    const res = await fetchJson(`${config.authUserServiceUrl}/users?role=MENTOR&limit=100`, {
      headers: { Authorization: tokenHeader },
    });

    let list = [];
    if (res.ok && Array.isArray(res.data?.developers)) {
      list = res.data.developers.filter(
        (u) => u.role === 'MENTOR' || u.isMentor === true
      );
    }

    if (list.length > 0) {
      return list.map((u) => ({
        _id: u.id || u._id,
        id: u.id || u._id,
        name: u.name,
        role: 'MENTOR',
        title: u.experience || 'Technical Mentor',
        skills: u.skills || [],
        domains: u.preferredDomains?.length ? u.preferredDomains : u.interests || ['General Mentorship'],
        availability: u.availability || 'AVAILABLE',
        bio: u.bio || '',
        experience: u.experience || '',
        maxTeams: 5,
        activeTeams: 0,
      }));
    }

    // Default fallback only if no mentors exist in database
    return [
      {
        _id: 'mentor_ai_expert_01',
        name: 'Dr. Sarah Chen',
        role: 'MENTOR',
        title: 'Senior AI Solutions Architect',
        skills: [
          { name: 'Python', proficiency: 'EXPERT' },
          { name: 'LLM', proficiency: 'EXPERT' },
          { name: 'Machine Learning', proficiency: 'ADVANCED' },
        ],
        domains: ['AI', 'Data Science', 'Healthcare', 'Fintech'],
        availability: 'AVAILABLE',
        bio: '10+ years mentoring hackathon teams in ML and generative AI architectures.',
        maxTeams: 3,
        activeTeams: 1,
      },
      {
        _id: 'mentor_backend_cloud_02',
        name: 'Alex Rivera',
        role: 'MENTOR',
        title: 'Principal Cloud & Microservices Architect',
        skills: [
          { name: 'Node.js', proficiency: 'EXPERT' },
          { name: 'Docker', proficiency: 'EXPERT' },
          { name: 'Kafka', proficiency: 'ADVANCED' },
          { name: 'Redis', proficiency: 'ADVANCED' },
        ],
        domains: ['Cloud', 'DevOps', 'Distributed Systems', 'Web3'],
        availability: 'AVAILABLE',
        bio: 'Specialized in microservice resilience, scalability, and event-driven patterns.',
        maxTeams: 4,
        activeTeams: 2,
      },
      {
        _id: 'mentor_product_ux_03',
        name: 'Elena Rostova',
        role: 'MENTOR',
        title: 'Lead Product Strategist & UX Designer',
        skills: [
          { name: 'React', proficiency: 'ADVANCED' },
          { name: 'UI/UX', proficiency: 'EXPERT' },
          { name: 'Product Strategy', proficiency: 'EXPERT' },
        ],
        domains: ['EdTech', 'Social Impact', 'Design', 'Consumer'],
        availability: 'AVAILABLE',
        bio: 'Helping teams refine MVP pitch decks, UX journeys, and user validation.',
        maxTeams: 3,
        activeTeams: 0,
      },
    ];
  } catch {
    return [];
  }
}
