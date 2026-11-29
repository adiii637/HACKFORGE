import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const logDir = '/tmp/hackforge-logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const SERVICES = [
  { name: 'auth-user-service', dir: 'services/auth-user-service', port: 5001 },
  { name: 'hackathon-service', dir: 'services/hackathon-service', port: 5002 },
  { name: 'team-workspace-service', dir: 'services/team-workspace-service', port: 5003 },
  { name: 'matching-service', dir: 'services/matching-service', port: 5004 },
  { name: 'notification-service', dir: 'services/notification-service', port: 5005 },
  { name: 'chat-service', dir: 'services/chat-service', port: 5006 },
  { name: 'ai-orchestration-service', dir: 'services/ai-orchestration-service', port: 5007 },
  { name: 'integration-service', dir: 'services/integration-service', port: 5008 },
  { name: 'api-gateway', dir: 'api-gateway', port: 5000 },
];

const children = new Map();

function killPortProcesses() {
  for (const svc of SERVICES) {
    try {
      const out = execSync(`lsof -ti :${svc.port} 2>/dev/null`, { encoding: 'utf8' }).trim();
      if (out) {
        const pids = out.split('\n').map(p => p.trim()).filter(Boolean);
        for (const pid of pids) {
          try {
            // Check process name, don't kill ControlCenter
            const pName = execSync(`ps -p ${pid} -o comm= 2>/dev/null`, { encoding: 'utf8' }).trim();
            if (pName.toLowerCase().includes('controlcenter')) {
              continue;
            }
            process.kill(Number(pid), 'SIGKILL');
          } catch {}
        }
      }
    } catch {}
  }
}

function startService(svc) {
  const logStream = fs.createWriteStream(path.join(logDir, `${svc.name}.log`), { flags: 'a' });
  const child = spawn('node', ['src/server.js'], {
    cwd: path.join(rootDir, svc.dir),
    env: { ...process.env, NODE_ENV: 'development' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.pipe(logStream);
  child.stderr.pipe(logStream);

  child.on('exit', (code, signal) => {
    console.log(`[MONITOR] ${svc.name} exited with code ${code} signal ${signal}`);
    children.delete(svc.name);
  });

  children.set(svc.name, { svc, child });
  console.log(`[MONITOR] Spawned ${svc.name} (PID: ${child.pid}) on port ${svc.port}`);
}

function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/health`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForAllHealthy(maxRetries = 30) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    let allUp = true;
    const statuses = await Promise.all(
      SERVICES.map(async (svc) => {
        const up = await checkHealth(svc.port);
        if (!up) allUp = false;
        return { name: svc.name, port: svc.port, up };
      })
    );

    if (allUp) {
      console.log('\n🎉 ALL 9 SERVICES ARE HEALTHY AND ONLINE!\n');
      for (const s of statuses) {
        console.log(`  ✅ ${s.name.padEnd(26)} : http://127.0.0.1:${s.port}/health`);
      }
      return true;
    }

    if (attempt % 5 === 0 || attempt === maxRetries) {
      console.log(`[ATTEMPT ${attempt}/${maxRetries}] Waiting for services...`);
      for (const s of statuses) {
        console.log(`   ${s.up ? '✅' : '⏳'} ${s.name} (${s.port})`);
      }
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
}

// Cleanup handler
function shutdown() {
  console.log('\n[MONITOR] Shutting down all managed services...');
  for (const [name, { child }] of children.entries()) {
    try {
      child.kill('SIGTERM');
    } catch {}
  }
  setTimeout(() => {
    for (const [name, { child }] of children.entries()) {
      try {
        child.kill('SIGKILL');
      } catch {}
    }
    process.exit(0);
  }, 3000);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('=== Cleaning up old service processes ===');
killPortProcesses();

console.log('=== Starting 8 Microservices + API Gateway ===');
// Start microservices first
for (const svc of SERVICES.filter((s) => s.name !== 'api-gateway')) {
  startService(svc);
}

setTimeout(() => {
  // Start gateway
  const gw = SERVICES.find((s) => s.name === 'api-gateway');
  startService(gw);

  waitForAllHealthy().then((success) => {
    if (!success) {
      console.error('❌ Failed to reach healthy status for all services.');
    } else {
      console.log('\n🚀 HackForge backend stack is running and ready for testing.');
    }
  });
}, 2000);

// Keep monitor loop alive
setInterval(() => {
  // Restart any dead services
  for (const svc of SERVICES) {
    if (!children.has(svc.name)) {
      console.log(`[MONITOR] Auto-restarting crashed service: ${svc.name}`);
      startService(svc);
    }
  }
}, 5000);
