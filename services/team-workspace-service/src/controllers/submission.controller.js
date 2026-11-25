import Submission from '../models/Submission.js';
import Workspace from '../models/Workspace.js';
import { logger } from '../utils/logger.js';

/**
 * GET /workspaces/:teamId/submission
 */
export async function getSubmission(req, res, next) {
  try {
    const { teamId } = req.params;

    let submission = await Submission.findOne({ teamId });
    if (!submission) {
      // Create default draft from existing workspace
      const workspace = await Workspace.findOne({ teamId });
      submission = await Submission.create({
        teamId,
        projectTitle: workspace?.projectName || '',
        projectDescription: workspace?.projectDescription || '',
        repositoryUrl: workspace?.githubRepositoryUrl || '',
        techStack: workspace?.techStack || [],
        status: 'DRAFT',
      });
    }

    return res.status(200).json({
      success: true,
      submission,
    });
  } catch (err) {
    logger.error(`Error fetching submission: ${err.message}`);
    next(err);
  }
}

/**
 * PATCH /workspaces/:teamId/submission
 */
export async function updateSubmission(req, res, next) {
  try {
    const { teamId } = req.params;
    const updates = req.body;

    // Disallow overriding teamId or submission status directly via update
    delete updates.teamId;
    delete updates.status;

    let submission = await Submission.findOneAndUpdate(
      { teamId },
      { $set: updates },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Submission deliverables draft updated successfully.',
      submission,
    });
  } catch (err) {
    logger.error(`Error updating submission: ${err.message}`);
    next(err);
  }
}

/**
 * POST /workspaces/:teamId/submission/submit
 */
export async function finalizeSubmission(req, res, next) {
  try {
    const { teamId } = req.params;
    const userId = req.user?.id || req.headers['x-user-id'];

    let submission = await Submission.findOne({ teamId });
    if (!submission) {
      submission = await Submission.create({ teamId });
    }

    submission.status = 'SUBMITTED';
    submission.submittedAt = new Date();
    submission.submittedBy = userId;
    await submission.save();

    // Also reflect status on Workspace
    await Workspace.findOneAndUpdate(
      { teamId },
      { $set: { projectStatus: 'SUBMITTED' } }
    );

    return res.status(200).json({
      success: true,
      message: 'Project officially submitted for hackathon evaluation!',
      submission,
    });
  } catch (err) {
    logger.error(`Error finalizing submission: ${err.message}`);
    next(err);
  }
}
