import Task from '../models/Task.js';
import { publishWorkspaceEvent } from '../utils/workspaceEvents.js';
import { logger } from '../utils/logger.js';

/**
 * POST /workspaces/:teamId/tasks
 * Create a new task for the team.
 */
export async function createTask(req, res, next) {
  try {
    const { teamId } = req.params;
    const { title, description, assignedTo, status, priority, dueDate, tags, position } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Task title is required.',
      });
    }

    // Validate assignedTo is a team member if provided
    if (assignedTo) {
      const isMember = req.team.members.some(
        (member) => member.userId === assignedTo
      );
      if (!isMember) {
        return res.status(400).json({
          success: false,
          message: 'Assigned user is not a member of this team.',
        });
      }
    }

    const task = await Task.create({
      teamId,
      title,
      description,
      assignedTo: assignedTo || null,
      createdBy: req.user.id,
      status,
      priority,
      dueDate: dueDate || null,
      tags: tags || [],
      position: position || 0,
    });

    const recipientId = (task.assignedTo && task.assignedTo.toString() !== req.user.id)
      ? task.assignedTo.toString()
      : (req.team?.leaderId?.toString() || req.user.id);

    // Non-blocking Kafka event — don't re-throw
    publishWorkspaceEvent('TASK_CREATED', {
      teamId,
      actorId: req.user.id,
      taskId: task._id,
      recipientId,
      metadata: {
        title: task.title,
        assignedTo: task.assignedTo,
        teamName: req.team?.name || '',
      },
    }).catch(() => {});

    logger.info(`Task created: ${task._id} for team ${teamId}`);

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /workspaces/:teamId/tasks
 * List tasks for a team with optional filters.
 */
export async function getTasks(req, res, next) {
  try {
    const { teamId } = req.params;
    const { status, priority, assignedTo } = req.query;

    const filter = { teamId };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    const tasks = await Task.find(filter).sort({ position: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      message: 'Tasks retrieved successfully.',
      tasks,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /workspaces/:teamId/tasks/:taskId
 * Get a single task by ID.
 */
export async function getTaskById(req, res, next) {
  try {
    const { teamId, taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, teamId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Task retrieved successfully.',
      task,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /workspaces/:teamId/tasks/:taskId
 * Update a task. If assignedTo changes, validate new user is a member.
 */
export async function updateTask(req, res, next) {
  try {
    const { teamId, taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, teamId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'assignedTo',
      'status',
      'priority',
      'dueDate',
      'tags',
      'position',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // If assignedTo is being changed, validate new user is a member
    if (updates.assignedTo !== undefined && updates.assignedTo !== null) {
      const isMember = req.team.members.some(
        (member) => member.userId === updates.assignedTo
      );
      if (!isMember) {
        return res.status(400).json({
          success: false,
          message: 'Assigned user is not a member of this team.',
        });
      }
    }

    Object.assign(task, updates);
    await task.save();

    const recipientId = (task.assignedTo && task.assignedTo.toString() !== req.user.id)
      ? task.assignedTo.toString()
      : (req.team?.leaderId?.toString() || req.user.id);

    // Non-blocking Kafka event
    publishWorkspaceEvent('TASK_UPDATED', {
      teamId,
      actorId: req.user.id,
      taskId: task._id,
      recipientId,
      metadata: {
        title: task.title,
        updatedFields: Object.keys(updates),
        teamName: req.team?.name || '',
      },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /workspaces/:teamId/tasks/:taskId
 * Delete a task. Only the creator or team leader can delete.
 */
export async function deleteTask(req, res, next) {
  try {
    const { teamId, taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, teamId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const isCreator = task.createdBy === req.user.id;
    const isLeader = req.team.leaderId === req.user.id;

    if (!isCreator && !isLeader) {
      return res.status(403).json({
        success: false,
        message:
          'Access denied. Only the task creator or team leader can delete this task.',
      });
    }

    await Task.deleteOne({ _id: taskId });

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /workspaces/:teamId/tasks/:taskId/status
 * Dedicated endpoint for Kanban drag — only accepts {status, position}.
 */
export async function updateTaskStatus(req, res, next) {
  try {
    const { teamId, taskId } = req.params;
    const { status, position } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required.',
      });
    }

    const validStatuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const task = await Task.findOne({ _id: taskId, teamId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const previousStatus = task.status;
    task.status = status;
    if (position !== undefined) {
      task.position = position;
    }
    await task.save();

    const recipientId = (task.assignedTo && task.assignedTo.toString() !== req.user.id)
      ? task.assignedTo.toString()
      : (req.team?.leaderId?.toString() || req.user.id);

    // Non-blocking Kafka event
    publishWorkspaceEvent('TASK_STATUS_CHANGED', {
      teamId,
      actorId: req.user.id,
      taskId: task._id,
      recipientId,
      metadata: {
        title: task.title,
        previousStatus,
        newStatus: status,
        teamName: req.team?.name || '',
      },
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Task status updated successfully.',
      task,
    });
  } catch (err) {
    next(err);
  }
}
