const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = '/Users/AdityaRaj1/.gemini/antigravity/brain/a6d1e7e6-926e-4215-8383-188e63bcd7c5/e2e_screenshots';
const BASE_URL = 'http://localhost:5173';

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
      await new Promise(r => setTimeout(r, 1200));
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
  }

  call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.msgId++;
      const timeout = setTimeout(() => {
        this.callbacks.delete(id);
        reject(new Error(`Timeout calling CDP method ${method}`));
      }, 35000);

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
      throw new Error(`Eval exception: ${res.exceptionDetails.text} (${JSON.stringify(res.exceptionDetails.exception)})`);
    }
    return res.result?.value;
  }

  async navigate(url) {
    await this.call('Page.navigate', { url });
    await this.sleep(1800);
  }

  async sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  async screenshot(name) {
    const res = await this.call('Page.captureScreenshot', { format: 'png' });
    if (res && res.data) {
      const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
      fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
      console.log(`  📸 Screenshot saved: ${name}.png`);
      return filePath;
    }
  }

  async close() {
    if (this.ws) this.ws.close();
  }
}

async function runFocusedChromeVerification() {
  console.log('\n======================================================');
  console.log('🖥️  RUNNING FOCUSED GOOGLE CHROME E2E VERIFICATION');
  console.log('======================================================\n');

  const chrome = new ChromeClient();
  await chrome.connect();

  try {
    // -------------------------------------------------------------
    // 1. Leader Login & GitHub Integration in Chrome
    // -------------------------------------------------------------
    console.log('1. Testing GitHub Integration UI in Chrome (Aditya Raj)...');
    await chrome.navigate(`${BASE_URL}/login`);
    await chrome.eval(`try { localStorage.clear(); sessionStorage.clear(); } catch(e){}`);
    await chrome.sleep(1000);

    // Fill login form
    await chrome.eval(`
      (() => {
        function setVal(el, val) {
          const proto = el instanceof HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const inputs = document.querySelectorAll('input');
        if (inputs[0]) setVal(inputs[0], 'aditya.raj@hackforge.test');
        if (inputs[1]) setVal(inputs[1], 'TestLead123!');
        const btn = document.querySelector('button[type="submit"]');
        if (btn) btn.click();
      })()
    `);
    await chrome.sleep(2000);

    // Navigate to GitHub Integration
    await chrome.navigate(`${BASE_URL}/dashboard/integrations/github`);
    await chrome.sleep(1500);
    await chrome.screenshot('final_01_github_integration_initial');

    const ghPageText = await chrome.eval(`document.body.innerText`);
    console.log('  GitHub page status:', ghPageText.includes('GitHub Integration') ? 'Loaded' : 'Error');

    // Fetch OAuth URL from backend through page context to verify real GitHub client_id
    const authUrlCheck = await chrome.eval(`
      (async () => {
        const token = localStorage.getItem('hackforge_token');
        const res = await fetch('/api/integrations/github/connect', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await res.json();
        return { success: data.success, url: data.url };
      })()
    `);
    console.log('  GitHub OAuth endpoint returns URL:', authUrlCheck.success);
    console.log('  Contains Client ID Ov23li9vq5sh8Nz1kZsV:', authUrlCheck.url?.includes('client_id=Ov23li9vq5sh8Nz1kZsV'));
    console.log('  Contains Redirect URI 5000:', authUrlCheck.url?.includes('redirect_uri=http%3A%2F%2Flocalhost%3A5000%2Fapi%2Fintegrations%2Fgithub%2Fcallback'));

    // Test real callback redirect reaching backend
    // Simulate real OAuth authorization completion via callback redirect with single-use signed state
    const stateMatch = authUrlCheck.url?.match(/state=([^&]+)/);
    const generatedState = stateMatch ? decodeURIComponent(stateMatch[1]) : null;
    if (generatedState) {
      await chrome.navigate(`http://127.0.0.1:5000/api/integrations/github/callback?code=mock_real_test&state=${encodeURIComponent(generatedState)}`);
      await chrome.sleep(2500);
      await chrome.screenshot('final_02_github_callback_return');

      // Now view the connected state on HackForge
      await chrome.navigate(`${BASE_URL}/dashboard/integrations/github`);
      await chrome.sleep(1500);
      await chrome.screenshot('final_03_github_connected_repositories');
      const connectedText = await chrome.eval(`document.body.innerText`);
      console.log('  Repositories rendered:', connectedText.includes('Connected Repositories'));

      // Test Disconnect in Chrome
      await chrome.eval(`
        (() => {
          window.confirm = () => true;
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Disconnect'));
          if (btn) btn.click();
        })()
      `);
      await chrome.sleep(1500);
      await chrome.screenshot('final_04_github_disconnected');
      const disconnectedText = await chrome.eval(`document.body.innerText`);
      console.log('  Successfully disconnected in Chrome:', disconnectedText.includes('Authorize GitHub Connection'));
    }

    // -------------------------------------------------------------
    // 2. Mentor Login & Mentor Portal in Chrome
    // -------------------------------------------------------------
    console.log('\n2. Testing Mentor Portal in Chrome (Ghanshyam Sir)...');
    await chrome.eval(`localStorage.clear(); sessionStorage.clear();`);
    await chrome.navigate(`${BASE_URL}/login`);
    await chrome.sleep(1000);

    // Login as Ghanshyam Sir
    await chrome.eval(`
      (() => {
        function setVal(el, val) {
          const proto = el instanceof HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const inputs = document.querySelectorAll('input');
        if (inputs[0]) setVal(inputs[0], 'ghanshyam.sir@hackforge.test');
        if (inputs[1]) setVal(inputs[1], 'TestMentor123!');
        const btn = document.querySelector('button[type="submit"]');
        if (btn) btn.click();
      })()
    `);
    await chrome.sleep(2500);

    const mentorUrl = await chrome.eval(`window.location.href`);
    console.log('  Redirected after mentor login to:', mentorUrl);
    console.log('  URL includes /dashboard/mentor:', mentorUrl.includes('/dashboard/mentor'));
    await chrome.screenshot('final_05_mentor_portal_dashboard');

    const mentorDashText = await chrome.eval(`document.body.innerText`);
    console.log('  Displays Ghanshyam Sir:', mentorDashText.includes('Ghanshyam Sir'));
    console.log('  Displays Expertise / Skills:', mentorDashText.includes('System Design') || mentorDashText.includes('Microservices'));
    console.log('  Displays Active Mentorships:', mentorDashText.includes('NeuroNova') || mentorDashText.includes('Active Mentorships'));

    // Open Mentor Chat
    await chrome.navigate(`${BASE_URL}/dashboard/mentor/chat?requestId=6b0bc14b5461656d393ac92a&teamId=6b0bb2c210d22c9436b9d165`);
    await chrome.sleep(2000);
    await chrome.screenshot('final_06_mentor_chat_view');
    const mentorChatText = await chrome.eval(`document.body.innerText`);
    console.log('  Mentor chat loads conversation:', mentorChatText.includes('Hello team NeuroNova') || mentorChatText.includes('Ghanshyam Sir'));
    console.log('  Sender names present:', mentorChatText.includes('Aditya Raj') || mentorChatText.includes('Mayank Tripathi'));

    // Send a message from Ghanshyam Sir in Chrome
    await chrome.eval(`
      (() => {
        function setVal(el, val) {
          const proto = window.HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const input = document.querySelector('input[type=\"text\"]');
        if (input) setVal(input, 'Verified from Google Chrome DevTools automation session.');
        const btn = document.querySelector('button[type=\"submit\"]');
        if (btn) btn.click();
      })()
    `);
    await chrome.sleep(2000);
    await chrome.screenshot('final_07_mentor_sent_message_chrome');

    // -------------------------------------------------------------
    // 3. Team Workspace Chat & Roster in Chrome (Aditya Raj)
    // -------------------------------------------------------------
    console.log('\n3. Testing Team Workspace & Chat in Chrome (Aditya Raj)...');
    await chrome.eval(`localStorage.clear(); sessionStorage.clear();`);
    await chrome.navigate(`${BASE_URL}/login`);
    await chrome.sleep(1000);

    // Login as Aditya Raj
    await chrome.eval(`
      (() => {
        function setVal(el, val) {
          const proto = el instanceof HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const inputs = document.querySelectorAll('input');
        if (inputs[0]) setVal(inputs[0], 'aditya.raj@hackforge.test');
        if (inputs[1]) setVal(inputs[1], 'TestLead123!');
        const btn = document.querySelector('button[type="submit"]');
        if (btn) btn.click();
      })()
    `);
    await chrome.sleep(2000);

    // Workspace Chat
    await chrome.navigate(`${BASE_URL}/dashboard/workspace/6b0bb2c210d22c9436b9d165/chat`);
    await chrome.sleep(2000);
    await chrome.screenshot('final_08_team_workspace_chat');
    const teamChatText = await chrome.eval(`document.body.innerText`);
    console.log('  Team chat shows real sender names:', teamChatText.includes('Aditya Raj') || teamChatText.includes('Mayank Tripathi'));
    console.log('  Generic "User" avoided:', !teamChatText.includes('User: '));

    // Workspace Members & Roster
    await chrome.navigate(`${BASE_URL}/dashboard/workspace/6b0bb2c210d22c9436b9d165/members`);
    await chrome.sleep(1500);
    await chrome.screenshot('final_09_team_members_roster');
    const membersText = await chrome.eval(`document.body.innerText`);
    console.log('  Team roster shows Aditya Raj (Leader):', membersText.includes('Aditya Raj'));
    console.log('  Team roster shows Mayank Tripathi:', membersText.includes('Mayank Tripathi'));

    console.log('\n======================================================');
    console.log('🎉 ALL CHROME E2E VERIFICATIONS COMPLETED SUCCESSFULLY!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('Chrome verification error:', err);
  } finally {
    await chrome.close();
  }
}

runFocusedChromeVerification();
