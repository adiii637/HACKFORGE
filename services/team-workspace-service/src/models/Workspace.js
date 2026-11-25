import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const resourceSchema = new Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    type: {
      type: String,
      enum: ['DOCUMENT', 'LINK', 'FILE', 'OTHER'],
      default: 'OTHER',
    },
    addedBy: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const workspaceSchema = new Schema(
  {
    teamId: {
      type: String,
      required: [true, 'Team ID is required'],
      unique: true,
      index: true,
    },
    projectName: { type: String, default: '' },
    projectDescription: { type: String, default: '' },
    problemStatement: { type: String, default: '' },
    techStack: { type: [String], default: [] },
    githubRepositoryUrl: { type: String, default: '' },
    projectStatus: {
      type: String,
      enum: ['PLANNING', 'IN_PROGRESS', 'REVIEW', 'SUBMITTED', 'COMPLETED'],
      default: 'PLANNING',
    },
    resources: { type: [resourceSchema], default: [] },
  },
  {
    timestamps: true,
  }
);

const Workspace = model('Workspace', workspaceSchema);

export default Workspace;
