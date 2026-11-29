import { Router } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * Factory to create a reverse proxy middleware with standardized path rewriting,
 * timeouts, and error handling.
 */
const createServiceProxy = (targetUrl, pathPrefix, serviceName, customPathRewrite = null) => {
  return createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: customPathRewrite || {
      [`^${pathPrefix}`]: '',
    },
    timeout: 30000,
    proxyTimeout: 30000,
    on: {
      proxyReq: (proxyReq, req, res) => {
        proxyReq.setHeader('x-forwarded-by', 'hackforge-api-gateway');
      },
      error: (err, req, res) => {
        logger.error(`Proxy forwarding error to ${serviceName} (${targetUrl}): ${err.message}`);
        if (!res.headersSent) {
          if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
            res.status(503).json({
              success: false,
              message: `Service unavailable: ${serviceName} could not be reached`,
            });
          } else if (err.code === 'ETIMEDOUT' || err.code === 'ESOCKETTIMEDOUT') {
            res.status(504).json({
              success: false,
              message: `Gateway timeout: ${serviceName} did not respond in time`,
            });
          } else {
            res.status(503).json({
              success: false,
              message: `Service error: Unable to communicate with ${serviceName}`,
            });
          }
        }
      },
    },
  });
};

// 1. Auth & User Service (preserve /auth and /users prefixes, except /health)
router.use(
  '/api/auth',
  createServiceProxy(config.services.authUser, '/api/auth', 'auth-user-service', (p) =>
    p.endsWith('/health') ? '/health' : `/auth${p === '/' ? '' : p}`
  )
);
router.use(
  '/api/users',
  createServiceProxy(config.services.authUser, '/api/users', 'auth-user-service', (p) =>
    p.endsWith('/health') ? '/health' : `/users${p === '/' ? '' : p}`
  )
);

// 2. Hackathon Service
router.use('/api/hackathons', createServiceProxy(config.services.hackathon, '/api/hackathons', 'hackathon-service'));

// 3. Team & Workspace Service
router.use('/api/teams', createServiceProxy(config.services.teamWorkspace, '/api/teams', 'team-workspace-service'));
router.use(
  '/api/workspaces',
  createServiceProxy(config.services.teamWorkspace, '/api/workspaces', 'team-workspace-service', (p) =>
    p.endsWith('/health') ? '/health' : `/workspaces${p === '/' ? '' : p}`
  )
);

// 4. Matching Service
router.use('/api/matching', createServiceProxy(config.services.matching, '/api/matching', 'matching-service'));

// 5. Notification Service
router.use('/api/notifications', createServiceProxy(config.services.notification, '/api/notifications', 'notification-service'));

// 6. Chat Service
router.use('/api/chat', createServiceProxy(config.services.chat, '/api/chat', 'chat-service'));

// 7. AI Orchestration Service
router.use('/api/ai', createServiceProxy(config.services.aiOrchestration, '/api/ai', 'ai-orchestration-service'));

// 8. Integration Service
router.use('/api/integrations', createServiceProxy(config.services.integration, '/api/integrations', 'integration-service'));

export default router;
