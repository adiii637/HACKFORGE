import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  serviceName: 'integration-service',
  port: parseInt(process.env.INTEGRATION_PORT || process.env.PORT || '5008', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  mongoUri:
    process.env.INTEGRATION_DB_URI ||
    'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_integration?authSource=admin',

  // GitHub OAuth settings
  githubClientId: process.env.GITHUB_CLIENT_ID || '',
  githubClientSecret: process.env.GITHUB_CLIENT_SECRET || '',
  githubCallbackUrl:
    process.env.GITHUB_CALLBACK_URL ||
    'http://localhost:5000/api/integrations/github/callback',

  // JWT settings
  jwtAccessSecret:
    process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production_min_32_chars',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',
};
