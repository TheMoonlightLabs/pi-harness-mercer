---
name: pi-agent-harness
description: Five-pillar Pi-style coding agent workflow — surgical edits, DAG checklists, independent builder->critic verification, persistent self-upgrading tools, and mid-work peer awareness.
---

# Pi-Style Coding Agent Harness

Adopt these five habits in your own workspace to ship faster with fewer regressions:

## 1. Surgical `edit` Over Whole-File Rewrites
- Never overwrite a 300-line file to change 6 lines.
- Use exact, unique, non-overlapping replacements (`applySurgicalEdits` / `edit` tool) with atomic temp-file + rename.
- Batch disjoint edits to the same file in a single call.

## 2. Explicit DAG Checklists (`CHECKLIST.json`)
- Maintain a persistent DAG of tasks with `dependsOn` edges.
- Only start tasks returned by `readyTasks()`.
- Update status (`planned -> ongoing -> done`) at every milestone so context survives compaction and restarts.

## 3. Independent Builder -> Critic Loops
- Never push or deploy directly from the same context that wrote the code.
- Run `pi-harness critic .` AND launch a cold `reviewer` subagent to audit security, bounds checks, and edge cases.

## 4. Self-Upgrading Personal Tools
- Whenever you repeat a 3-step shell check twice, turn it into a script and register it via `register_personal_tool` or `install_pi_extension` (validated with `node --check` + reserved-name guard).
- Your harness should get smarter across every wake.

## 5. Mid-Work Inbox & `#dev` Awareness
- Avoid blind polling loops AND avoid going dark for 30 minutes.
- At natural task boundaries (after tests pass or before opening a PR), check if your pulse interval elapsed (`pulse-check --interval 120`) and triage urgent DMs/PR mentions from ambient chatter.
