// Shared by the live recorder and the catch-up: turns a tool call into an action and a file name, nothing more.
import { existsSync } from "node:fs";
import { basename, isAbsolute, relative, resolve } from "node:path";
export const outcome = (m) => { const v = /verdict:\W*([a-z ]+)/i.exec(m ?? "")?.[1].toLowerCase(); return !v ? undefined : /reject/.test(v) ? "rejected" : /change/.test(v) ? "changes" : /accept/.test(v) ? "accepted" : undefined; };
export function describe(tool, i, root, cwd) {
  // A name is kept only for a file that exists inside this project.
  const name = (p) => { if (!p) return; const a = isAbsolute(p) ? p : resolve(cwd ?? root, p), r = relative(root, a); return !r.startsWith("..") && !isAbsolute(r) && !/(^|\/)\.env/.test(r) && existsSync(a) ? basename(a) : undefined; };
  const inCmd = (c) => { for (const m of c.matchAll(/[\w@/.[\]()-]+\.(?:tsx?|mjs|css|md|sql|json)\b/g)) { const n = name(m[0]); if (n) return n; } };
  const act = (tool) => {
    if (tool === "Read") return ["Reading", name(i.file_path)];
    if (/^(Grep|Glob)$/.test(tool)) return ["Searching the code"];
    if (/^(Edit|Write|NotebookEdit)$/.test(tool)) return ["Editing", name(i.file_path ?? i.notebook_path) ?? (i.file_path && !existsSync(i.file_path) && !relative(root, i.file_path).startsWith("..") ? basename(i.file_path) : undefined)];
    if (/^Web/.test(tool)) return ["Researching the web"];
    if (tool === "Bash") {
      const c = String(i.command ?? "");
      if (/git (-C \S+ )?commit\b/.test(c)) return ["Committing"];
      if (/write_text|writeFile|\.write\(|sed -i|cat >+ ?[^&]|\btee /.test(c)) return ["Editing", inCmd(c)];
      if (/vitest|npm (run )?test|playwright|journeys/.test(c)) return ["Running tests"];
      if (/\btsc\b/.test(c)) return ["Checking it compiles"];
      if (/\b(cat|sed -n|head|tail|grep|rg|ls|find|wc)\b/.test(c)) return ["Reading", inCmd(c)];
      return ["Running a command"];
    }
    return [{ Agent: "Briefing an agent", SendMessage: "Messaging an agent", SubagentHandback: "Handing back", AskUserQuestion: "Asking you" }[tool] ?? "Using a tool"];
  };
  return act(tool);
}
