import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function checkHttp(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 400);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureDocker() {
  try {
    const running = execSync('docker ps --filter "name=hackforge-" --format "{{.Names}}" 2>/dev/null', { encoding: 'utf8' }).trim();
    if (running.includes('hackforge-mongodb') && running.includes('hackforge-redis')) {
      console.log('✅ Infrastructure containers (MongoDB, Redis, Kafka) are active.');
      return;
    }
  } catch {}

  console.log('⏳ Starting Docker containers (MongoDB, Redis, Kafka)...');
  try {
    execSync(`docker compose -f "${path.join(rootDir, 'infrastructure/docker/docker-compose.yml')}" up -d`, { stdio: 'inherit' });
    console.log('✅ Docker containers started.');
  } catch (err) {
    console.warn('⚠️ Docker container warning (ensure Docker Desktop is running):', err.message);
  }
}

async function ensureBackend() {
  const isUp = await checkHttp('http://127.0.0.1:5000/health');
  if (isUp) {
    console.log('✅ Backend stack & API Gateway are already running.');
    return;
  }

  console.log('⏳ Starting HackForge 8 microservices + API Gateway...');
  spawn('node', ['scripts/run-all.js'], {
    cwd: rootDir,
    detached: true,
    stdio: 'ignore',
  }).unref();

  for (let i = 1; i <= 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const healthy = await checkHttp('http://127.0.0.1:5000/health');
    if (healthy) {
      console.log('✅ Backend microservices are healthy and ready.');
      return;
    }
  }
  console.warn('⚠️ Backend may still be initializing.');
}

async function ensureFrontend() {
  const isUp = await checkHttp('http://localhost:5173');
  if (isUp) {
    console.log('✅ Frontend dev server is already running.');
    return;
  }

  console.log('⏳ Starting Frontend (Vite)...');
  const viteBin = path.join(rootDir, 'frontend/node_modules/.bin/vite');
  spawn(viteBin, [], {
    cwd: path.join(rootDir, 'frontend'),
    detached: true,
    stdio: 'ignore',
  }).unref();

  for (let i = 1; i <= 20; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const healthy = await checkHttp('http://localhost:5173');
    if (healthy) {
      console.log('✅ Frontend is healthy and ready.');
      return;
    }
  }
}

async function startTunnel() {
  // Kill old cloudflared instances
  try {
    execSync('pkill -f "cloudflared" 2>/dev/null || true');
  } catch {}

  console.log('⏳ Connecting Cloudflare Tunnel (HTTP/2)...');

  const tunnel = spawn('cloudflared', [
    'tunnel',
    '--url',
    'http://localhost:5173',
    '--no-autoupdate',
    '--protocol',
    'http2',
  ], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let publicUrl = null;

  const urlRegex = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/i;

  const handleOutput = (data) => {
    const text = data.toString();
    const match = text.match(urlRegex);
    if (match && !publicUrl) {
      publicUrl = match[0];
      console.log('\n' + '='.repeat(68));
      console.log('🚀 HACKFORGE IS LIVE FOR SIR DEMO!');
      console.log('='.repeat(68));
      console.log(`\n🔗 Public URL:       ${publicUrl}`);
      console.log(`🔑 Login Page:      ${publicUrl}/login`);
      console.log('\n📋 TEST ACCOUNTS:');
      console.log('  • Prem Sharma:    prem.sharma@hackforge.test   | Pass: PremSharma123!');
      console.log('  • Aditya Raj:     aditya.raj@hackforge.test    | Pass: TestLead123!');
      console.log('  • Mayank:         mayank.tripathi@hackforge.test | Pass: TestMember123!');
      console.log('  • Ghanshyam Sir:  ghanshyam.sir@hackforge.test  | Pass: TestMentor123!');
      console.log('\n💡 INSTRUCTIONS:');
      console.log('  • Keep this terminal OPEN and your laptop ON while presenting.');
      console.log('  • Press Ctrl+C when your presentation is finished.\n');
      console.log('='.repeat(68) + '\n');
    }
  };

  tunnel.stdout.on('data', handleOutput);
  tunnel.stderr.on('data', handleOutput);

  tunnel.on('exit', (code) => {
    console.log(`Cloudflare tunnel exited with code ${code}.`);
  });

  process.on('SIGINT', () => {
    console.log('\nStopping Cloudflare Tunnel...');
    tunnel.kill('SIGINT');
    process.exit(0);
  });
}

async function main() {
  console.log('\n=== Preparing HackForge Live Demo ===');
  await ensureDocker();
  await ensureBackend();
  await ensureFrontend();
  await startTunnel();
}

main().catch(console.error);
