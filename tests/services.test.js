import request from 'supertest';
import authApp from '../services/auth-user-service/src/app.js';
import hackathonApp from '../services/hackathon-service/src/app.js';
import teamApp from '../services/team-workspace-service/src/app.js';
import matchingApp from '../services/matching-service/src/app.js';
import notificationApp from '../services/notification-service/src/app.js';
import chatApp from '../services/chat-service/src/app.js';
import aiApp from '../services/ai-orchestration-service/src/app.js';
import integrationApp from '../services/integration-service/src/app.js';

describe('HackForge 8 Business Microservices - Health & Error Handling Suite', () => {
  const serviceSuites = [
    { name: 'auth-user-service', app: authApp },
    { name: 'hackathon-service', app: hackathonApp },
    { name: 'team-workspace-service', app: teamApp },
    { name: 'matching-service', app: matchingApp },
    { name: 'notification-service', app: notificationApp },
    { name: 'chat-service', app: chatApp },
    { name: 'ai-orchestration-service', app: aiApp },
    { name: 'integration-service', app: integrationApp },
  ];

  for (const { name, app } of serviceSuites) {
    describe(`Service: ${name}`, () => {
      test('GET /health returns 200 with standardized health JSON', async () => {
        const res = await request(app).get('/health');

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('success', true);
        expect(res.body).toHaveProperty('service', name);
        expect(res.body).toHaveProperty('status', 'healthy');
        expect(res.body).toHaveProperty('timestamp');
        expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
      });

      test('GET /non-existent-route returns 404 with standardized error JSON', async () => {
        const res = await request(app).get('/non-existent-route');

        expect(res.status).toBe(404);
        expect(res.body).toHaveProperty('success', false);
        expect(res.body.message).toMatch(/Route not found/);
      });
    });
  }
});
