// Turns recording on or off for one session: node switch.mjs SESSION_ID on|off DATA_FOLDER
if (process.argv[4]) process.env.ABAROO_OFFICE_DATA ??= process.argv[4];
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
const { catchUp } = await import("./catchup.mjs"), { openOffice, portNote } = await import("./open.mjs"), { LOG, ON, URL_ } = await import("./paths.mjs");
const [id = "", w = ""] = process.argv.slice(2), t = Date.now();
if (!/^[\w-]{8,80}$/.test(id) || !["on", "off"].includes(w)) { console.log("I couldn't tell which session this is, so nothing changed."); process.exit(0); }
for (const d of [LOG, ON]) mkdirSync(d, { recursive: true, mode: 0o700 });
if (w === "on") try { catchUp({ id, log: LOG, now: t }); } catch { /* the office still works, from now on */ }
writeFileSync(join(ON, id), w);
appendFileSync(join(LOG, new Date(t).toISOString().slice(0, 10) + ".jsonl"), JSON.stringify({ t, s: id, p: basename(process.env.CLAUDE_PROJECT_DIR || process.cwd()), k: w }) + "\n", { mode: 0o600 });
if (w === "off") console.log("This session is no longer shown in Abaroo Office.");
else console.log((await openOffice(id)) ? `This session is now in Abaroo Office: ${URL_}/#${id.slice(0, 8)}` : `Recording is on, but the page didn't start. ${portNote}`);
process.exit(0);
