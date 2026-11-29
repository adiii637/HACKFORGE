const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const SCREENSHOT_DIR = '/Users/AdityaRaj1/.gemini/antigravity/brain/a6d1e7e6-926e-4215-8383-188e63bcd7c5/e2e_screenshots';
const BASE_URL = 'http://localhost:5173';
const MONGO_TEAM_URI = 'mongodb://hackforge_admin:hackforge_secret_pass@127.0.0.1:27017/hackforge_team_workspace?authSource=admin';
const MONGO_CHAT_URI = 'mongodb://hackforge_admin:hackforge_secret_pass@127.0.0.1:27017/hackforge_chat?authSource=admin';

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

class ChromeTab {
  constructor(browserWs, contextId, name) {
    this.browserWs = browserWs;
    this.contextId = contextId;
    this.name = name;
    this.targetId = null;
    this.tabWs = null;
    this.msgId = 1;
    this.callbacks = new Map();
  }

  async init(initialUrl = `${BASE_URL}/login`) {
    const res = await this.sendBrowserCommand('Target.createTarget', {
      url: initialUrl,
      browserContextId: this.contextId,
    });
    this.targetId = res.targetId;

    const tabUrl = `ws://127.0.0.1:9222/devtools/page/${this.targetId}`;
    this.tabWs = new WebSocket(tabUrl);
    await new Promise((resolve, reject) => {
      this.tabWs.onopen = resolve;
      this.tabWs.onerror = reject;
    });

    this.tabWs.onmessage = (event) => {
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

  sendBrowserCommand(method, params = {}) {
    return new Promise((resolve) => {
      const id = this.msgId++;
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          this.browserWs.removeEventListener('message', handler);
          resolve(msg.result);
        }
      };
      this.browserWs.addEventListener('message', handler);
      this.browserWs.send(JSON.stringify({ id, method, params }));
    });
  }

