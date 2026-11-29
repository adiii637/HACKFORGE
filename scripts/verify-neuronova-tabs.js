import WebSocket from 'ws';
import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';

const ARTIFACT_DIR = '/Users/AdityaRaj1/.gemini/antigravity/brain/a6d1e7e6-926e-4215-8383-188e63bcd7c5/e2e_screenshots';
if (!fs.existsSync(ARTIFACT_DIR)) fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((res, rej) => {
      this.ws.on('open', res);
      this.ws.on('error', rej);
    });

    this.ws.on('message', (msg) => {
      const data = JSON.parse(msg);
      if (data.id && this.callbacks.has(data.id)) {
        const { resolve, reject } = this.callbacks.get(data.id);
        this.callbacks.delete(data.id);
        if (data.error) reject(new Error(data.error.message));
        else resolve(data.result);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async close() {
    if (this.ws) this.ws.close();
  }
}

async function capture() {
  const versionRes = await fetch('http://127.0.0.1:9222/json/version').then((r) => r.json());
  const browser = new CDPClient(versionRes.webSocketDebuggerUrl);
  await browser.connect();

  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const pageWsUrl = `ws://127.0.0.1:9222/devtools/page/${targetId}`;
  const page = new CDPClient(pageWsUrl);
  await page.connect();

  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1400,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const adityaToken = jwt.sign(
    { sub: '6b0b2252043faec088f92e49', email: 'aditya.raj@hackforge.test', role: 'USER' },
    'your_jwt_secret_key_change_in_production_min_32_chars',
    { expiresIn: '7d', issuer: 'hackforge-auth-service', audience: 'hackforge-platform' }
  );

  // Navigate to login origin to set localStorage
  await page.send('Page.navigate', { url: 'http://localhost:5174/login' });
  await sleep(1000);

  await page.send('Runtime.evaluate', {
    expression: `
      localStorage.setItem('hackforge_token', '${adityaToken}');
    `,
  });

  // 1. Overview tab
  await page.send('Page.navigate', { url: 'http://localhost:5174/dashboard/workspace/6b0bb2c210d22c9436b9d165' });
  await sleep(2500);
  const snapOverview = await page.send('Page.captureScreenshot');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'neuronova_overview_verified.png'), Buffer.from(snapOverview.data, 'base64'));
  console.log('Saved neuronova_overview_verified.png');

  // 2. Kanban Tasks tab
  await page.send('Page.navigate', { url: 'http://localhost:5174/dashboard/workspace/6b0bb2c210d22c9436b9d165/tasks' });
  await sleep(2500);
  const snapTasks = await page.send('Page.captureScreenshot');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'neuronova_tasks_verified.png'), Buffer.from(snapTasks.data, 'base64'));
  console.log('Saved neuronova_tasks_verified.png');

  // 3. Milestones tab
  await page.send('Page.navigate', { url: 'http://localhost:5174/dashboard/workspace/6b0bb2c210d22c9436b9d165/milestones' });
  await sleep(2500);
  const snapMilestones = await page.send('Page.captureScreenshot');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'neuronova_milestones_verified.png'), Buffer.from(snapMilestones.data, 'base64'));
  console.log('Saved neuronova_milestones_verified.png');

  // 4. Resources tab
  await page.send('Page.navigate', { url: 'http://localhost:5174/dashboard/workspace/6b0bb2c210d22c9436b9d165/resources' });
  await sleep(2500);
  const snapResources = await page.send('Page.captureScreenshot');
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'neuronova_resources_verified.png'), Buffer.from(snapResources.data, 'base64'));
  console.log('Saved neuronova_resources_verified.png');

  await browser.send('Target.closeTarget', { targetId });
  await page.close();
  await browser.close();
  console.log('All screenshots captured successfully!');
  process.exit(0);
}

capture().catch((err) => {
  console.error('Capture error:', err);
  process.exit(1);
});
