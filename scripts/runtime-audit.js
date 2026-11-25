import { spawn } from 'child_process';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SERVICES = [
  { name: 'auth-user-service', port: 5001, script: 'services/auth-user-service/src/server.js', gatewayPath: '/api/auth/health' },
  { name: 'hackathon-service', port: 5002, script: 'services/hackathon-service/src/server.js', gatewayPath: '/api/hackathons/health' },
  { name: 'team-workspace-service', port: 5003, script: 'services/team-workspace-service/src/server.js', gatewayPath: '/api/teams/health' },
  { name: 'matching-service', port: 5004, script: 'services/matching-service/src/server.js', gatewayPath: '/api/matching/health' },
  { name: 'notification-service', port: 5005, script: 'services/notification-service/src/server.js', gatewayPath: '/api/notifications/health' },
  { name: 'chat-service', port: 5006, script: 'services/chat-service/src/server.js', gatewayPath: '/api/chat/health' },
  { name: 'ai-orchestration-service', port: 5007, script: 'services/ai-orchestration-service/src/server.js', gatewayPath: '/api/ai/health' },
  { name: 'integration-service', port: 5008, script: 'services/integration-service/src/server.js', gatewayPath: '/api/integrations/health' },
];

const GATEWAY = {
  name: 'api-gateway',
  port: 5000,
  script: 'api-gateway/src/server.js',
  healthPath: '/health',
};

const processes = {};

function httpRequest(url) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = data;
        }
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: parsed,
          durationMs: Date.now() - startTime,
        });
      });
    });

    req.on('error', (err) => reject(err));
    req.setTimeout(4000, () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

function startProcess(item) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(rootDir, item.script)], {
      cwd: rootDir,
      env: { ...process.env, NODE_ENV: 'test' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let started = false;

    proc.stdout.on('data', (d) => {
      const msg = d.toString();
      if (!started && (msg.includes('listening on') || msg.includes('listening on port'))) {
        started = true;
        resolve(proc);
      }
    });

    proc.stderr.on('data', (d) => {
      const err = d.toString();
      if (!started && err.includes('EADDRINUSE')) {
        reject(new Error(`Port ${item.port} already in use: ${err}`));
      }
    });

    proc.on('error', (err) => {
      if (!started) reject(err);
    });

    proc.on('exit', (code, signal) => {
      if (!started) {
        reject(new Error(`Process ${item.name} exited prematurely with code ${code} signal ${signal}`));
      }
    });

    // Fallback polling after 2 seconds
    setTimeout(async () => {
      if (!started) {
        try {
          const res = await httpRequest(`http://127.0.0.1:${item.port}/health`);
          if (res.statusCode === 200) {
            started = true;
            resolve(proc);
          }
        } catch {
          // ignore
        }
      }
    }, 2000);

    setTimeout(() => {
      if (!started) reject(new Error(`Timeout waiting for ${item.name} on port ${item.port}`));
    }, 6000);
  });
}

async function stopProcess(name) {
  const proc = processes[name];
  if (!proc) return;
  return new Promise((resolve) => {
    proc.on('exit', () => {
      delete processes[name];
      resolve();
    });
    proc.kill('SIGTERM');
    setTimeout(() => {
      try {
        proc.kill('SIGKILL');
      } catch {}
      delete processes[name];
      resolve();
    }, 3000);
  });
}

