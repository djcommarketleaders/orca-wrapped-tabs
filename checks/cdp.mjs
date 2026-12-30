// Usage: node checks/cdp.mjs checks/<file>.js  -> runs the file in Orca's window via the debug port, prints the result.
import { readFileSync } from 'node:fs';
const list = await (await fetch(`http://127.0.0.1:${process.env.ORCA_DEBUG_PORT || '9333'}/json`)).json();
const page = list.find(t => t.type === 'page' && t.url.includes('renderer/index.html'));
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await new Promise(r => ws.onopen = r);
const expr = readFileSync(process.argv[2], 'utf8');
const res = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
console.log(JSON.stringify(res.result?.result?.value ?? res.result, null, 1));
ws.close();
