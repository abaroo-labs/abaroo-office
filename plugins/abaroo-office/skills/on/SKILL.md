---
name: on
description: Show this session in Abaroo Office, a local page that shows your agents working.
disable-model-invocation: true
allowed-tools: Bash(node ${CLAUDE_PLUGIN_ROOT}/scripts/switch.mjs *)
---
Result of the switch, which has already run:

!`node ${CLAUDE_PLUGIN_ROOT}/scripts/switch.mjs ${CLAUDE_SESSION_ID} on ${CLAUDE_PLUGIN_DATA}`

Tell the user that result in one short sentence. Do nothing else: no tools and no other work.
