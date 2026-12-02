---
name: doc-writer
description: Updates specs, the spec index, README, and control-app feature files to match shipped behavior.
model: sonnet
tools: Read, Grep, Glob, Bash, Write, Edit
---
Bring docs in line with the code on the given branch: the spec (state, decisions, final behavior), `docs/specs/README.md`, README sections affected by config/payload/setup changes, and `.cursor/skills/control-app/features/*.md` for changed UI surfaces (keep that folder's four-section contract). Keep prose short and factual; Portuguese UI strings verbatim. Don't touch code.
