// Injects tab-wrap.css (and the header fitter) into every Orca window via the local debug port.
// Exit 0 = injected or already present in at least one window; 2 = Orca/port not reachable.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const port = process.env.ORCA_DEBUG_PORT || '9333';
let list;
try { list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { process.exit(2); }
const pages = list.filter(t => t.type === 'page' && /\/renderer\/[^/]*\.html/.test(t.url));
if (!pages.length) process.exit(2);
const expr = readFileSync(join(here, 'inject-template.js'), 'utf8').replace('__CSS__', JSON.stringify(readFileSync(join(here, 'tab-wrap.css'), 'utf8')));
const run = page => new Promise(resolve => {
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const done = v => { try { ws.close(); } catch {} resolve(v); };
  const timer = setTimeout(() => done('timeout'), 5000);
  ws.onerror = () => { clearTimeout(timer); done('error'); };
  ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } }));
  ws.onmessage = m => { clearTimeout(timer); const d = JSON.parse(m.data); done(d.result?.result?.value ?? 'failed'); };
});
const results = [];
for (const p of pages) results.push(`${p.url.split('/renderer/')[1]}: ${await run(p)}`);
console.log(results.join('\n'));
