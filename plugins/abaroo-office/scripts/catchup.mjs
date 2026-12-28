// When a session is switched on, fills in its last hour and any agents still running.
// Reads Claude Code's own logs, never changes them, and keeps the same few details as the recorder.
import { appendFileSync, existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { describe, outcome } from "./describe.mjs";
const HOUR = 36e5, file = (log, t) => join(log, new Date(t).toISOString().slice(0, 10) + ".jsonl");
const lines = (f) => { try { return readFileSync(f, "utf8").split("\n"); } catch { return []; } };
function* entries(f) { for (const l of lines(f)) if (l.includes('"timestamp"')) { let o; try { o = JSON.parse(l); } catch { continue; } if (o.timestamp) yield [Date.parse(o.timestamp), o, l]; } }
const tools = (o) => (Array.isArray(o.message?.content) ? o.message.content.filter((b) => b.type === "tool_use") : []);
export function catchUp({ id, log, now, dry }) {
  // Only fill time this session was not already recorded.
  const mine = [...lines(file(log, now - 864e5)), ...lines(file(log, now))].filter((l) => l.includes(id)).map((l) => JSON.parse(l)).filter((e) => e.s === id).sort((a, b) => a.t - b.t);
  const lastOn = mine.findLast((e) => e.k === "on"), lastOff = mine.findLast((e) => e.k === "off"), isOn = lastOn && (!lastOff || lastOff.t < lastOn.t);
  if (isOn && mine.some((e) => e.k === "past" && e.to === lastOn.t)) return [];
  const to = isOn ? lastOn.t : now, from = Math.max(to - HOUR, lastOff && lastOff.t < to ? lastOff.t : 0);
  const base = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  const dir = readdirSync(base).map((d) => join(base, d)).find((d) => existsSync(join(d, id + ".jsonl"))); if (!dir) return [];
  const out = [], inside = (t) => t > from && t < to; let root;
  const add = (t, x) => out.push({ t, s: id, p: root ? basename(root) : undefined, ...x });
  const seen = new Set(), launched = new Map(), msgs = [];
  const cmds = new Set();
  for (const [t, o, raw] of entries(join(dir, id + ".jsonl"))) {
    root ??= o.cwd; if (o.isSidechain) continue;
    for (const b of tools(o)) {
      if (seen.has(b.id)) continue; seen.add(b.id); if (b.name === "Agent") launched.set(b.id, t); if (!inside(t)) continue;
      const [x, f] = describe(b.name, b.input ?? {}, root, o.cwd); add(t, { k: "act", x, f });
      if (b.name === "SendMessage") msgs.push([t + 1, String(b.input.to ?? "").slice(0, 60)]);
      if (b.name === "TaskStop") add(t + 1, { k: "kill", to: String(b.input.task_id ?? "").slice(0, 60) });
    }
    const c = o.toolUseResult?.backgroundTaskId;
    if (c && inside(t)) { cmds.add(c); add(t, { k: "cmd", c, x: [...out].reverse().find((e) => e.k === "act" && !e.a)?.x ?? "Running a command" }); }
    if (raw.includes("<task-id>")) for (const [, d] of raw.matchAll(/<task-id>([\w-]+)</g)) if (cmds.delete(d)) add(t, { k: "cmdend", c: d });
    if (inside(t) && /^\[[^\]\n]+ [0-9a-f]{7,}\]/m.test(o.toolUseResult?.stdout ?? "")) add(t, { k: "commit" });
  }
  for (const [t, a] of msgs) add(t, { k: "msg", to: a });
  const sub = join(dir, id, "subagents");
  for (const m of existsSync(sub) ? readdirSync(sub).filter((f) => f.endsWith(".meta.json")) : []) {
    const f = join(sub, m.replace(".meta.json", ".jsonl")); let meta, touched; try { meta = JSON.parse(readFileSync(join(sub, m), "utf8")); touched = statSync(f).mtimeMs; } catch { continue; }
    if (touched < from) continue;
    const who = { a: m.slice(6, -10), r: meta.agentType, task: meta.description?.slice(0, 90) }, start = launched.get(meta.toolUseId), ids = new Set(); let lastT = 0, ended = true, any = false;
    const begin = (t) => { if (!any) { any = true; add(Math.max(from + 1, Math.min(t, start ?? t)), { ...who, k: "start" }); } };
    for (const [t, o] of entries(f)) for (const b of tools(o)) {
      if (ids.has(b.id) || (start && t < start)) continue; ids.add(b.id); lastT = t; ended = b.name === "SubagentHandback"; if (!inside(t)) continue;
      begin(t); const [x, n] = describe(b.name, b.input ?? {}, root, o.cwd); add(t, { ...who, k: "act", x, f: n });
      if (ended) { add(t + 1, { ...who, k: "back", o: outcome(b.input?.message) }); add(t + 2, { ...who, k: "stop" }); }
    }
    // Claude Code marks an agent finished when it stops, and clears the mark if it is sent back to work.
    if (meta.finished && any && !ended) add(lastT + 1, { ...who, k: "stop" });
    if (!meta.finished && !any && start && start < to) add(from + 1, { ...who, k: "start" });
    // Sent back to work but nothing done yet: show it at its desk from when it was messaged.
    const again = msgs.filter(([t, a]) => a === who.a && t > lastT).at(-1);
    if (!meta.finished && ended && again && lastT) add(again[0] + 1, { ...who, k: "start" });
  }
  out.sort((a, b) => a.t - b.t); out.unshift({ t: from + 1, s: id, p: root ? basename(root) : undefined, k: "past", to: isOn ? to : now });
  if (!dry) { const by = new Map(); for (const e of out) by.set(file(log, e.t), (by.get(file(log, e.t)) ?? "") + JSON.stringify(e) + "\n"); for (const [f, x] of by) appendFileSync(f, x, { mode: 0o600 }); }
  return out;
}
