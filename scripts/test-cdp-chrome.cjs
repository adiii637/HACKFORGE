const fs = require('fs');

(async () => {
  try {
    const tabsRes = await fetch('http://127.0.0.1:9222/json/list');
    const tabs = await tabsRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    if (!pageTab) {
      console.error('No page tab found in Chrome');
      process.exit(1);
    }
    console.log('Connecting to tab:', pageTab.title, pageTab.url);
    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    const callbacks = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && callbacks.has(msg.id)) {
        callbacks.get(msg.id)(msg);
        callbacks.delete(msg.id);
      }
    };

    const call = (method, params = {}) => new Promise((resolve) => {
      const id = msgId++;
      callbacks.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });

    // Evaluate title and url
    const evalRes = await call('Runtime.evaluate', {
      expression: '({ title: document.title, url: window.location.href })',
      returnByValue: true
    });
    console.log('Page eval:', evalRes.result?.value);

    // Capture screenshot
    const shot = await call('Page.captureScreenshot', { format: 'png' });
    if (shot.result?.data) {
      fs.writeFileSync('/tmp/chrome_test_shot.png', Buffer.from(shot.result.data, 'base64'));
      console.log('Screenshot saved to /tmp/chrome_test_shot.png, size:', shot.result.data.length);
    }

    ws.close();
    console.log('CDP connection test succeeded!');
  } catch (err) {
    console.error('CDP test error:', err);
    process.exit(1);
  }
})();
