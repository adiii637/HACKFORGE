import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  serviceName: 'api-gateway',
  port: parseInt(process.env.GATEWAY_PORT || process.env.PORT || '5000', 10),
  host: process.env.GATEWAY_HOST || process.env.HOST || '127.0.0.1',
  nodeEnv: process.env.NODE_ENV || 'development',

  // JWT verification key — must match JWT_SECRET used by auth-user-service
  jwtAccessSecret: process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production-must-be-32-chars',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',

  services: {
    authUser: process.env.AUTH_USER_SERVICE_URL || 'http://localhost:5001',
    hackathon: process.env.HACKATHON_SERVICE_URL || 'http://localhost:5002',
    teamWorkspace: process.env.TEAM_WORKSPACE_SERVICE_URL || process.env.TEAM_SERVICE_URL || 'http://localhost:5003',
    matching: process.env.MATCHING_SERVICE_URL || 'http://localhost:5004',
    notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5005',
    chat: process.env.CHAT_SERVICE_URL || 'http://localhost:5006',
    aiOrchestration: process.env.AI_ORCHESTRATION_SERVICE_URL || 'http://localhost:5007',
    integration: process.env.INTEGRATION_SERVICE_URL || 'http://localhost:5008',
  },
};
