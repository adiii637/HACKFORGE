import { config } from '../config/env.js';
import {
  analyzeProblemStatement,
  generateProjectPlan,
  generateArchitecture as generateArchService,
} from '../services/aiGenerator.js';
import { logger } from '../utils/logger.js';

/**
 * POST /analyze-problem
 */
export async function analyzeProblem(req, res, next) {
  try {
    const { problemStatement, constraints, hackathonId } = req.body;

    if (!problemStatement || typeof problemStatement !== 'string' || !problemStatement.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Problem statement is required and must be a non-empty string.',
      });
    }

    const analysis = await analyzeProblemStatement({
      problemStatement: problemStatement.trim(),
      constraints: constraints ? String(constraints).trim() : '',
      hackathonId: hackathonId || null,
    });

    return res.status(200).json({
      success: true,
      message: 'Problem statement analyzed successfully.',
      analysis,
    });
  } catch (err) {
    logger.error(`Error analyzing problem: ${err.message}`);
    next(err);
  }
}

/**
 * POST /generate-project-plan
 */
export async function createProjectPlan(req, res, next) {
  try {
    const { teamId, projectDescription, techStack, deadline } = req.body;

    if (!teamId) {
      return res.status(400).json({
        success: false,
        message: 'teamId is required.',
      });
    }

    if (!projectDescription || typeof projectDescription !== 'string' || !projectDescription.trim()) {
      return res.status(400).json({
        success: false,
        message: 'projectDescription is required.',
      });
    }

    // Optional: fetch team details from team-workspace-service to get team members
    let teamMembers = [];
    try {
      const authHeader = req.headers.authorization;
      const teamRes = await fetch(`${config.teamWorkspaceServiceUrl}/teams/${teamId}`, {
        headers: authHeader ? { Authorization: authHeader } : {},
        signal: AbortSignal.timeout(3000),
      });
      if (teamRes.ok) {
        const teamData = await teamRes.json();
        teamMembers = teamData.team?.members || [];
      }
    } catch {
      // Graceful degradation: continue with empty members
    }

    const plan = await generateProjectPlan({
      teamId,
      projectDescription: projectDescription.trim(),
      techStack: techStack || [],
      deadline: deadline || null,
      teamMembers,
    });

    return res.status(200).json({
      success: true,
      message: 'Project plan generated successfully. Requires review and approval before workspace persistence.',
      plan,
    });
  } catch (err) {
    logger.error(`Error generating project plan: ${err.message}`);
    next(err);
  }
}

/**
 * POST /apply-project-plan
 * Allows the team leader to approve and apply generated milestones and tasks
 * into the Team Workspace Service via official workspace APIs.
 */
export async function applyProjectPlan(req, res, next) {
  try {
    const { teamId, milestones, tasks } = req.body;
    const authHeader = req.headers.authorization;

    if (!teamId) {
      return res.status(400).json({ success: false, message: 'teamId is required.' });
    }

    if (!Array.isArray(milestones) && !Array.isArray(tasks)) {
      return res.status(400).json({
        success: false,
        message: 'At least one of milestones or tasks array is required to apply plan.',
      });
    }

    const createdMilestones = [];
    const createdTasks = [];
    const errors = [];

    // 1. Persist approved milestones via Team Workspace Service API
    if (Array.isArray(milestones)) {
      for (const m of milestones) {
        try {
          const resp = await fetch(`${config.teamWorkspaceServiceUrl}/workspaces/${teamId}/milestones`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: authHeader,
            },
            body: JSON.stringify({
              title: m.title,
              description: m.description || '',
              dueDate: m.dueDate || null,
            }),
          });
          const data = await resp.json();
          if (resp.ok && data.success) {
            createdMilestones.push(data.milestone);
          } else {
            errors.push(data.message || `Failed to create milestone "${m.title}"`);
          }
        } catch (e) {
          errors.push(`Error calling workspace milestone API: ${e.message}`);
        }
      }
    }

    // 2. Persist approved tasks via Team Workspace Service API
    if (Array.isArray(tasks)) {
      for (const t of tasks) {
        try {
          const resp = await fetch(`${config.teamWorkspaceServiceUrl}/workspaces/${teamId}/tasks`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: authHeader,
            },
            body: JSON.stringify({
              title: t.title,
              description: t.description || '',
              priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(t.priority) ? t.priority : 'MEDIUM',
              status: 'TODO',
            }),
          });
          const data = await resp.json();
          if (resp.ok && data.success) {
            createdTasks.push(data.task);
          } else {
            errors.push(data.message || `Failed to create task "${t.title}"`);
          }
        } catch (e) {
          errors.push(`Error calling workspace task API: ${e.message}`);
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Approved project plan applied successfully to team workspace.',
      applied: {
        teamId,
        milestonesCreated: createdMilestones.length,
        tasksCreated: createdTasks.length,
        milestones: createdMilestones,
        tasks: createdTasks,
        errors: errors.length > 0 ? errors : undefined,
      },
    });
  } catch (err) {
    logger.error(`Error applying project plan: ${err.message}`);
    next(err);
  }
}

/**
 * POST /generate-architecture
 */
export async function generateArchitecture(req, res, next) {
  try {
    const { projectName, problemStatement, techStack } = req.body;

    const architecture = await generateArchService({
      projectName: projectName || 'HackForge Solution',
      problemStatement: problemStatement || '',
      techStack: techStack || [],
    });

    return res.status(200).json({
      success: true,
      message: 'System architecture generated successfully.',
      architecture,
    });
  } catch (err) {
    logger.error(`Error generating architecture: ${err.message}`);
    next(err);
  }
}

import {
  generateAbstract as genAbstractService,
  generateReadme as genReadmeService,
  generateDocs as genDocsService,
  generatePresentation as genPresentationService,
  generateDemoScript as genDemoScriptService,
} from '../services/aiGenerator.js';

export async function generateAbstract(req, res, next) {
  try {
    const { projectDescription, techStack, context } = req.body;
    const content = await genAbstractService({ projectDescription, techStack, context });
    return res.status(200).json({ success: true, content });
  } catch (err) {
    next(err);
  }
}

export async function generateReadme(req, res, next) {
  try {
    const { projectDescription, techStack, context } = req.body;
    const content = await genReadmeService({ projectDescription, techStack, context });
    return res.status(200).json({ success: true, content });
  } catch (err) {
    next(err);
  }
}

export async function generateDocs(req, res, next) {
  try {
    const { projectDescription, techStack, context } = req.body;
    const content = await genDocsService({ projectDescription, techStack, context });
    return res.status(200).json({ success: true, content });
  } catch (err) {
    next(err);
  }
}

export async function generatePresentation(req, res, next) {
  try {
    const { projectDescription, techStack, context } = req.body;
    const content = await genPresentationService({ projectDescription, techStack, context });
    return res.status(200).json({ success: true, content });
  } catch (err) {
    next(err);
  }
}

export async function generateDemoScript(req, res, next) {
  try {
    const { projectDescription, techStack, context } = req.body;
    const content = await genDemoScriptService({ projectDescription, techStack, context });
    return res.status(200).json({ success: true, content });
  } catch (err) {
    next(err);
  }
}
