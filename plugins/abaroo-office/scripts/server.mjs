// Shows the office on this computer only. Read-only: one page and one stream of events.
import http from "node:http";
import { closeSync, openSync, readFileSync, readSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LOG as log, PORT as port, VERSION } from "./paths.mjs";
const here = dirname(fileURLToPath(import.meta.url));
const HALF_HOUR = 18e5; let watching = 0, since = Date.now();
// Tidy up: events older than a week go, and the page stops after half an hour with nobody watching.
try { for (const f of readdirSync(log)) if (/^\d{4}-\d\d-\d\d\.jsonl$/.test(f) && Date.now() - Date.parse(f.slice(0, 10)) > 8 * 864e5) unlinkSync(join(log, f)); } catch { /* no log yet */ }
setInterval(() => { if (!watching && Date.now() - since > HALF_HOUR) process.exit(0); }, 6e4);
const day = (n) => join(log, new Date(Date.now() - n * 864e5).toISOString().slice(0, 10) + ".jsonl");
const read = (f, from) => { let n; try { n = statSync(f).size; } catch { return ["", from]; } if (n <= from) return ["", from];
  const b = Buffer.alloc(n - from), d = openSync(f, "r"); readSync(d, b, 0, b.length, from); closeSync(d);
  const end = b.lastIndexOf(10) + 1; return [b.subarray(0, end).toString(), from + end]; };
http.createServer((q, r) => {
  // Only this computer's own address: stops another website reaching the page through DNS tricks.
  if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(q.headers.host) || q.method !== "GET") return r.writeHead(403).end();
  if (q.url === "/id") return r.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ app: "abaroo-office", version: VERSION, pid: process.pid }));
  if (q.url === "/stream") {
    watching++;
    r.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
    const pos = new Map(), send = (f) => { const [x, p] = read(f, pos.get(f) ?? 0); pos.set(f, p); if (x) r.write("data: " + JSON.stringify(x.trim().split("\n")) + "\n\n"); };
    send(day(1)); send(day(0)); r.write("event: ready\ndata: 1\n\n");
    const a = setInterval(() => { send(day(1)); send(day(0)); }, 400), b = setInterval(() => r.write(": hi\n\n"), 15000);
    q.on("close", () => { clearInterval(a); clearInterval(b); watching--; since = Date.now(); }); return;
  }
  if (q.url.split("?")[0] !== "/") return r.writeHead(404).end();
  r.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'" });
  r.end(readFileSync(join(here, "office.html")));
}).listen(port, "127.0.0.1");
