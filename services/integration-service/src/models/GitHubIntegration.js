import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const repositorySchema = new Schema(
  {
    repoId: { type: String, required: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    description: { type: String, default: '' },
    htmlUrl: { type: String, default: '' },
    primaryLanguage: { type: String, default: '' },
    languages: [{ type: String }],
    starsCount: { type: Number, default: 0 },
    forksCount: { type: Number, default: 0 },
    isPrivate: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const gitHubIntegrationSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    githubUserId: { type: String, default: '' },
    githubUsername: { type: String, default: '' },
    // Stored securely, never returned in API responses
    accessToken: { type: String, default: '', select: false },
    isRealOAuth: { type: Boolean, default: false },
    scope: { type: String, default: 'read:user,repo' },
    isConnected: { type: Boolean, default: true, index: true },
    profileUrl: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    publicReposCount: { type: Number, default: 0 },
    repositories: { type: [repositorySchema], default: [] },
    verifiedSkills: [{ type: String }],
    activitySummary: {
      recentCommits: { type: Number, default: 0 },
      pullRequestsCount: { type: Number, default: 0 },
      codeReviewsCount: { type: Number, default: 0 },
      topLanguages: [{ type: String }],
      lastActive: { type: Date, default: Date.now },
    },
    connectedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const GitHubIntegration = model('GitHubIntegration', gitHubIntegrationSchema);

export default GitHubIntegration;
