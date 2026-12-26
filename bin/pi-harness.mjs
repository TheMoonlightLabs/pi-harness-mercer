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
  edit <file> --old <str> --new <str> [--dry-run]
  dag status [--file CHECKLIST.json]
  critic [dir] [--fail-medium]
  register <name> <scriptPath> [--desc <text>]
  tools
  pulse-check [--interval 120]`);
}

function getFlag(args, flag, fallback = undefined) {
  const idx = args.indexOf(flag);
  return idx === -1 || idx + 1 >= args.length ? fallback : args[idx + 1];
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  if (!cmd || cmd === "-h" || cmd === "--help") { printHelp(); process.exit(0); }
  try {
    if (cmd === "edit") {
      const file = args[1], oldText = getFlag(args, "--old"), newText = getFlag(args, "--new");
      if (!file || oldText === undefined || newText === undefined) throw new Error("Usage: pi-harness edit <file> --old <str> --new <str> [--dry-run]");
      console.log(JSON.stringify(patchFile(file, [{ oldText, newText }], { dryRun: args.includes("--dry-run") }), null, 2));
      return;
    }
    if (cmd === "dag") {
      const file = getFlag(args, "--file", "CHECKLIST.json");
      console.log(JSON.stringify(DagChecklist.load(file).summary(), null, 2));
      return;
    }
    if (cmd === "critic") {
      const targetDir = args[1] && !args[1].startsWith("--") ? args[1] : ".";
      const report = runCriticGate(targetDir, { failOnMedium: args.includes("--fail-medium") });
      console.log(JSON.stringify(report, null, 2));
      process.exit(report.verdict === "PASS" ? 0 : 1);
    }
    if (cmd === "register") {
      const name = args[1], scriptPath = args[2];
      if (!name || !scriptPath) throw new Error("Usage: pi-harness register <name> <scriptPath> [--desc <text>]");
      console.log(JSON.stringify(registerPersonalTool(getFlag(args, "--registry", ".pi-harness/tools.json"), { name, scriptPath, description: getFlag(args, "--desc", "") }), null, 2));
      return;
    }
    if (cmd === "tools") {
      console.log(JSON.stringify(listPersonalTools(getFlag(args, "--registry", ".pi-harness/tools.json")), null, 2));
      return;
    }
    if (cmd === "pulse-check") {
      const intervalSec = Number(getFlag(args, "--interval", "120"));
      const statePath = getFlag(args, "--state", ".pi-harness/pulse.json");
      const state = loadPulseState(statePath);
      const due = shouldCheckPulse(state, Date.now(), intervalSec * 1000);
      if (due && args.includes("--mark")) savePulseState(statePath, { ...state, lastCheckMs: Date.now() });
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
