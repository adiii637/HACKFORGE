import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const problemStatementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    difficulty: {
      type: String,
      enum: ['EASY', 'MEDIUM', 'HARD', 'EXPERT'],
      default: 'MEDIUM',
    },
    resources: [{ type: String, trim: true }],
  },
  { _id: true }
);

const prizeSchema = new Schema(
  {
    place: { type: String, required: true, trim: true }, // e.g. "1st Place", "Runner Up"
    amount: { type: String, required: true, trim: true }, // e.g. "$10,000", "5,000 USD"
    description: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const hackathonSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Hackathon title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    organizer: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
    },
    themes: {
      type: [String],
      default: [],
      set: (themes) => (Array.isArray(themes) ? [...new Set(themes.map((t) => t.trim()))].filter(Boolean) : []),
    },
    problemStatements: {
      type: [problemStatementSchema],
      default: [],
    },
    eligibility: {
      type: String,
      default: 'Open to all developers, students, and professionals',
      trim: true,
    },
    requiredSkills: {
      type: [String],
      default: [],
      set: (skills) => (Array.isArray(skills) ? [...new Set(skills.map((s) => s.trim()))].filter(Boolean) : []),
    },
    registrationStartDate: {
      type: Date,
      default: Date.now,
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    eventStartDate: {
      type: Date,
      required: [true, 'Event start date is required'],
    },
    eventEndDate: {
      type: Date,
      required: [true, 'Event end date is required'],
    },
    prizes: {
      type: [prizeSchema],
      default: [],
    },
    mode: {
      type: String,
      enum: {
        values: ['ONLINE', 'OFFLINE', 'HYBRID'],
        message: 'Mode must be ONLINE, OFFLINE, or HYBRID',
      },
      default: 'ONLINE',
    },
    location: {
      type: String,
      default: 'Virtual / Online',
      trim: true,
    },
    registrationUrl: {
      type: String,
      default: '',
      trim: true,
    },
    bannerUrl: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: {
        values: ['UPCOMING', 'ONGOING', 'COMPLETED'],
        message: 'Status must be UPCOMING, ONGOING, or COMPLETED',
      },
      default: 'UPCOMING',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for high-performance searches and filtering
hackathonSchema.index({ status: 1, eventStartDate: 1 });
hackathonSchema.index({ mode: 1 });
hackathonSchema.index({ themes: 1 });
hackathonSchema.index({ requiredSkills: 1 });
hackathonSchema.index({ isFeatured: 1 });
hackathonSchema.index(
  {
    title: 'text',
    description: 'text',
    organizer: 'text',
    themes: 'text',
  },
  {
    weights: {
      title: 10,
      themes: 5,
      organizer: 3,
      description: 1,
    },
  }
);

export function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const Hackathon = model('Hackathon', hackathonSchema);

export default Hackathon;
