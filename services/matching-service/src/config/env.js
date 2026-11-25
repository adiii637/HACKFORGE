import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  serviceName: 'matching-service',
  port: parseInt(process.env.MATCHING_PORT || process.env.PORT || '5004', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  mongoUri:
    process.env.MATCHING_DB_URI ||
    'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_matching?authSource=admin',

  // Downstream microservice URLs (API-only data access, zero shared DBs)
  authUserServiceUrl: process.env.AUTH_USER_SERVICE_URL || 'http://localhost:5001',
  hackathonServiceUrl: process.env.HACKATHON_SERVICE_URL || 'http://localhost:5002',
  teamWorkspaceServiceUrl:
    process.env.TEAM_WORKSPACE_SERVICE_URL ||
    process.env.TEAM_SERVICE_URL ||
    'http://localhost:5003',
  integrationServiceUrl:
    process.env.INTEGRATION_SERVICE_URL ||
    'http://localhost:5008',

  // Redis configuration (graceful fallback if unavailable)
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || 'hackforge_redis_pass',
    enabled: process.env.REDIS_ENABLED !== 'false',
    recommendationsTtl: parseInt(process.env.MATCHING_CACHE_TTL || '120', 10),
    compatibilityTtl: parseInt(process.env.COMPATIBILITY_CACHE_TTL || '180', 10),
  },

  // JWT settings (must match auth-user-service and api-gateway)
  jwtAccessSecret:
    process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production_min_32_chars',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',

  // Configurable matching algorithm weights (must sum to 100)
  weights: {
    skills: parseFloat(process.env.MATCH_WEIGHT_SKILLS || '43.75'),
    role: parseFloat(process.env.MATCH_WEIGHT_ROLE || '25'),
    experience: parseFloat(process.env.MATCH_WEIGHT_EXPERIENCE || '12.5'),
    availability: parseFloat(process.env.MATCH_WEIGHT_AVAILABILITY || '12.5'),
    domain: parseFloat(process.env.MATCH_WEIGHT_DOMAIN || '6.25'),
  },
};
