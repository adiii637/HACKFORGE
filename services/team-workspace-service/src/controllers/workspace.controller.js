import Workspace from '../models/Workspace.js';
import { publishWorkspaceEvent } from '../utils/workspaceEvents.js';
import { logger } from '../utils/logger.js';

/**
 * GET /workspaces/:teamId
 * Retrieve workspace for a team. Auto-creates one if it doesn't exist (lazy init).
 */
export async function getWorkspace(req, res, next) {
  try {
    const { teamId } = req.params;

    let workspace = await Workspace.findOne({ teamId });
    if (!workspace) {
      workspace = await Workspace.create({ teamId });
      logger.info(`Workspace auto-created for team ${teamId}`);
    }

    return res.status(200).json({
      success: true,
      message: 'Workspace retrieved successfully.',
      workspace,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /workspaces/:teamId
 * Update workspace fields. Only the team leader can update.
 */
export async function updateWorkspace(req, res, next) {
  try {
    const { teamId } = req.params;

    const allowedFields = [
      'projectName',
      'projectDescription',
      'problemStatement',
      'techStack',
      'githubRepositoryUrl',
      'projectStatus',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    let workspace = await Workspace.findOne({ teamId });
    if (!workspace) {
      workspace = await Workspace.create({ teamId, ...updates });
    } else {
      Object.assign(workspace, updates);
      await workspace.save();
    }

    // Non-blocking Kafka event
    publishWorkspaceEvent('WORKSPACE_UPDATED', {
      teamId,
      actorId: req.user.id,
      metadata: { updatedFields: Object.keys(updates) },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Workspace updated successfully.',
      workspace,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /workspaces/:teamId/resources
 * Add a resource to the workspace.
 */
export async function addResource(req, res, next) {
  try {
    const { teamId } = req.params;
    const name = req.body.name || req.body.title;
    const { url, type } = req.body;

    if (!name || !url) {
      return res.status(400).json({
        success: false,
        message: 'Resource name and url are required.',
      });
    }

    let workspace = await Workspace.findOne({ teamId });
    if (!workspace) {
      workspace = await Workspace.create({ teamId });
    }

    const resource = {
      name,
      title: name,
      url,
      type: type || 'OTHER',
      addedBy: req.user.id,
      addedAt: new Date(),
    };

    workspace.resources.push(resource);
    await workspace.save();

    return res.status(201).json({
      success: true,
      message: 'Resource added successfully.',
      resource: workspace.resources[workspace.resources.length - 1],
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /workspaces/:teamId/resources
 * Retrieve all resources for a workspace.
 */
export async function getResources(req, res, next) {
  try {
    const { teamId } = req.params;

    const workspace = await Workspace.findOne({ teamId });
    if (!workspace) {
      return res.status(200).json({
        success: true,
        message: 'No workspace found. Returning empty resources.',
        resources: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Resources retrieved successfully.',
      resources: workspace.resources,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /workspaces/:teamId/resources/:resourceId
 * Remove a resource. Only the resource creator or team leader can delete.
 */
export async function deleteResource(req, res, next) {
  try {
    const { teamId, resourceId } = req.params;

    const workspace = await Workspace.findOne({ teamId });
    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found.',
      });
    }

    const resource = workspace.resources.id(resourceId);
    if (!resource) {
      return res.status(404).json({
        success: false,
        message: 'Resource not found.',
      });
    }

    // Only the resource creator or team leader can delete
    const isCreator = resource.addedBy === req.user.id;
    const isLeader = req.team.leaderId === req.user.id;

    if (!isCreator && !isLeader) {
      return res.status(403).json({
        success: false,
        message:
          'Access denied. Only the resource creator or team leader can delete this resource.',
      });
    }

    workspace.resources.pull({ _id: resourceId });
    await workspace.save();

    return res.status(200).json({
      success: true,
      message: 'Resource deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}
