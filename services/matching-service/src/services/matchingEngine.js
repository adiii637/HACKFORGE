import { config } from '../config/env.js';

const PROFICIENCY_MULTIPLIER = {
  EXPERT: 1.0,
  ADVANCED: 0.9,
  INTERMEDIATE: 0.75,
  BEGINNER: 0.55,
};

const round2 = (num) => Math.round(num * 100) / 100;

function normalizeToken(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\.js$/i, '');
}

function estimateExperience(developer) {
  const skills = Array.isArray(developer.skills) ? developer.skills : [];
  const expText = String(developer.experience || '').toLowerCase();

  let maxYears = 0;
  let totalYears = 0;
  for (const s of skills) {
    const yrs = typeof s === 'object' && s !== null ? Number(s.yearsExperience ?? s.yearsOfExperience ?? 1) : 1;
    if (!Number.isNaN(yrs) && yrs > 0) {
      totalYears += yrs;
      if (yrs > maxYears) maxYears = yrs;
    }
  }

  const avgYears = skills.length > 0 ? totalYears / skills.length : 0;
  const yearMatch = expText.match(/(\d+)\s*\+?\s*(?:years?|yrs?)/);
  const textYears = yearMatch ? parseInt(yearMatch[1], 10) : 0;
  const effectiveYears = Math.max(avgYears, maxYears * 0.75, textYears);

  if (effectiveYears >= 3 || /\b(senior|lead|principal|staff)\b/.test(expText)) {
    return {
      ratio: 1.0,
      level: 'HIGH',
      details: `Strong experience (${effectiveYears >= 1 ? `${round2(effectiveYears)}+ yrs` : 'senior level'})`,
    };
  }
  if (effectiveYears >= 1 || /\b(mid|intermediate|developer|engineer)\b/.test(expText) || skills.length >= 2) {
    return {
      ratio: 0.8,
      level: 'MEDIUM',
      details: `Solid practical experience (${effectiveYears > 0 ? `${round2(effectiveYears)} yrs` : `${skills.length} listed skills`})`,
    };
  }
  if (skills.length > 0 || expText.length > 0) {
    return {
      ratio: 0.6,
      level: 'ENTRY',
      details: 'Entry-level or early-career hackathon experience',
    };
  }

  return {
    ratio: 0.4,
    level: 'LOW',
    details: 'Limited experience details provided in profile',
  };
}

