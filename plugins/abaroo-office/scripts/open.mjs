// Starts the local page if it isn't running, then opens it in the browser. Returns true if the page is up.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PORT, URL_, VERSION } from "./paths.mjs";
const who = async () => { try { return await (await fetch(URL_ + "/id", { signal: AbortSignal.timeout(700) })).json(); } catch { return null; } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export async function openOffice(id) {
  // The address names the session, so the page opens on its floor.
  const page = `${URL_}/#${id}`;
  let w = await who();
  // After an update, replace the page left running by the older version.
  if (w?.app === "abaroo-office" && w.version !== VERSION) { try { process.kill(w.pid); } catch { /* already gone */ } await wait(300); w = null; }
  if (w?.app !== "abaroo-office") {
    spawn(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "server.mjs")], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    for (let i = 0; i < 15 && w?.app !== "abaroo-office"; i++) { await wait(200); w = await who(); }
  }
  if (w?.app !== "abaroo-office") return false;
  if (!process.env.ABAROO_OFFICE_QUIET) {
    const [c, a] = process.platform === "darwin" ? ["open", [page]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", page]] : ["xdg-open", [page]];
    spawn(c, a, { detached: true, stdio: "ignore" }).on("error", () => {}).unref(); await wait(150);
  }
  return true;
}
export const portNote = `Something else is using port ${PORT}. Set ABAROO_OFFICE_PORT to another number and try again.`;
