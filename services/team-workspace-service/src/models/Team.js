import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const memberSchema = new Schema(
  {
    userId: { type: String, required: true },
    role: {
      type: String,
      enum: ['LEADER', 'MEMBER'],
      default: 'MEMBER',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const teamSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      maxlength: [100, 'Team name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    hackathonId: {
      type: String,
      required: [true, 'Hackathon ID is required'],
      index: true,
    },
    leaderId: {
      type: String,
      required: [true, 'Leader ID is required'],
      index: true,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    requiredSkills: {
      type: [String],
      default: [],
      set: (skills) => (Array.isArray(skills) ? [...new Set(skills.map((s) => s.trim()))].filter(Boolean) : []),
    },
    maximumMembers: {
      type: Number,
      required: true,
      default: 4,
      min: [2, 'Team must allow at least 2 members'],
      max: [10, 'Team cannot exceed 10 members'],
    },
    vacancies: {
      type: Number,
      default: function () {
        return Math.max(0, (this.maximumMembers || 4) - (this.members?.length || 1));
      },
      min: 0,
    },
    status: {
      type: String,
      enum: {
        values: ['RECRUITING', 'FULL', 'CLOSED'],
        message: 'Status must be RECRUITING, FULL, or CLOSED',
      },
      default: 'RECRUITING',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Pre-save hook: compute vacancies and sync status
teamSchema.pre('save', function () {
  const currentCount = this.members?.length || 0;
  this.vacancies = Math.max(0, this.maximumMembers - currentCount);

  if (this.status !== 'CLOSED') {
    this.status = this.vacancies === 0 ? 'FULL' : 'RECRUITING';
  }
});

// Indexes
teamSchema.index({ hackathonId: 1, status: 1 });
teamSchema.index({ 'members.userId': 1 });
teamSchema.index({ requiredSkills: 1 });
teamSchema.index({ name: 'text', description: 'text', requiredSkills: 'text' });

const Team = model('Team', teamSchema);

export default Team;