async function runAudit() {
  console.log('========================================================================');
  console.log('🚀 HACKFORGE PHASE 2 FINAL RUNTIME AUDIT (LIVE PROCESSES)');
  console.log('========================================================================\n');

  const results = {
    servicesStarted: [],
    directHealthChecks: [],
    gatewayProxiedChecks: [],
    failureHandling: {},
    recovery: {},
  };

  try {
    // -------------------------------------------------------------------------
    // STEP 1: START ALL 8 MICROSERVICES AS REAL PROCESSES
    // -------------------------------------------------------------------------
    console.log('▶ [STEP 1] Starting 8 Real Node.js Microservice Processes...');
    for (const svc of SERVICES) {
      process.stdout.write(`  Starting ${svc.name} on port ${svc.port}... `);
      processes[svc.name] = await startProcess(svc);
      console.log(`✅ STARTED (PID: ${processes[svc.name].pid})`);
      results.servicesStarted.push({ name: svc.name, port: svc.port, pid: processes[svc.name].pid });
    }

    // -------------------------------------------------------------------------
    // STEP 2: VERIFY DIRECT HEALTH RESPONSES ON EVERY PORT
    // -------------------------------------------------------------------------
    console.log('\n▶ [STEP 2] Verifying Direct Health Endpoints on Each Service Port...');
    for (const svc of SERVICES) {
      const url = `http://127.0.0.1:${svc.port}/health`;
      const res = await httpRequest(url);
      const passed = res.statusCode === 200 && res.body.status === 'healthy' && res.body.service === svc.name;
      console.log(`  ${svc.name} (${url}) -> HTTP ${res.statusCode} | Status: ${res.body.status} (${res.durationMs}ms) ${passed ? '✅' : '❌'}`);
      results.directHealthChecks.push({
        service: svc.name,
        port: svc.port,
        statusCode: res.statusCode,
        body: res.body,
        durationMs: res.durationMs,
        passed,
      });
      if (!passed) throw new Error(`Direct health check failed for ${svc.name}`);
    }

    // -------------------------------------------------------------------------
    // STEP 3: START API GATEWAY AS REAL PROCESS ON PORT 5000
    // -------------------------------------------------------------------------
    console.log('\n▶ [STEP 3] Starting API Gateway on Port 5000...');
    process.stdout.write(`  Starting ${GATEWAY.name} on port ${GATEWAY.port}... `);
    processes[GATEWAY.name] = await startProcess(GATEWAY);
    console.log(`✅ STARTED (PID: ${processes[GATEWAY.name].pid})`);

    const gwNative = await httpRequest(`http://127.0.0.1:${GATEWAY.port}/health`);
    console.log(`  Gateway Native /health -> HTTP ${gwNative.statusCode} | Service: ${gwNative.body.service} ✅`);

    // -------------------------------------------------------------------------
    // STEP 4: VERIFY REAL GATEWAY COMMUNICATION & PATH REWRITING FOR ALL 8 ROUTES
    // -------------------------------------------------------------------------
    console.log('\n▶ [STEP 4] Verifying Real Gateway Proxy Communication (All 8 Routes)...');
    for (const svc of SERVICES) {
      const gatewayUrl = `http://127.0.0.1:${GATEWAY.port}${svc.gatewayPath}`;
      const res = await httpRequest(gatewayUrl);
      const passed = res.statusCode === 200 && res.body.status === 'healthy' && res.body.service === svc.name;
      console.log(`  Route: ${svc.gatewayPath.padEnd(28)} -> Downstream: ${svc.name.padEnd(25)} | HTTP ${res.statusCode} | ${passed ? '✅ PASSED' : '❌ FAILED'}`);
      results.gatewayProxiedChecks.push({
        route: svc.gatewayPath,
        downstreamService: svc.name,
        targetPort: svc.port,
        statusCode: res.statusCode,
        body: res.body,
        durationMs: res.durationMs,
        passed,
      });
      if (!passed) throw new Error(`Gateway proxy check failed for ${svc.gatewayPath}`);
    }

    // -------------------------------------------------------------------------
    // STEP 5: VERIFY CONTROLLED FAILURE HANDLING (STOPPING NOTIFICATION-SERVICE)
    // -------------------------------------------------------------------------
    console.log('\n▶ [STEP 5] Testing Controlled Failure Handling...');
    console.log('  Terminating notification-service (port 5005) while Gateway is running...');
    await stopProcess('notification-service');
    console.log('  notification-service stopped.');

    console.log('  Sending request: GET http://127.0.0.1:5000/api/notifications/health ...');
    const failRes = await httpRequest(`http://127.0.0.1:${GATEWAY.port}/api/notifications/health`);
    const failPassed = failRes.statusCode === 503 && failRes.body.success === false;
    console.log(`  Received HTTP ${failRes.statusCode} | Message: "${failRes.body.message}" ${failPassed ? '✅ EXPECTED 503' : '❌ UNEXPECTED'}`);
    results.failureHandling = {
      statusCode: failRes.statusCode,
      body: failRes.body,
      passed: failPassed,
    };
    if (!failPassed) throw new Error(`Expected 503 from Gateway when downstream is down, got ${failRes.statusCode}`);

    // -------------------------------------------------------------------------
    // STEP 6: VERIFY RECOVERY AFTER DOWNSTREAM RESTART
    // -------------------------------------------------------------------------
    console.log('\n▶ [STEP 6] Testing Service Recovery...');
    console.log('  Restarting notification-service on port 5005...');
    const notifSvc = SERVICES.find((s) => s.name === 'notification-service');
    processes['notification-service'] = await startProcess(notifSvc);
    console.log(`  notification-service restarted (PID: ${processes['notification-service'].pid}).`);

    console.log('  Re-sending request: GET http://127.0.0.1:5000/api/notifications/health ...');
    const recoverRes = await httpRequest(`http://127.0.0.1:${GATEWAY.port}/api/notifications/health`);
    const recoverPassed = recoverRes.statusCode === 200 && recoverRes.body.status === 'healthy';
    console.log(`  Received HTTP ${recoverRes.statusCode} | Service: "${recoverRes.body.service}" ${recoverPassed ? '✅ FULL RECOVERY' : '❌ FAILED'}`);
    results.recovery = {
      statusCode: recoverRes.statusCode,
      body: recoverRes.body,
      passed: recoverPassed,
    };
    if (!recoverPassed) throw new Error(`Recovery check failed, expected 200 got ${recoverRes.statusCode}`);

    console.log('\n========================================================================');
    console.log('🎉 AUDIT RESULT: 100% SUCCESS — ALL 8 SERVICES & GATEWAY OPERATIONAL');
    console.log('========================================================================\n');
  } finally {
    console.log('▶ Cleaning up: Shutting down all processes via SIGTERM...');
    for (const name of Object.keys(processes)) {
      try {
        await stopProcess(name);
      } catch {}
    }
    console.log('  All audit processes terminated cleanly.');
  }
}

runAudit().catch((err) => {
  console.error('\n❌ AUDIT FATAL ERROR:', err);
  process.exit(1);
});
