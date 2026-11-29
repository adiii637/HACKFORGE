const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = '/Users/AdityaRaj1/.gemini/antigravity/brain/a6d1e7e6-926e-4215-8383-188e63bcd7c5/e2e_screenshots';
const BASE_URL = 'http://localhost:5173';

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

class ChromeClient {
  constructor() {
    this.ws = null;
    this.msgId = 1;
    this.callbacks = new Map();
  }

  async connect() {
    const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
    let pageTab = list.find(t => t.type === 'page' && !t.url.startsWith('chrome://'));
    if (!pageTab) {
      const v = await (await fetch('http://127.0.0.1:9222/json/version')).json();
      const browserWs = new WebSocket(v.webSocketDebuggerUrl);
      await new Promise(r => browserWs.onopen = r);
      await new Promise((resolve) => {
        browserWs.send(JSON.stringify({ id: 1, method: 'Target.createTarget', params: { url: `${BASE_URL}/login` } }));
        browserWs.onmessage = () => resolve();
      });
      await new Promise(r => setTimeout(r, 1000));
      const updatedList = await (await fetch('http://127.0.0.1:9222/json/list')).json();
      pageTab = updatedList.find(t => t.type === 'page' && !t.url.startsWith('chrome://'));
    }

    if (!pageTab) throw new Error('No Chrome page tab found');
    console.log('Connecting to Chrome tab:', pageTab.id, pageTab.url);

    this.ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });

    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        this.callbacks.get(msg.id)(msg);
        this.callbacks.delete(msg.id);
      }
    };

    await this.call('Page.enable');
    await this.call('Runtime.enable');
    await this.call('DOM.enable');
    await this.call('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
  }

  call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.msgId++;
      const timeout = setTimeout(() => {
        this.callbacks.delete(id);
        reject(new Error(`CDP ${method} timed out`));
      }, 15000);

      this.callbacks.set(id, (msg) => {
        clearTimeout(timeout);
        resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.call('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      console.warn('Eval warning:', res.exceptionDetails.text);
    }
    return res.result?.value;
  }

  async navigate(url) {
    await this.call('Page.navigate', { url });
    await new Promise(r => setTimeout(r, 2200));
  }

  async screenshot(name) {
    const res = await this.call('Page.captureScreenshot', { format: 'png' });
    if (res && res.data) {
      const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
      fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
      console.log(`📸 Screenshot saved: ${name}.png (${(res.data.length / 1024).toFixed(1)} KB)`);
      return filePath;
    }
  }

  async setAuthToken(token) {
    await this.navigate(`${BASE_URL}/login`);
    await this.eval(`
      localStorage.setItem('hackforge_token', ${JSON.stringify(token)});
    `);
    await new Promise(r => setTimeout(r, 500));
  }

  async close() {
    if (this.ws) this.ws.close();
  }
}

async function loginUser(email, password) {
  const res = await fetch('http://127.0.0.1:5000/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-test-bypass-rate-limit': 'true',
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  const token = data.accessToken || data.tokens?.accessToken;
  if (!token) throw new Error(`Login failed for ${email}: ${JSON.stringify(data)}`);
  return token;
}

async function run() {
  console.log('--- Connecting to Google Chrome CDP ---');
  const chrome = new ChromeClient();
  await chrome.connect();

  try {
    // 1. Marcus Mentor - Mentor Dashboard, Requests, Chat
    console.log('\n[1/5] Capturing Mentor Experience (Marcus Mentor)...');
    const mentorToken = await loginUser('mentor.marcus@hackforge.test', 'TestMentor123!');
    await chrome.setAuthToken(mentorToken);

    // Mentor Dashboard
    await chrome.navigate(`${BASE_URL}/dashboard/mentor`);
    await chrome.screenshot('27_mentor_dashboard');

    // Mentor Requests
    await chrome.navigate(`${BASE_URL}/dashboard/mentor/requests`);
    await chrome.screenshot('28_mentor_requests');

    // Mentor Chat
    await chrome.navigate(`${BASE_URL}/dashboard/mentor/chat`);
    await chrome.screenshot('29_mentor_chat');

    // 2. Bob Developer - Profile & Normalized Skills
    console.log('\n[2/5] Capturing Developer Profile & Normalized Skills (Bob)...');
    const devToken = await loginUser('dev.bob@hackforge.test', 'TestDev123!');
    await chrome.setAuthToken(devToken);
    await chrome.navigate(`${BASE_URL}/dashboard/profile`);
    await chrome.screenshot('30_profile_normalized_skills');

    // 3. Bob Developer - Match Recommendations
    console.log('\n[3/5] Capturing Match Recommendations...');
    await chrome.navigate(`${BASE_URL}/dashboard/matching`);
    await chrome.screenshot('31_matching_recommendations_fixed');

    // 4. Explore Hackathons in Main UI Navigation
    console.log('\n[4/5] Capturing Explore Hackathons in Main UI...');
    await chrome.navigate(`${BASE_URL}/hackathons`);
    await chrome.screenshot('32_hackathon_discovery_main_ui');

    // 5. Team Member Discovery / Invitations Modal
    console.log('\n[5/5] Capturing Team Member Discovery...');
    const leaderToken = await loginUser('leader.alice@hackforge.test', 'TestLeader123!');
    await chrome.setAuthToken(leaderToken);
    await chrome.navigate(`${BASE_URL}/dashboard`);
    await chrome.screenshot('33_leader_dashboard_with_cta');

    console.log('\n✅ All screenshots captured successfully!');
  } finally {
    await chrome.close();
  }
}

run().catch((err) => {
  console.error('Fatal screenshot error:', err);
  process.exit(1);
});
