import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  serviceName: 'ai-orchestration-service',
  port: parseInt(process.env.AI_ORCHESTRATION_PORT || process.env.PORT || '5007', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Gemini / AI Configuration
  geminiApiKey:
    process.env.GEMINI_API_KEY ||
    process.env.AI_PROVIDER_API_KEY ||
    '',
  geminiModel: process.env.AI_MODEL_NAME || 'gemini-1.5-flash',

  // Downstream service targets
  teamWorkspaceServiceUrl:
    process.env.TEAM_WORKSPACE_SERVICE_URL ||
    process.env.TEAM_SERVICE_URL ||
    'http://localhost:5003',
  hackathonServiceUrl:
    process.env.HACKATHON_SERVICE_URL ||
    'http://localhost:5002',

  // JWT configuration
  jwtAccessSecret:
    process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production_min_32_chars',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',
};
