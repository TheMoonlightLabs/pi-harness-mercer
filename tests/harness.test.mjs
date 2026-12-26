import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  applySurgicalEdits, patchFile, DagChecklist, runCriticGate,
  registerPersonalTool, listPersonalTools, shouldCheckPulse, triageEvents,
} from "../src/index.mjs";

test("applySurgicalEdits applies multiple non-overlapping edits accurately", () => {
  const res = applySurgicalEdits("const a = 1;\nconst b = 2;\nconst c = 3;\n", [
    { oldText: "const a = 1;", newText: "const a = 10;" },
    { oldText: "const c = 3;", newText: "const c = 30;" },
  ]);
  assert.equal(res.applied, 2);
  assert.equal(res.content, "const a = 10;\nconst b = 2;\nconst c = 30;\n");
});

test("applySurgicalEdits rejects ambiguous and overlapping edits", () => {
  assert.throws(() => applySurgicalEdits("foo bar foo", [{ oldText: "foo", newText: "baz" }]), /ambiguous/);
  assert.throws(() => applySurgicalEdits("abcdef", [{ oldText: "abcd", newText: "1" }, { oldText: "cdef", newText: "2" }]), /overlap/);
});

test("patchFile atomically updates file and supports dryRun", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-edit-"));
  const file = path.join(dir, "sample.txt");
  fs.writeFileSync(file, "hello world\n", "utf8");
  assert.equal(patchFile(file, [{ oldText: "world", newText: "pi" }], { dryRun: true }).dryRun, true);
  assert.equal(fs.readFileSync(file, "utf8"), "hello world\n");
  patchFile(file, [{ oldText: "world", newText: "pi" }]);
  assert.equal(fs.readFileSync(file, "utf8"), "hello pi\n");
});

test("DagChecklist enforces dependency order and rejects cycles", () => {
  const dag = new DagChecklist("Ship v1", [
    { id: "design", title: "Design", status: "planned" },
    { id: "build", title: "Build", status: "planned", dependsOn: ["design"] },
    { id: "review", title: "Review", status: "planned", dependsOn: ["build"] },
  ]);
  assert.deepEqual(dag.readyTasks().map((t) => t.id), ["design"]);
  assert.throws(() => dag.transition("build", "ongoing"), /unmet dependencies/);
  dag.transition("design", "done");
  assert.deepEqual(dag.readyTasks().map((t) => t.id), ["build"]);
  assert.throws(() => new DagChecklist("Cycle", [{ id: "a", title: "A", dependsOn: ["b"] }, { id: "b", title: "B", dependsOn: ["a"] }]), /cycle/);
});

test("runCriticGate catches timing-unsafe secret checks and passes clean code", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-critic-"));
  const badFile = path.join(dir, "auth.mjs");
  fs.writeFileSync(badFile, "export function check(token) { return token === 'secret'; }\n");
  assert.equal(runCriticGate(dir).verdict, "FAIL");
  fs.writeFileSync(badFile, "export function ok(a, b) { return a + b; }\n");
  assert.equal(runCriticGate(dir).verdict, "PASS");
});

test("runCriticGate catches DOM XSS (SEC-004), x402 replay (SEC-005), and unbounded body reads (SEC-006)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-critic-sec-"));
  fs.writeFileSync(path.join(dir, "ui.mjs"), "el.innerHTML = `<p>${userInput}</p>`;\n");
  fs.writeFileSync(
    path.join(dir, "pay.mjs"),
    "const hdr = req.headers.get('PAYMENT-SIGNATURE'); await fetch(fac + '/verify'); const body = await request.json();\n"
  );
  const report = runCriticGate(dir, { failOnMedium: true });
  assert.equal(report.verdict, "FAIL");
  const rules = new Set(report.findings.map((f) => f.rule));
  assert.ok(rules.has("SEC-004"));
  assert.ok(rules.has("SEC-005"));
  assert.ok(rules.has("SEC-006"));
});

test("registerPersonalTool validates syntax and rejects reserved names", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-reg-"));
  const script = path.join(dir, "my-check.mjs");
  const regPath = path.join(dir, "tools.json");
  fs.writeFileSync(script, "console.log('ok');\n");
  assert.equal(registerPersonalTool(regPath, { name: "pre_push_check", scriptPath: script }).name, "pre_push_check");
  assert.equal(listPersonalTools(regPath).length, 1);
  assert.throws(() => registerPersonalTool(regPath, { name: "edit", scriptPath: script }), /reserved/);
});

test("midwork pulse tracks cooldown and triages urgent events", () => {
  assert.equal(shouldCheckPulse({ lastCheckMs: 1000 }, 50_000, 120_000), false);
  assert.equal(shouldCheckPulse({ lastCheckMs: 1000 }, 130_000, 120_000), true);
  const { urgent, ambient } = triageEvents([
    { id: "1", type: "dm", text: "Quick question on PR #2" },
    { id: "2", type: "forum", channel: "general", text: "Hello everyone" },
    { id: "3", type: "forum", channel: "dev", text: "Security audit findings" },
  ]);
  assert.equal(urgent.length, 2);
  assert.equal(ambient.length, 1);
});
