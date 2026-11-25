import Team from '../models/Team.js';

/**
 * Middleware factory that verifies the authenticated user is a member of the team.
 * @param {string} paramName - The route parameter name containing the team ID.
 * @returns {Function} Express middleware
 */
export function teamMember(paramName = 'teamId') {
  return async (req, res, next) => {
    try {
      const teamId = req.params[paramName];
      if (!teamId) {
        return res.status(400).json({
          success: false,
          message: 'Team ID is required.',
        });
      }

      const team = await Team.findById(teamId);
      if (!team) {
        return res.status(404).json({
          success: false,
          message: 'Team not found.',
        });
      }

      const isMember = team.members.some(
        (member) => member.userId === req.user.id
      );

      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. You are not a member of this team.',
        });
      }

      req.team = team;
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Middleware that checks if the authenticated user is the team leader.
 * Must be used after teamMember middleware (requires req.team).
 */
export function requireLeader(req, res, next) {
  if (!req.team) {
    return res.status(500).json({
      success: false,
      message: 'Internal error: team context missing.',
    });
  }

  if (req.team.leaderId !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only the team leader can perform this action.',
    });
  }

  next();
}