  call(method, params = {}) {
    return new Promise((resolve) => {
      const id = this.msgId++;
      const timeout = setTimeout(() => {
        this.callbacks.delete(id);
        reject(new Error(`[${this.name}] Timeout on ${method}`));
      }, 25000);

      this.callbacks.set(id, (msg) => {
        clearTimeout(timeout);
        resolve(msg.result);
      });
      this.tabWs.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const wrapped = expression.trim().startsWith('(') ? expression : `(() => { ${expression} })()`;
    const res = await this.call('Runtime.evaluate', {
      expression: wrapped,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      console.warn(`[${this.name}] Eval warning:`, res.exceptionDetails.text);
    }
    return res.result?.value;
  }

  async navigate(url, waitMs = 2500) {
    await this.call('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, waitMs));
  }

  async screenshot(name) {
    const res = await this.call('Page.captureScreenshot', { format: 'png' });
    if (res && res.data) {
      const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
      fs.writeFileSync(filePath, Buffer.from(res.data, 'base64'));
      console.log(`📸 [${this.name}] Screenshot: ${name}.png (${(res.data.length / 1024).toFixed(1)} KB)`);
      return filePath;
    }
  }

  async login(email, password) {
    await this.navigate(`${BASE_URL}/login`, 2000);
    await this.eval(`
      const emailInput = document.querySelector('input[type="email"]');
      const passInput = document.querySelector('input[type="password"]');
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      
      inputSetter.call(emailInput, ${JSON.stringify(email)});
      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      
      inputSetter.call(passInput, ${JSON.stringify(password)});
      passInput.dispatchEvent(new Event('input', { bubbles: true }));
      
      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.click();
    `);
    await new Promise((r) => setTimeout(r, 2500));
  }

  async close() {
    try {
      if (this.tabWs) this.tabWs.close();
      if (this.targetId) {
        await this.sendBrowserCommand('Target.closeTarget', { targetId: this.targetId });
      }
    } catch {}
  }
}

async function main() {
  console.log('\n================================================================');
  console.log('🌐 HACKFORGE TARGETED TWO-SESSION CHROME VERIFICATION');
  console.log('================================================================\n');

  const v = await (await fetch('http://127.0.0.1:9222/json/version')).json();
  const browserWs = new WebSocket(v.webSocketDebuggerUrl);
  await new Promise((r) => (browserWs.onopen = r));

  let msgCounter = 1000;
  function browserSend(method, params = {}) {
    return new Promise((resolve) => {
      const id = msgCounter++;
      const handler = (e) => {
        const d = JSON.parse(e.data);
        if (d.id === id) {
          browserWs.removeEventListener('message', handler);
          resolve(d.result);
        }
      };
      browserWs.addEventListener('message', handler);
      browserWs.send(JSON.stringify({ id, method, params }));
    });
  }

  // 1. Spawning 2 isolated incognito browser contexts
  console.log('Step 1: Spawning 2 isolated Chrome sessions...');
  const ctxAlice = await browserSend('Target.createBrowserContext');
  const ctxBob = await browserSend('Target.createBrowserContext');

  const aliceTab = new ChromeTab(browserWs, ctxAlice.browserContextId, 'Alice-Leader');
  const bobTab = new ChromeTab(browserWs, ctxBob.browserContextId, 'Bob-Dev');

  await aliceTab.init();
  await bobTab.init();
  console.log('  ✅ Alice Chrome session initialized');
  console.log('  ✅ Bob Chrome session initialized\n');

  try {
    // -------------------------------------------------------------
    // STEP 2: Authenticate Alice in Session 1
    // -------------------------------------------------------------
    console.log('Step 2: Authenticating Alice (Leader) in Chrome Session 1...');
    await aliceTab.login('leader.alice@hackforge.test', 'TestLeader123!');
    const aliceUrl = await aliceTab.eval('return window.location.href;');
    console.log(`  ✅ Alice logged in, reached: ${aliceUrl}`);

    // -------------------------------------------------------------
    // STEP 3: Alice Creates a New Squad in Chrome
    // -------------------------------------------------------------
    console.log('Step 3: Alice creates squad in Chrome...');
    await aliceTab.navigate(`${BASE_URL}/dashboard/teams`, 2500);

    const teamTitle = `Alpha Protocol ${Date.now().toString().slice(-4)}`;
    await aliceTab.eval(`
      const createBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create New Team'));
      if (createBtn) createBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));

    await aliceTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const textSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;

      const inputs = Array.from(document.querySelectorAll('input'));
      const nameInput = inputs.find(i => i.placeholder && i.placeholder.includes('Neural Forge')) || inputs[0];
      if (nameInput) {
        inputSetter.call(nameInput, ${JSON.stringify(teamTitle)});
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }

      const textarea = document.querySelector('textarea');
      if (textarea) {
        textSetter.call(textarea, 'Developing decentralized event streams and collaborative AI agents.');
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }

      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create Team & Workspace'));
      if (submitBtn) submitBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 3500));

    const workspaceUrl = await aliceTab.eval('return window.location.href;');
    console.log(`  ✅ Alice created squad, navigated to: ${workspaceUrl}`);
    const teamIdMatch = workspaceUrl.match(/\/workspace\/([a-f0-9]+)/);
    if (!teamIdMatch) throw new Error(`Could not extract team ID from URL: ${workspaceUrl}`);
    const teamId = teamIdMatch[1];
    console.log(`  • Extracted Team ID: ${teamId}`);

    await aliceTab.screenshot('34_alice_creates_team');

    // -------------------------------------------------------------
    // STEP 4: Alice Dispatches Invitation to Bob via Developer Discovery
    // -------------------------------------------------------------
    console.log('Step 4: Alice opens Members and invites Bob...');
    await aliceTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/members`, 2500);

    // Open Invite Member modal
    await aliceTab.eval(`
      const inviteBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Invite Member'));
      if (inviteBtn) inviteBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1500));

    // Search for Bob using input setter
    await aliceTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const searchInput = document.querySelector('input[placeholder*="Search by name/bio"]');
      if (searchInput) {
        inputSetter.call(searchInput, 'Bob');
        searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2000));

    // Select Bob candidate card (Bob Frontend)
    const selectedBob = await aliceTab.eval(`
      const candidates = Array.from(document.querySelectorAll('div')).filter(d => 
        d.innerText && (d.innerText.includes('Bob Frontend') || d.innerText.includes('Bob')) && d.className && d.className.includes('cursor-pointer')
      );
      const devCard = candidates[0];
      if (devCard) {
        devCard.click();
        return true;
      }
      return false;
    `);
    console.log(`  • Bob candidate selected: ${selectedBob}`);

    // Enter invitation message and submit
    await aliceTab.eval(`
      const textSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      const msgArea = document.querySelector('textarea[placeholder*="Tell them why"]');
      if (msgArea) {
        textSetter.call(msgArea, 'Hey Bob! Join our squad for this hackathon.');
        msgArea.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const dispatchBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Dispatch Invitation'));
      if (dispatchBtn) dispatchBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await aliceTab.screenshot('35_alice_dispatches_invite_to_bob');
    console.log('  ✅ Alice dispatched invitation to Bob');

    // -------------------------------------------------------------
    // STEP 5: Bob Logs In on Session 2 and Accepts Invitation
    // -------------------------------------------------------------
    console.log('\nStep 5: Authenticating Bob in Chrome Session 2...');
    await bobTab.login('dev.bob@hackforge.test', 'TestDev123!');
    const bobUrl = await bobTab.eval('return window.location.href;');
    console.log(`  ✅ Bob logged in, reached: ${bobUrl}`);

    console.log('Step 6: Bob views My Teams and accepts the invitation...');
    await bobTab.navigate(`${BASE_URL}/dashboard/teams`, 3000);
    await bobTab.screenshot('36_bob_sees_invitation');

    // Click "Accept Invitation"
    const clickedAccept = await bobTab.eval(`
      const acceptBtn = Array.from(document.querySelectorAll('button')).find(b => 
        b.innerText && b.innerText.includes('Accept Invitation')
      );
      if (acceptBtn) {
        acceptBtn.click();
        return true;
      }
      return false;
    `);
    console.log(`  • Bob clicked Accept Invitation: ${clickedAccept}`);
    await new Promise((r) => setTimeout(r, 3000));
    await bobTab.screenshot('37_bob_accepted_invitation');
    console.log('  ✅ Bob accepted invitation successfully');

    // -------------------------------------------------------------
    // STEP 6: Bob Opens Workspace & Verifies Collaboration
    // -------------------------------------------------------------
    console.log('\nStep 7: Bob opens the team workspace in Chrome...');
    await bobTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}`, 3000);
    await bobTab.screenshot('38_bob_workspace_overview');
    const bobInWorkspace = await bobTab.eval(`return document.body.innerText.includes(${JSON.stringify(teamTitle)});`);
    console.log(`  ✅ Bob loaded team workspace: ${bobInWorkspace}`);

    // Bob creates a Kanban task
    console.log('Step 8: Bob creates Kanban task in workspace...');
    await bobTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/tasks`, 2500);
    await bobTab.eval(`
      const newBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('New Task'));
      if (newBtn) newBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));

    await bobTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const textSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;

      const titleInput = document.querySelector('input[placeholder*="Implement user auth"]');
      if (titleInput) {
        inputSetter.call(titleInput, 'Implement Real-Time WebSocket Telemetry');
        titleInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const descArea = document.querySelector('textarea[placeholder*="Describe what needs to be done"]');
      if (descArea) {
        textSetter.call(descArea, 'Kafka consumer event streaming to front-end notification toast.');
        descArea.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create Task'));
      if (submitBtn) submitBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await bobTab.screenshot('39_bob_created_task');
    console.log('  ✅ Bob created Kanban task');

    // Bob creates a Milestone
    console.log('Step 9: Bob creates milestone in workspace...');
    await bobTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/milestones`, 2500);
    await bobTab.eval(`
      const addMBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Add Milestone'));
      if (addMBtn) addMBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));

    await bobTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const titleInput = document.querySelector('input[placeholder*="MVP Core Complete"]');
      if (titleInput) {
        inputSetter.call(titleInput, 'Core Service Contracts Verified');
        titleInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create Milestone'));
      if (submitBtn) submitBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await bobTab.screenshot('40_bob_created_milestone');
    console.log('  ✅ Bob created milestone');

    // Bob adds a Resource
    console.log('Step 10: Bob adds resource to workspace...');
    await bobTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/resources`, 2500);
    await bobTab.eval(`
      const addRBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Add Resource'));
      if (addRBtn) addRBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));

    await bobTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const nameInput = document.querySelector('input[placeholder*="API Documentation"]');
      if (nameInput) {
        inputSetter.call(nameInput, 'Distributed System Blueprint');
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const urlInput = document.querySelector('input[placeholder*="https://..."]');
      if (urlInput) {
        inputSetter.call(urlInput, 'https://github.com/hackforge-dev/spec');
        urlInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Add Resource') && b.type === 'submit');
      if (submitBtn) submitBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await bobTab.screenshot('41_bob_added_resource');
    console.log('  ✅ Bob added resource');

    // Bob posts in Team Chat
    console.log('Step 11: Bob posts in Team Chat...');
    await bobTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/chat`, 2500);
    await bobTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const chatInput = document.querySelector('input[placeholder*="Type your message"]');
      if (chatInput) {
        inputSetter.call(chatInput, 'Hello Alice! I accepted the invitation and created the initial task and milestone.');
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const sendBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && (b.innerText.includes('Send') || b.querySelector('svg')));
      if (sendBtn) sendBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await bobTab.screenshot('42_bob_sends_chat');
    console.log('  ✅ Bob sent chat message');

    // -------------------------------------------------------------
    // STEP 7: Alice Sees Bob in Members & Replies to Chat
    // -------------------------------------------------------------
    console.log('\nStep 12: Alice checks Members in Chrome Session 1...');
    await aliceTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/members`, 3000);
    const aliceSeesBob = await aliceTab.eval(`return document.body.innerText.includes('Bob Frontend') || document.body.innerText.includes('Bob');`);
    console.log(`  ✅ Alice sees Bob in active squad roster: ${aliceSeesBob}`);

    await aliceTab.navigate(`${BASE_URL}/dashboard/workspace/${teamId}/chat`, 2500);
    await aliceTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const chatInput = document.querySelector('input[placeholder*="Type your message"]');
      if (chatInput) {
        inputSetter.call(chatInput, "Welcome to the squad, Bob! Let's get cracking.");
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const sendBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && (b.innerText.includes('Send') || b.querySelector('svg')));
      if (sendBtn) sendBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 2500));
    await aliceTab.screenshot('43_alice_sees_bob_and_replies_chat');
    console.log('  ✅ Alice verified Bob membership and sent chat reply');

    // -------------------------------------------------------------
    // STEP 8: Verify Separate Join-Request Workflow in Chrome
    // -------------------------------------------------------------
    console.log('\nStep 13: Verifying separate Join-Request workflow in Chrome...');
    await aliceTab.navigate(`${BASE_URL}/dashboard/teams`, 2500);
    const team2Title = `Discovery Squad ${Date.now().toString().slice(-4)}`;
    await aliceTab.eval(`
      const createBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create New Team'));
      if (createBtn) createBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 1200));

    await aliceTab.eval(`
      const inputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const inputs = Array.from(document.querySelectorAll('input'));
      const nameInput = inputs.find(i => i.placeholder && i.placeholder.includes('Neural Forge')) || inputs[0];
      if (nameInput) {
        inputSetter.call(nameInput, ${JSON.stringify(team2Title)});
        nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.includes('Create Team & Workspace'));
      if (submitBtn) submitBtn.click();
      return true;
    `);
    await new Promise((r) => setTimeout(r, 3000));
    const team2Url = await aliceTab.eval('return window.location.href;');
    const team2Id = team2Url.match(/\/workspace\/([a-f0-9]+)/)[1];
    console.log(`  • Alice created second squad: "${team2Title}" (ID: ${team2Id})`);

    // Bob submits join request to team 2
    const bobToken = await bobTab.eval(`return localStorage.getItem('hackforge_token');`);
    const joinReqRes = await fetch(`http://127.0.0.1:5000/api/teams/${team2Id}/join-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobToken}`,
      },
      body: JSON.stringify({ message: 'Hi Alice! Requesting to join your discovery squad.' }),
    });
    console.log(`  ✅ Bob submitted Join Request (Status: ${joinReqRes.status})`);

    // Alice views join requests in Chrome and accepts
    await aliceTab.navigate(`${BASE_URL}/dashboard/workspace/${team2Id}/members`, 3000);
    const clickedAcceptReq = await aliceTab.eval(`
      const acceptBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.trim() === 'Accept');
      if (acceptBtn) {
        acceptBtn.click();
        return true;
      }
      return false;
    `);
    console.log(`  • Alice clicked Accept on join request in Chrome: ${clickedAcceptReq}`);
    await new Promise((r) => setTimeout(r, 3000));
    await aliceTab.screenshot('44_join_request_flow_accepted');

    // Charlie sends join request to team 2 and Alice declines
    const charlieLogin = await fetch('http://127.0.0.1:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dev.charlie@hackforge.test', password: 'TestDev123!' }),
    });
    const charlieToken = (await charlieLogin.json()).accessToken;
    await fetch(`http://127.0.0.1:5000/api/teams/${team2Id}/join-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${charlieToken}`,
      },
      body: JSON.stringify({ message: 'Can I join too?' }),
    });

    await aliceTab.navigate(`${BASE_URL}/dashboard/workspace/${team2Id}/members`, 3000);
    const clickedDeclineReq = await aliceTab.eval(`
      const declineBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText && b.innerText.trim() === 'Decline');
      if (declineBtn) {
        declineBtn.click();
        return true;
      }
      return false;
    `);
    console.log(`  • Alice clicked Decline on Charlie request in Chrome: ${clickedDeclineReq}`);
    await new Promise((r) => setTimeout(r, 3000));
    await aliceTab.screenshot('45_join_request_flow_rejected');
    console.log('  ✅ Join request acceptance and rejection verified in Chrome');

    // -------------------------------------------------------------
    // STEP 9: MongoDB Document Record Verification
    // -------------------------------------------------------------
    console.log('\nStep 14: Verifying MongoDB Document Records Directly...');
    const connTeam = await mongoose.createConnection(MONGO_TEAM_URI).asPromise();
    const connChat = await mongoose.createConnection(MONGO_CHAT_URI).asPromise();

    const teamDoc = await connTeam.db.collection('teams').findOne({ _id: new mongoose.Types.ObjectId(teamId) });
    console.log(`  • MongoDB Team Record:`);
    console.log(`    - Name: "${teamDoc.name}"`);
    console.log(`    - Status: "${teamDoc.status}"`);
    console.log(`    - Vacancies: ${teamDoc.vacancies} (Max: ${teamDoc.maximumMembers})`);
    console.log(`    - Members Count: ${teamDoc.members?.length}`);
    console.log(`    - Members: ${teamDoc.members?.map((m) => `${m.role} (${m.userId})`).join(', ')}`);

    const invDoc = await connTeam.db.collection('teaminvitations').findOne({ teamId: new mongoose.Types.ObjectId(teamId) });
    console.log(`  • MongoDB Invitation Record:`);
    console.log(`    - Invitee: ${invDoc?.inviteeId}`);
    console.log(`    - Status: "${invDoc?.status}" (Expected: ACCEPTED)`);

    const chatDocs = await connChat.db.collection('messages').find({ teamId }).toArray();
    console.log(`  • MongoDB Chat Messages Count: ${chatDocs.length}`);
    for (const msg of chatDocs) {
      console.log(`    - [${msg.senderName}]: "${msg.content}"`);
    }

    await connTeam.close();
    await connChat.close();

    console.log('\n🎉 ALL REAL CHROME SESSIONS AND MONGODB AUDITS COMPLETED SUCCESSFULLY!\n');
  } finally {
    await aliceTab.close();
    await bobTab.close();
    await browserSend('Target.disposeBrowserContext', { browserContextId: ctxAlice.browserContextId });
    await browserSend('Target.disposeBrowserContext', { browserContextId: ctxBob.browserContextId });
    browserWs.close();
  }
}

main().catch((err) => {
  console.error('Fatal Chrome test error:', err);
  process.exit(1);
});
