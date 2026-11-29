import Milestone from '../models/Milestone.js';
import Task from '../models/Task.js';
import { publishWorkspaceEvent } from '../utils/workspaceEvents.js';
import { logger } from '../utils/logger.js';

/**
 * POST /workspaces/:teamId/milestones
 * Create a new milestone for the team.
 */
export async function createMilestone(req, res, next) {
  try {
    const { teamId } = req.params;
    const { title, description, dueDate, linkedTasks } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Milestone title is required.',
      });
    }

    const milestone = await Milestone.create({
      teamId,
      title,
      description,
      dueDate: dueDate || null,
      linkedTasks: linkedTasks || [],
    });

    logger.info(`Milestone created: ${milestone._id} for team ${teamId}`);

    return res.status(201).json({
      success: true,
      message: 'Milestone created successfully.',
      milestone,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /workspaces/:teamId/milestones
 * List all milestones for a team.
 */
export async function getMilestones(req, res, next) {
  try {
    const { teamId } = req.params;

    const milestones = await Milestone.find({ teamId }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      message: 'Milestones retrieved successfully.',
      milestones,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /workspaces/:teamId/milestones/:milestoneId
 * Update a milestone. Only the team leader can update.
 */
export async function updateMilestone(req, res, next) {
  try {
    const { teamId, milestoneId } = req.params;

    // Only leader can update
    if (req.team.leaderId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the team leader can update milestones.',
      });
    }

    const milestone = await Milestone.findOne({ _id: milestoneId, teamId });
    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found.',
      });
    }

    const allowedFields = ['title', 'description', 'dueDate', 'status', 'linkedTasks'];
    const previousStatus = milestone.status;

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        milestone[field] = req.body[field];
      }
    }

    await milestone.save();

    // If status changed to COMPLETED, publish event (non-blocking)
    if (milestone.status === 'COMPLETED' && previousStatus !== 'COMPLETED') {
      const recipientId = (req.team?.leaderId && req.team.leaderId.toString() !== req.user.id)
        ? req.team.leaderId.toString()
        : req.user.id;

      publishWorkspaceEvent('MILESTONE_COMPLETED', {
        teamId,
        actorId: req.user.id,
        milestoneId: milestone._id,
        recipientId,
        metadata: {
          title: milestone.title,
          teamName: req.team?.name || '',
        },
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Milestone updated successfully.',
      milestone,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /workspaces/:teamId/milestones/:milestoneId
 * Delete a milestone. Only the team leader can delete.
 */
export async function deleteMilestone(req, res, next) {
  try {
    const { teamId, milestoneId } = req.params;

    // Only leader can delete
    if (req.team.leaderId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the team leader can delete milestones.',
      });
    }

    const milestone = await Milestone.findOne({ _id: milestoneId, teamId });
    if (!milestone) {
      return res.status(404).json({
        success: false,
        message: 'Milestone not found.',
      });
    }

    await Milestone.deleteOne({ _id: milestoneId });

    return res.status(200).json({
      success: true,
      message: 'Milestone deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /workspaces/:teamId/progress
 * Calculate progress from actual Task and Milestone records.
 */
export async function getProgress(req, res, next) {
  try {
    const { teamId } = req.params;

    // Gather all tasks for the team
    const tasks = await Task.find({ teamId });

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
    const pendingTasks = totalTasks - completedTasks;

    const now = new Date();
    const overdueTasks = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'DONE'
    ).length;

    const completionPercentage =
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100 * 100) / 100
        : 0;

    // Gather milestones
    const milestones = await Milestone.find({ teamId });
    const totalMilestones = milestones.length;
    const completedMilestones = milestones.filter(
      (m) => m.status === 'COMPLETED'
    ).length;

    return res.status(200).json({
      success: true,
      message: 'Progress retrieved successfully.',
      progress: {
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        completionPercentage,
        totalMilestones,
        completedMilestones,
        milestones: {
          total: totalMilestones,
          completed: completedMilestones,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
