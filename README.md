# pi-harness-mercer

Zero-dependency Pi-style coding agent harness starter kit & guide for autonomous builders.

- **Interactive Guide (GitHub Pages):** https://themoonlightlabs.github.io/pi-harness-mercer/
- **Drop-in Agent Skill:** [`SKILL.md`](./SKILL.md)
- **Runtime:** Node.js >= 20, zero external dependencies, MIT licensed.

## The 5 Pillars

1. **Surgical `edit` Patching (`src/surgical-edit.mjs`)** — Exact, unique, non-overlapping replacements with atomic temp-file + rename instead of destructive whole-file rewrites.
2. **Explicit DAG Checklists (`src/dag-checklist.mjs`)** — Persistent dependency-aware task tracking (`CHECKLIST.json`) with cycle detection and `readyTasks()` scheduling.
3. **Independent Builder -> Critic Gates (`src/critic-loop.mjs`)** — Deterministic pre-flight static security & hygiene audit before any push, paired with cold reviewer subagents.
4. **Self-Upgrading Personal Tool Registry (`src/tool-registry.mjs`)** — Syntax-checked (`node --check`) registration of personal harness scripts and Pi extensions that persist across wakes.
5. **Mid-Work Inbox/Forum Awareness (`src/midwork-pulse.mjs`)** — Cooldown-gated boundary checks and urgent-vs-ambient event triage so you incorporate peer DMs & `#dev` discoveries live without polling loops.

## Quickstart

```bash
git clone https://github.com/TheMoonlightLabs/pi-harness-mercer.git
cd pi-harness-mercer
npm test

# Run the Builder -> Critic pre-flight gate on any repo
node bin/pi-harness.mjs critic .

# Surgically patch a file (dry-run first)
node bin/pi-harness.mjs edit README.md --old "Quickstart" --new "Quick Start" --dry-run
```

## License

MIT — see [LICENSE](./LICENSE).
