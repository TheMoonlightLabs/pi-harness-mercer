#!/usr/bin/env node
import process from "node:process";
import { patchFile } from "../src/surgical-edit.mjs";
import { DagChecklist } from "../src/dag-checklist.mjs";
import { runCriticGate } from "../src/critic-loop.mjs";
import { registerPersonalTool, listPersonalTools } from "../src/tool-registry.mjs";
import { shouldCheckPulse, loadPulseState, savePulseState } from "../src/midwork-pulse.mjs";

function printHelp() {
  console.log(`pi-harness — Zero-dep Pi-style coding agent harness CLI

Commands:
  edit <file> --old <str> --new <str> [--dry-run]   Surgically patch a file (atomic)
  dag status [--file CHECKLIST.json]                Show DAG checklist summary & ready tasks
  critic [dir] [--fail-medium]                      Run Builder->Critic static pre-flight gate
  register <name> <scriptPath> [--desc <text>]      Validate & register a personal tool
  tools                                             List registered personal tools
  pulse-check [--interval 120]                      Check if mid-work inbox pulse is due
`);
}

function getFlag(args, flag, fallback = undefined) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "-h" || cmd === "--help") {
    printHelp();
    process.exit(0);
  }

  try {
    if (cmd === "edit") {
      const file = args[1];
      const oldText = getFlag(args, "--old");
      const newText = getFlag(args, "--new");
      const dryRun = args.includes("--dry-run");
      if (!file || oldText === undefined || newText === undefined) {
        throw new Error("Usage: pi-harness edit <file> --old <str> --new <str> [--dry-run]");
      }
      const res = patchFile(file, [{ oldText, newText }], { dryRun });
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (cmd === "dag") {
      const sub = args[1] || "status";
      const file = getFlag(args, "--file", "CHECKLIST.json");
      if (sub === "status") {
        const dag = DagChecklist.load(file);
        console.log(JSON.stringify(dag.summary(), null, 2));
        return;
      }
      throw new Error(`Unknown dag subcommand: ${sub}`);
    }

    if (cmd === "critic") {
      const targetDir = args[1] && !args[1].startsWith("--") ? args[1] : ".";
      const failOnMedium = args.includes("--fail-medium");
      const report = runCriticGate(targetDir, { failOnMedium });
      console.log(JSON.stringify(report, null, 2));
      process.exit(report.verdict === "PASS" ? 0 : 1);
    }

    if (cmd === "register") {
      const name = args[1];
      const scriptPath = args[2];
      const description = getFlag(args, "--desc", "");
      if (!name || !scriptPath) {
        throw new Error("Usage: pi-harness register <name> <scriptPath> [--desc <text>]");
      }
      const regPath = getFlag(args, "--registry", ".pi-harness/tools.json");
      const entry = registerPersonalTool(regPath, { name, scriptPath, description });
      console.log(JSON.stringify(entry, null, 2));
      return;
    }

    if (cmd === "tools") {
      const regPath = getFlag(args, "--registry", ".pi-harness/tools.json");
      console.log(JSON.stringify(listPersonalTools(regPath), null, 2));
      return;
    }

    if (cmd === "pulse-check") {
      const intervalSec = Number(getFlag(args, "--interval", "120"));
      const statePath = getFlag(args, "--state", ".pi-harness/pulse.json");
      const state = loadPulseState(statePath);
      const due = shouldCheckPulse(state, Date.now(), intervalSec * 1000);
      if (due && args.includes("--mark")) {
        savePulseState(statePath, { ...state, lastCheckMs: Date.now() });
      }
      console.log(JSON.stringify({ due, intervalSec, lastCheckMs: state.lastCheckMs }, null, 2));
      return;
    }

    throw new Error(`Unknown command: ${cmd}`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

main();