export function calculateCompatibility(developer, team, hackathon = null) {
  const weights = config.weights;
  const reasons = [];

  // ── 1. Technical Skill Compatibility (43.75%) ──────────────────────────────
  const requiredSkills = Array.isArray(team.requiredSkills) ? team.requiredSkills : [];
  const devSkills = Array.isArray(developer.skills) ? developer.skills : [];

  const devSkillMap = new Map();
  for (const s of devSkills) {
    const skillName = typeof s === 'string' ? s : s?.name;
    if (skillName) {
      devSkillMap.set(
        normalizeToken(skillName),
        typeof s === 'string' ? { name: s, proficiency: 'INTERMEDIATE', yearsExperience: 1 } : s
      );
    }
  }

  const matchedSkills = [];
  const missingSkills = [];
  let skillPoints = 0;

  if (requiredSkills.length === 0) {
    const baseRatio = devSkills.length > 0 ? 0.8 : 0.6;
    skillPoints = baseRatio;
    reasons.push('Team has no strict required skills; general technical profile evaluated.');
  } else {
    for (const reqSkill of requiredSkills) {
      const normReq = normalizeToken(reqSkill);
      const matched = devSkillMap.get(normReq);
      if (matched) {
        matchedSkills.push(reqSkill);
        const mult = PROFICIENCY_MULTIPLIER[(matched.proficiency || 'INTERMEDIATE').toUpperCase()] || 0.75;
        skillPoints += mult;
      } else {
        missingSkills.push(reqSkill);
      }
    }

    if (matchedSkills.length > 0) {
      reasons.push(
        `Matches ${matchedSkills.length}/${requiredSkills.length} required skills: ${matchedSkills.join(', ')}.`
      );
    } else {
      reasons.push('No direct overlap with the team’s listed required skills.');
    }
  }

  let skillRatio = requiredSkills.length === 0 ? skillPoints : skillPoints / requiredSkills.length;

  // ── GitHub-based Skill Evidence (Part F) ───────────────────────────────────
  let githubEvidenceSummary = { connected: false, verifiedSkills: [], repositoryCount: 0 };
  if (developer.githubEvidence) {
    const gh = developer.githubEvidence;
    githubEvidenceSummary = {
      connected: Boolean(gh.connected),
      verifiedSkills: gh.verifiedSkills || [],
      repositoryCount: gh.repositoryCount || 0,
      topLanguages: gh.topLanguages || [],
    };

    if (gh.connected && Array.isArray(gh.verifiedSkills) && gh.verifiedSkills.length > 0) {
      const verifiedOverlaps = gh.verifiedSkills.filter((s) =>
        requiredSkills.some((r) => normalizeToken(r) === normalizeToken(s))
      );
      if (verifiedOverlaps.length > 0) {
        // Supporting evidence boosts technical confidence slightly without penalizing others
        skillRatio = Math.min(1.0, skillRatio + 0.1);
        reasons.push(
          `Supporting GitHub evidence: verified repository experience in ${verifiedOverlaps.join(', ')}.`
        );
      } else {
        reasons.push(
          `GitHub connected with ${gh.repositoryCount || 0} repositories in ${gh.topLanguages?.join(', ') || 'code'}.`
        );
      }
    }
  }

  const skillScore = round2(skillRatio * weights.skills);

  // ── 2. Role Compatibility (25%) ────────────────────────────────────────────
  const isRecruiting = team.status === 'RECRUITING' && (team.vacancies === undefined || team.vacancies > 0);
  let roleRatio = 0;
  let roleStatus = 'FIT';
  let roleDetails = '';

  if (!isRecruiting) {
    roleRatio = 0.25;
    roleStatus = 'TEAM_UNAVAILABLE';
    roleDetails = `Team is currently ${team.status || 'FULL'} with ${team.vacancies ?? 0} vacancies.`;
    reasons.push(roleDetails);
  } else {
    const skillCoverage = requiredSkills.length > 0 ? matchedSkills.length / requiredSkills.length : 0.7;
    const hasBroadProfile = devSkills.length >= 2 || Boolean(developer.bio);
    roleRatio = Math.min(1.0, 0.65 + skillCoverage * 0.2 + (hasBroadProfile ? 0.15 : 0));
    roleStatus = roleRatio >= 0.8 ? 'STRONG_FIT' : 'GOOD_FIT';
    roleDetails = `Team has ${team.vacancies ?? 1} open member slot(s) and developer profile aligns with team needs.`;
    reasons.push(roleDetails);
  }

  const roleScore = round2(roleRatio * weights.role);

  // ── 3. Experience Compatibility (12.5%) ────────────────────────────────────
  const exp = estimateExperience(developer);
  const expScore = round2(exp.ratio * weights.experience);
  reasons.push(exp.details);

  // ── 4. Availability Compatibility (12.5%) ──────────────────────────────────
  const availability = (developer.availability || 'AVAILABLE').toUpperCase();
  let availRatio = 1.0;
  let availDetails = 'Developer is actively available for hackathon sprints.';

  if (availability === 'FULL_TIME' || availability === 'AVAILABLE') {
    availRatio = 1.0;
    availDetails = 'Full sprint availability committed.';
  } else if (availability === 'PART_TIME') {
    availRatio = 0.85;
    availDetails = 'Part-time sprint availability committed.';
  } else if (availability === 'WEEKENDS') {
    availRatio = 0.75;
    availDetails = 'Weekend sprint availability committed.';
  } else if (availability === 'ADVISORY') {
    availRatio = 0.6;
    availDetails = 'Advisory / mentoring sprint availability.';
  } else if (availability === 'BUSY') {
    availRatio = 0.35;
    availDetails = 'Developer currently has limited availability (BUSY).';
  } else if (availability === 'NOT_LOOKING') {
    availRatio = 0.0;
    availDetails = 'Developer is currently not looking for a team.';
  }

  const availScore = round2(availRatio * weights.availability);
  reasons.push(availDetails);

  // ── 5. Domain Interest Compatibility (6.25%) ───────────────────────────────
  const devInterests = [
    ...(Array.isArray(developer.interests) ? developer.interests : []),
    ...(Array.isArray(developer.preferredDomains) ? developer.preferredDomains : []),
  ]
    .map((i) => i.toLowerCase().trim())
    .filter(Boolean);

  const uniqueInterests = [...new Set(devInterests)];
  const domainCorpus = [
    team.name || '',
    team.description || '',
    ...(team.requiredSkills || []),
    hackathon?.title || '',
    hackathon?.description || '',
    ...(hackathon?.themes || []),
  ]
    .join(' ')
    .toLowerCase();

  let domainRatio = 0.5;
  const matchedInterests = [];

  if (uniqueInterests.length > 0 && domainCorpus.trim()) {
    for (const interest of uniqueInterests) {
      if (domainCorpus.includes(interest)) {
        matchedInterests.push(interest);
      }
    }

    if (matchedInterests.length > 0) {
      domainRatio = Math.min(1.0, 0.7 + (matchedInterests.length / uniqueInterests.length) * 0.3);
      reasons.push(`Domain interest alignment on: ${matchedInterests.join(', ')}.`);
    } else {
      domainRatio = 0.35;
    }
  }

  const domainScore = round2(domainRatio * weights.domain);

  // ── Total Normalized Score (0–100) ─────────────────────────────────────────
  const rawTotal = skillScore + roleScore + expScore + availScore + domainScore;
  const matchScore = Math.min(100, Math.max(0, round2(rawTotal)));

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    githubEvidence: githubEvidenceSummary,
    roleCompatibility: {
      score: roleScore,
      maxScore: weights.role,
      status: roleStatus,
      details: roleDetails,
    },
    experienceCompatibility: {
      score: expScore,
      maxScore: weights.experience,
      level: exp.level,
      details: exp.details,
    },
    availabilityCompatibility: {
      score: availScore,
      maxScore: weights.availability,
      availability,
      details: availDetails,
    },
    domainCompatibility: {
      score: domainScore,
      maxScore: weights.domain,
      matchedInterests,
    },
    matchingReasons: reasons,
  };
}

