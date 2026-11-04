import mongoose from 'mongoose';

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
  { _id: false }
);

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
        values: ['USER', 'ADMIN'],
        message: 'Role must be either USER or ADMIN',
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
    github: {
      type: String,
      default: '',
      trim: true,
    },
    linkedin: {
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

    // --- Interests (Hackathon domains, topics, categories) ---
    interests: {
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
        values: ['AVAILABLE', 'BUSY', 'NOT_LOOKING'],
        message: 'Availability must be AVAILABLE, BUSY, or NOT_LOOKING',
      },
      default: 'AVAILABLE',
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

// Indexes
userSchema.index({ 'skills.name': 1 });
userSchema.index({ availability: 1 });
userSchema.index({ role: 1 });

const User = model('User', userSchema);

export default User;
export { User };
