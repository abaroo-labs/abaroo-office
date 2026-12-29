// Only records sessions you switched on: /abaroo-office:on in a session, or ABAROO_OFFICE=on when starting Claude.
// Writes one short line per Claude Code event for Abaroo Office. Never blocks and never prints.
// Keeps only: time, session id, agent, task title, action, file name, review outcome, project folder name.
// Never kept: commands, code, prompts, replies, findings, folder paths.
import { writeFileSync, appendFileSync, readFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, outcome } from "./describe.mjs";
import { LOG, ON } from "./paths.mjs";
const t = Date.now();
try {
  const h = JSON.parse(readFileSync(0, "utf8")), i = h.tool_input ?? {}, ev = h.hook_event_name;
  // Off unless switched on. A choice made inside the session wins over how it was started.
  if (!/^[\w-]{1,80}$/.test(h.session_id ?? "")) process.exit(0);
  const flag = join(ON, h.session_id);
  let state; try { state = readFileSync(flag, "utf8").trim(); } catch { state = undefined; }
  const fresh = state === undefined && process.env.ABAROO_OFFICE === "on";
  if (state !== "on" && !fresh) process.exit(0);
  let first = false;
  if (fresh) { mkdirSync(ON, { recursive: true, mode: 0o700 }); try { writeFileSync(flag, "on", { flag: "wx" }); first = true; } catch { /* another event got here first */ } }
  const root = process.env.CLAUDE_PROJECT_DIR || h.cwd;
  const a = h.agent_id, e = { t, s: h.session_id, a, r: a ? h.agent_type : undefined, p: basename(root) };
  if (a && h.transcript_path) try {
    const base = h.transcript_path.includes("/subagents/") ? dirname(h.transcript_path) : join(h.transcript_path.replace(/\.jsonl$/, ""), "subagents");
    e.task = JSON.parse(readFileSync(join(base, `agent-${a}.meta.json`), "utf8")).description?.slice(0, 90);
  } catch { /* not written yet; a later event carries it */ }
  const out = [], add = (x) => out.push(JSON.stringify({ ...e, ...x }));
  if (first) add({ k: "on", a: undefined, r: undefined, task: undefined });
  if (ev === "PreToolUse") {
    const [x, f] = describe(h.tool_name, i, root, h.cwd); add({ k: "act", x, f });
    if (h.tool_name === "SubagentHandback") add({ k: "back", o: outcome(i.message) });
    if (h.tool_name === "SendMessage") add({ k: "msg", to: String(i.to ?? "").slice(0, 60) });
    if (h.tool_name === "TaskStop") add({ k: "kill", to: String(i.task_id ?? "").slice(0, 60) });
    if (h.tool_name === "AskUserQuestion") add({ k: "ask", o: "question" });
  } else if (ev === "PostToolUse") {
    const o = h.tool_response, text = typeof o === "string" ? o : o?.stdout ?? "";
    if (h.tool_name === "Bash" && /git (-C \S+ )?commit\b/.test(i.command ?? "") && /^\[[^\]\n]+ [0-9a-f]{7,}\]/m.test(text)) add({ k: "commit" });
    if (h.tool_name === "Bash" && o?.backgroundTaskId) add({ k: "cmd", c: o.backgroundTaskId, x: describe("Bash", i, root, h.cwd)[0] });
    if (h.tool_name === "AskUserQuestion") add({ k: "said" });
  } else if (ev === "SubagentStart") add({ k: "start" });
  else if (ev === "SubagentStop") add({ k: "stop", o: outcome(h.last_assistant_message) });
  else if (ev === "Stop") add({ k: "turn", c: Array.isArray(h.background_tasks) ? h.background_tasks.filter((b) => b.type === "shell" && b.status === "running").map((b) => b.id) : undefined });
  // Says who is asking. Only the notification, a few seconds later, means a prompt is really on screen.
  else if (ev === "PermissionRequest") add({ k: "req" });
  else if (ev === "Notification") add({ k: "ask", o: "permission" });
  else if (ev === "StopFailure") add(a ? { k: "stop" } : { k: "ask", o: "error" });
  else if (ev === "UserPromptSubmit") { const d = /^\s*<task-notification>\s*<task-id>([\w-]+)</.exec(h.prompt ?? ""); if (d) add({ k: "cmdend", c: d[1] });
    add({ k: /^\s*(<task-notification|<agent-message|<system-reminder|Another Claude session)/.test(h.prompt ?? "") ? "wake" : "said" }); }
  else if (ev === "SessionEnd") add({ k: "bye" });
  if (out.length) { mkdirSync(LOG, { recursive: true, mode: 0o700 }); appendFileSync(join(LOG, new Date(t).toISOString().slice(0, 10) + ".jsonl"), out.join("\n") + "\n", { mode: 0o600 }); }
  // Started with ABAROO_OFFICE=on: open the page once, as /abaroo-office:on does.
  if (first) await (await import("./open.mjs")).openOffice(h.session_id);
} catch { /* the office must never get in the way */ }
process.exit(0);
