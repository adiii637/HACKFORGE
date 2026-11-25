import http from 'http';
import request from 'supertest';
import gatewayApp from '../api-gateway/src/app.js';
import { config } from '../api-gateway/src/config/env.js';

describe('HackForge API Gateway - Reverse Proxy & Security Suite', () => {
  let mockDownstreamServer;
  let receivedPath = '';
  let receivedHeaders = {};

  beforeAll((done) => {
    // Spin up a mock downstream service listening on port 5003 (Team Workspace Service default target)
    mockDownstreamServer = http.createServer((req, res) => {
      receivedPath = req.url;
      receivedHeaders = req.headers;

      if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            service: 'mock-downstream-team-service',
            status: 'healthy',
            forwardedPath: req.url,
          })
        );
      } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, message: 'Mock not found' }));
      }
    });

    // Extract port from config.services.teamWorkspace
    const targetUrl = new URL(config.services.teamWorkspace);
    const mockPort = parseInt(targetUrl.port || '5003', 10);

    mockDownstreamServer.listen(mockPort, () => {
      done();
    });
  });

  afterAll((done) => {
    if (mockDownstreamServer) {
      mockDownstreamServer.close(done);
    } else {
      done();
    }
  });

  test('Gateway native GET /health returns 200 with gateway status', async () => {
    const res = await request(gatewayApp).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('service', 'api-gateway');
    expect(res.body).toHaveProperty('status', 'healthy');
    expect(res.body).toHaveProperty('timestamp');
  });

  test('Gateway native GET /api/health returns 200 with gateway status', async () => {
    const res = await request(gatewayApp).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('service', 'api-gateway');
  });

  test('Gateway returns 404 for unmapped gateway route', async () => {
    const res = await request(gatewayApp).get('/non-existent-gateway-route');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body.message).toMatch(/Gateway route not found/);
  });

  test('Gateway successfully proxies /api/teams/health to downstream with correct path-rewriting', async () => {
    const res = await request(gatewayApp).get('/api/teams/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body.service).toBe('mock-downstream-team-service');

    // Verify path rewriting: /api/teams/health -> /health
    expect(receivedPath).toBe('/health');

    // Verify proxy header was injected
    expect(receivedHeaders['x-forwarded-by']).toBe('hackforge-api-gateway');
  });

  test('Gateway handles unavailable downstream service gracefully with 503', async () => {
    // Port 5005 (Notification Service) has no server running in this test
    const res = await request(gatewayApp).get('/api/notifications/health');

    expect(res.status).toBe(503);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body.message).toMatch(/Service unavailable/);
  });

  test('Consistent error response format across all failure modes', async () => {
    const res404 = await request(gatewayApp).get('/invalid-route-for-format-check');
    expect(res404.body).toHaveProperty('success', false);
    expect(typeof res404.body.message).toBe('string');

    const res503 = await request(gatewayApp).get('/api/chat/health');
    expect(res503.body).toHaveProperty('success', false);
    expect(typeof res503.body.message).toBe('string');
  });
});
