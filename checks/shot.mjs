// Usage: node checks/shot.mjs <out.png>  -> full screenshot of Orca's window.
import { writeFileSync } from 'node:fs';
const list = await (await fetch(`http://127.0.0.1:${process.env.ORCA_DEBUG_PORT || '9333'}/json`)).json();
const page = list.find(t => t.type === 'page' && t.url.includes('renderer/index.html'));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: { format: 'png' } }));
const d = await new Promise(r => ws.onmessage = m => r(JSON.parse(m.data)));
writeFileSync(process.argv[2], Buffer.from(d.result.data, 'base64')); ws.close(); console.log('saved');
