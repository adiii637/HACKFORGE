import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const { Schema, model } = mongoose;

/**
 * Skill Sub-Schema
 * Represents a specific technology, language, or tool proficiency for a developer.
 */
const skillSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
    },
    proficiency: {
      type: String,
      required: [true, 'Skill proficiency is required'],
      enum: {
        values: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT'],
        message: 'Proficiency must be BEGINNER, INTERMEDIATE, ADVANCED, or EXPERT',
      },
      uppercase: true,
      trim: true,
    },
    yearsExperience: {
      type: Number,
      min: [0, 'Years of experience cannot be negative'],
      default: 0,
    },
  },
  {
    _id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual alias allowing callers/schemas to use yearsOfExperience interchangeably
skillSchema.virtual('yearsOfExperience')
  .get(function () {
    return this.yearsExperience;
  })
  .set(function (value) {
    this.yearsExperience = value;
  });

/**
 * User Schema
 * Core entity for HackForge Auth & User Service.
 * Manages identity, authentication credentials, developer profile, and skill inventory.
 */
const userSchema = new Schema(
  {
    // --- Basic Account Information ---
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false, // Prevents sensitive hash leakage in normal queries
    },
    role: {
      type: String,
      enum: {
        values: ['USER', 'ADMIN', 'MENTOR'],
        message: 'Role must be USER, ADMIN, or MENTOR',
      },
      default: 'USER',
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // --- Developer Profile ---
    avatar: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    experience: {
      type: String,
      default: '',
      trim: true,
      maxlength: [200, 'Experience description cannot exceed 200 characters'],
    },
    github: {
      type: String,
      default: '',
      trim: true,
    },
    githubProfileUrl: {
      type: String,
      default: '',
      trim: true,
    },
    linkedin: {
      type: String,
      default: '',
      trim: true,
    },
    linkedinProfileUrl: {
      type: String,
      default: '',
      trim: true,
    },

    // --- Skills Inventory ---
    skills: {
      type: [skillSchema],
      default: [],
      validate: [
        {
          validator: function (skills) {
            if (!skills || !Array.isArray(skills)) return true;
            // Case-insensitive duplicate check for skill names
            const normalized = skills.map((s) => s.name?.toLowerCase().trim());
            return new Set(normalized).size === normalized.length;
          },
          message: 'Duplicate skills are not allowed in the user profile',
        },
      ],
    },

    // --- Interests & Preferred Domains (Hackathon themes, topics, categories) ---
    interests: {
      type: [String],
      default: [],
      set: (items) =>
        Array.isArray(items)
          ? [...new Set(items.map((i) => i.trim()))].filter(Boolean)
          : [],
    },
    preferredDomains: {
      type: [String],
      default: [],
      set: (items) =>
        Array.isArray(items)
          ? [...new Set(items.map((i) => i.trim()))].filter(Boolean)
          : [],
    },

    // --- Team Finding Availability ---
    availability: {
      type: String,
      enum: {
        values: ['AVAILABLE', 'BUSY', 'NOT_LOOKING', 'FULL_TIME', 'PART_TIME', 'WEEKENDS', 'ADVISORY'],
        message: 'Availability must be AVAILABLE, BUSY, NOT_LOOKING, FULL_TIME, PART_TIME, WEEKENDS, or ADVISORY',
      },
      default: 'AVAILABLE',
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Pre-save hook: bidirectional synchronization of portfolio URLs and domain preferences
userSchema.pre('save', function (next) {
  if (this.github && !this.githubProfileUrl) {
    this.githubProfileUrl = this.github;
  } else if (this.githubProfileUrl && !this.github) {
    this.github = this.githubProfileUrl;
  }

  if (this.linkedin && !this.linkedinProfileUrl) {
    this.linkedinProfileUrl = this.linkedin;
  } else if (this.linkedinProfileUrl && !this.linkedin) {
    this.linkedin = this.linkedinProfileUrl;
  }

  if (this.interests?.length && !this.preferredDomains?.length) {
    this.preferredDomains = [...this.interests];
  } else if (this.preferredDomains?.length && !this.interests?.length) {
    this.interests = [...this.preferredDomains];
  }

  next();
});

/**
 * Compare a candidate plain-text password with stored hash
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) {
    throw new Error('passwordHash is not selected on this user document');
  }
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

/**
 * Return safe user representation excluding passwordHash and sensitive internals
 */
userSchema.methods.toSafeObject = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    isActive: this.isActive,
    avatar: this.avatar,
    bio: this.bio,
    experience: this.experience,
    github: this.github,
    githubProfileUrl: this.githubProfileUrl || this.github,
    linkedin: this.linkedin,
    linkedinProfileUrl: this.linkedinProfileUrl || this.linkedin,
    skills: this.skills,
    interests: this.interests,
    preferredDomains: this.preferredDomains.length ? this.preferredDomains : this.interests,
    availability: this.availability,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

// Indexes
userSchema.index({ 'skills.name': 1 });
userSchema.index({ availability: 1 });
userSchema.index({ role: 1 });

const User = model('User', userSchema);

export default User;
