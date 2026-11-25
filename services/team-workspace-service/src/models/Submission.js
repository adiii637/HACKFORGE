import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const submissionSchema = new Schema(
  {
    teamId: {
      type: String,
      required: [true, 'Team ID is required'],
      unique: true,
      index: true,
    },
    projectTitle: { type: String, default: '' },
    projectDescription: { type: String, default: '' },
    repositoryUrl: { type: String, default: '' },
    demoVideoUrl: { type: String, default: '' },
    presentationUrl: { type: String, default: '' },
    deployedUrl: { type: String, default: '' },
    techStack: { type: [String], default: [] },
    screenshots: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REVISION_REQUESTED'],
      default: 'DRAFT',
    },
    submittedAt: { type: Date, default: null },
    submittedBy: { type: String, default: null },
    feedback: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

const Submission = model('Submission', submissionSchema);

export default Submission;
