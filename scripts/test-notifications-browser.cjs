const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = '/Users/AdityaRaj1/.gemini/antigravity/brain/a6d1e7e6-926e-4215-8383-188e63bcd7c5/e2e_screenshots';
const BASE_URL = 'http://127.0.0.1:5173';
const API_URL = 'http://127.0.0.1:5000/api';

async function testNotificationsInBrowser() {
  console.log('Connecting to Google Chrome via DevTools Protocol...');
  const tabsRes = await fetch('http://127.0.0.1:9222/json/list');
  const tabs = await tabsRes.json();
  const pageTab = tabs.find((t) => t.type === 'page');
  if (!pageTab) throw new Error('No page tab found in Chrome');

  const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));

  let msgId = 1;
  const callbacks = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && callbacks.has(msg.id)) {
      callbacks.get(msg.id)(msg.result);
      callbacks.delete(msg.id);
    }
  };

  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = msgId++;
      callbacks.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalInPage = async (expression) => {
    const res = await call('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    return res?.result?.value;
  };

  // 1. Authenticate Alice via API and set token in localStorage
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'leader.alice@hackforge.test', password: 'TestLeader123!' }),
  });
  const loginData = await loginRes.json();
  const token = loginData.accessToken || loginData.data?.accessToken;

  await evalInPage(`localStorage.setItem('hackforge_token', '${token}')`);

  // 2. Navigate to /dashboard/notifications
  await call('Page.navigate', { url: `${BASE_URL}/dashboard/notifications` });
  await new Promise((r) => setTimeout(r, 2000));

  // 3. Inspect notifications list in DOM
  const pageData = await evalInPage(`
    (() => {
      const title = document.querySelector('h1')?.innerText;
      const notifCards = Array.from(document.querySelectorAll('.glass-card'));
      const cardTexts = notifCards.slice(0, 5).map(c => c.innerText.replace(/\\n+/g, ' '));
      return {
        title,
        cardCount: notifCards.length,
        cardTexts
      };
    })()
  `);
  console.log('Browser Notifications Page Inspection:', JSON.stringify(pageData, null, 2));

  // 4. Capture screenshot
  const shot = await call('Page.captureScreenshot', { format: 'png' });
  if (shot?.data) {
    fs.writeFileSync(path.join(SCREENSHOT_DIR, '26_notifications_kafka_stream.png'), Buffer.from(shot.data, 'base64'));
    console.log('✅ Screenshot saved to 26_notifications_kafka_stream.png');
  }

  ws.close();
}

testNotificationsInBrowser().catch((err) => {
  console.error('Browser test failed:', err);
  process.exit(1);
});
