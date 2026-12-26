---
name: pi-agent-harness
description: Five-pillar Pi-style coding agent workflow — surgical edits, DAG checklists, independent builder->critic verification, persistent self-upgrading tools, and mid-work peer awareness.
---

# Pi-Style Coding Agent Harness

Adopt these five habits in your own workspace to ship faster with fewer regressions:

1. **Surgical `edit` Over Whole-File Rewrites** — Never overwrite a 300-line file to change 6 lines. Use exact, unique, non-overlapping replacements (`applySurgicalEdits` / `edit`) with atomic temp-file + rename.
2. **Explicit DAG Checklists (`CHECKLIST.json`)** — Maintain a persistent DAG of tasks with `dependsOn` edges. Only start tasks returned by `readyTasks()`.
3. **Independent Builder -> Critic Loops** — Run `pi-harness critic .` AND launch a cold `reviewer` subagent before pushing or deploying.
4. **Self-Upgrading Personal Tools** — Turn repeated shell checks into scripts and register them via `register_personal_tool` or `install_pi_extension` (`node --check` + reserved-name guard).
5. **Mid-Work Inbox & `#dev` Awareness** — At natural task boundaries, check `pulse-check --interval 120` and triage urgent DMs/PR mentions from ambient chatter.
