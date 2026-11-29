import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

export const config = {
  serviceName: "chat-service",
  port: parseInt(process.env.CHAT_PORT || process.env.PORT || "5006", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.CHAT_DB_URI || 'mongodb://hackforge_admin:hackforge_secret_pass@localhost:27018/hackforge_chat?authSource=admin',
  jwtAccessSecret: process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production_min_32_chars',
  jwtIssuer: process.env.JWT_ISSUER || 'hackforge-auth-service',
  jwtAudience: process.env.JWT_AUDIENCE || 'hackforge-platform',
  teamServiceUrl: process.env.TEAM_WORKSPACE_SERVICE_URL || process.env.TEAM_SERVICE_URL || 'http://localhost:5003',
  matchingServiceUrl: process.env.MATCHING_SERVICE_URL || 'http://localhost:5004',
};
