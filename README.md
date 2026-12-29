# Abaroo Office

Watch your Claude Code agents work in a live illustrated office. Each agent sits at a desk, a speech bubble shows what it is doing, and finished work is walked over to the orchestrator. Your own office lights up when something needs you.

It runs only on your computer, uses no tokens while you watch (its two commands add about 40 tokens to each session), and records nothing until you switch it on.

## Install

```
claude plugin marketplace add abaroo-labs/abaroo-office
claude plugin install abaroo-office@abaroo-office-marketplace
```

You need Node.js 18 or later. Tested on macOS only; Windows and Linux are untested.

## Use

| To | Do this |
|---|---|
| Show a session | `/abaroo-office:on` |
| Stop showing it | `/abaroo-office:off` |
| Show a session from the start | `ABAROO_OFFICE=on claude` (the page opens with your first message) |

The page is http://127.0.0.1:4788. Switching on also fills in that session's last hour, including agents already running. It opens on that session's own floor. Drag the bar at the bottom to look back. After `/clear`, switch on again.

To use another port, set `ABAROO_OFFICE_PORT` before starting Claude.

## The building

Every session you switch on gets its own floor. Click a floor to go into that session's office, and use **Exit to building**, Esc or your browser's Back button to come out. A floor turns pink when its session is waiting for you, the browser tab counts how many are, and the exit button tells you when another floor is. Two sessions in the same folder also show the start of their session id.

A floor goes when you switch the session off, when it ends, or after twelve hours of silence. Recent ones stay under "Earlier sessions".

## Notifications

Click **Turn on notifications** at the top of the page to hear when a session needs you: a permission, a question, an error, or a longer piece of work that has finished. Click a notification to open that session's floor.

- Keep an Abaroo Office tab open; it can be in the background.
- You won't get one for replies that took under a minute, or for a floor you're already looking at.
- They show the project folder's name and the agent's role, so they can be seen on a shared screen.
- If none appear, allow notifications for your browser in your computer's settings, and check Do Not Disturb or Focus.

## What it runs

- **Hooks:** for each Claude Code event, a small Node script (`scripts/recorder.mjs`) runs in the background. It exits at once unless the session is switched on, and it never blocks or changes what Claude does.
- **A local page:** switching on starts `scripts/server.mjs`, which listens only on 127.0.0.1, and opens your browser. It stops after about half an hour with nobody watching.
- **Files it reads:** for sessions you switch on, Claude Code's own session files in your Claude folder, to fill in the last hour. It never changes them.
- **Network:** nothing is sent or downloaded. There is no telemetry.

## Privacy

For sessions you switch on, it keeps: time, session id, project folder name, agent name, task title, action, file name, review outcome, and Claude Code's id for each background command. It does not keep commands, code, prompts, replies or review findings. Task titles are written by Claude and can mention what you are working on.

Everything stays in the plugin's data folder on your computer. The page makes no outside requests and answers only to your own computer. Events older than about a week are deleted when the page starts.

## Good to know

- When you approve a permission prompt, Claude Code doesn't announce it, so a floor stays pink until that agent's next step. For a long command, that can be when the command finishes.
- A terminal closed without ending its session can't say so. After half an hour of silence its floor shows "No news" instead of "working", and after twelve hours it goes.
- Labels for shell commands, such as "Editing" or "Running tests", are a best guess.
- During a long command, the last action stays on screen.
- `/abaroo-office:on` may not work if your home folder's path contains a space. `ABAROO_OFFICE=on claude` still does.
- The command machine lights up while a background command runs. After half an hour the office treats it as a server: the machine stays lit, but it's your turn again. If Claude is busy when a command ends, the light may stay on until Claude finishes its turn.
- Filling in the last hour reads Claude Code's own session files. Their format isn't documented and may change; if it does, live recording still works.

## Licence

MIT