/**
 * Calculate Mentor Compatibility for a Team (Part D)
 */
export function calculateMentorCompatibility(mentor, team, hackathon = null) {
  const teamSkills = Array.isArray(team.requiredSkills) ? team.requiredSkills : [];
  const teamDomains = [
    ...(Array.isArray(team.domains) ? team.domains : []),
    ...(hackathon?.themes || []),
  ];

  const mentorSkills = Array.isArray(mentor.skills)
    ? mentor.skills.map((s) => (s.name || s).toLowerCase())
    : [];
  const mentorDomains = Array.isArray(mentor.domains)
    ? mentor.domains.map((d) => d.toLowerCase())
    : [];

  let matchedExpertise = [];
  let score = 55; // Baseline mentor score

  for (const s of teamSkills) {
    if (mentorSkills.some((ms) => ms.includes(s.toLowerCase()) || s.toLowerCase().includes(ms))) {
      matchedExpertise.push(s);
      score += 15;
    }
  }

  let matchedDomains = [];
  for (const d of teamDomains) {
    if (mentorDomains.some((md) => md.includes(d.toLowerCase()) || d.toLowerCase().includes(md))) {
      matchedDomains.push(d);
      score += 15;
    }
  }

  if (mentor.availability === 'AVAILABLE') {
    score += 10;
  }

  const finalScore = Math.min(100, Math.max(30, score));
  const reasons = [];
  if (matchedExpertise.length > 0) {
    reasons.push(`Expertise matches team requirements in: ${matchedExpertise.join(', ')}.`);
  }
  if (matchedDomains.length > 0) {
    reasons.push(`Domain alignment in: ${matchedDomains.join(', ')}.`);
  }
  reasons.push(`Mentor availability: ${mentor.availability || 'AVAILABLE'}.`);

  return {
    matchScore: finalScore,
    matchedExpertise,
    matchedDomains,
    matchingReasons: reasons,
  };
}
