/**
 * Input validation helpers for auth and profile endpoints.
 * Intentionally lightweight — no external validation library needed.
 * We validate just enough to protect the database layer and return
 * actionable error messages to API consumers.
 */

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VALID_PROFICIENCIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'];
const VALID_AVAILABILITIES = [
  'AVAILABLE',
  'BUSY',
  'NOT_LOOKING',
  'FULL_TIME',
  'PART_TIME',
  'WEEKENDS',
  'ADVISORY',
];

/**
 * Collect field-level validation errors.
 * Returns null if valid, or an object { field: message }.
 */
function collectErrors(checks) {
  const errors = {};
  for (const [field, { valid, message }] of Object.entries(checks)) {
    if (!valid) errors[field] = message;
  }
  return Object.keys(errors).length ? errors : null;
}

export function validateRegister({ name, email, password }) {
  const errors = collectErrors({
    name: {
      valid: typeof name === 'string' && name.trim().length >= 2 && name.trim().length <= 100,
      message: 'Name must be 2–100 characters.',
    },
    email: {
      valid: typeof email === 'string' && EMAIL_REGEX.test(email.trim()),
      message: 'A valid email address is required.',
    },
    password: {
      valid:
        typeof password === 'string' &&
        password.length >= 8 &&
        password.length <= 128 &&
        /[A-Za-z]/.test(password) &&
        /[0-9]/.test(password),
      message: 'Password must be 8–128 characters and contain at least one letter and one number.',
    },
  });
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = collectErrors({
    email: {
      valid: typeof email === 'string' && email.trim().length > 0,
      message: 'Email is required.',
    },
    password: {
      valid: typeof password === 'string' && password.length > 0,
      message: 'Password is required.',
    },
  });
  return errors;
}

export function validateProfileUpdate(body) {
  const errors = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 100) {
      errors.name = 'Name must be 2–100 characters.';
    }
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string' || body.bio.length > 500) {
      errors.bio = 'Bio cannot exceed 500 characters.';
    }
  }

  if (body.experience !== undefined) {
    if (typeof body.experience !== 'string' || body.experience.length > 200) {
      errors.experience = 'Experience cannot exceed 200 characters.';
    }
  }

  if (body.availability !== undefined) {
    if (!VALID_AVAILABILITIES.includes(body.availability)) {
      errors.availability = `Availability must be one of: ${VALID_AVAILABILITIES.join(', ')}.`;
    }
  }

  if (body.githubProfileUrl !== undefined) {
    if (typeof body.githubProfileUrl !== 'string') {
      errors.githubProfileUrl = 'GitHub URL must be a string.';
    }
  }

  if (body.linkedinProfileUrl !== undefined) {
    if (typeof body.linkedinProfileUrl !== 'string') {
      errors.linkedinProfileUrl = 'LinkedIn URL must be a string.';
    }
  }

  if (body.preferredDomains !== undefined) {
    if (!Array.isArray(body.preferredDomains)) {
      errors.preferredDomains = 'Preferred domains must be an array.';
    }
  }

  if (body.skills !== undefined) {
    if (!Array.isArray(body.skills)) {
      errors.skills = 'Skills must be an array.';
    }
  }

  return Object.keys(errors).length ? errors : null;
}

export function validateSkills(skills) {
  if (!Array.isArray(skills)) {
    return { skills: 'Skills must be an array.' };
  }

  const errors = {};
  for (let i = 0; i < skills.length; i++) {
    const skill = skills[i];
    if (typeof skill === 'string') {
      if (skill.trim().length === 0) {
        errors[`skills[${i}]`] = 'Skill string cannot be empty.';
      }
    } else if (typeof skill === 'object' && skill !== null) {
      if (!skill.name || typeof skill.name !== 'string' || skill.name.trim().length === 0) {
        errors[`skills[${i}].name`] = 'Each skill must have a non-empty name.';
      }
      if (
        skill.proficiency &&
        !VALID_PROFICIENCIES.includes((skill.proficiency || '').toUpperCase())
      ) {
        errors[`skills[${i}].proficiency`] = `Proficiency must be one of: ${VALID_PROFICIENCIES.join(', ')}.`;
      }
      const years = skill.yearsExperience ?? skill.yearsOfExperience;
      if (years !== undefined && (typeof years !== 'number' || years < 0)) {
        errors[`skills[${i}].yearsExperience`] = 'Years of experience must be a non-negative number.';
      }
    } else {
      errors[`skills[${i}]`] = 'Each skill must be a string or skill object.';
    }
  }

  return Object.keys(errors).length ? errors : null;
}
