# Tests

Each test starts its own copy of the page with made-up sessions, checks it in Chrome, and stops it again. They never touch your real recordings.

```
npm install --no-save playwright-core
node tests/building.cjs & node tests/room.cjs & node tests/commands.cjs & node tests/states.cjs & node tests/notifications.cjs & wait
```
