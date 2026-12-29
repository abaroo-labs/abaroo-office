import { homedir } from "node:os";
import { join } from "node:path";
// Events and on/off choices live in the plugin's own data folder, which survives updates.
const data = process.env.ABAROO_OFFICE_DATA || process.env.CLAUDE_PLUGIN_DATA || join(homedir(), ".claude", "plugins", "data", "abaroo-office");
export const LOG = join(data, "log"), ON = join(data, "on"), PORT = +(process.env.ABAROO_OFFICE_PORT || 4788);
export const VERSION = "1.3.0", URL_ = `http://127.0.0.1:${PORT}`;
