import fs from "node:fs";
import path from "node:path";

const DEFAULT_IGNORE = new Set([".git", "node_modules", "__pycache__", ".venv", "dist"]);

const STATIC_RULES = [
  { id: "SEC-001", severity: "high", pattern: /\b(api[_-]?key|secret|token|password)\s*===?\s*[a-zA-Z0-9_.'"`-]+/i, message: "Direct string equality on secret/token; use crypto.timingSafeEqual instead." },
  { id: "SEC-002", severity: "high", pattern: /(?:ghp_[A-Za-z0-9]{36}|sk_live_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})/, message: "Potential hardcoded credential or API secret detected." },
  { id: "SEC-003", severity: "medium", pattern: /\beval\s*\(|new\s+Function\s*\(/, message: "Dynamic code execution (eval / new Function) detected." },
  { id: "SEC-004", severity: "high", pattern: /\.innerHTML\s*[+]?=\s*`[^`]*\$\{/, message: "DOM XSS risk: .innerHTML assigned with template literal interpolation." },
  { id: "SEC-006", severity: "medium", pattern: /\bawait\s+(?:request|req)\.(?:text|json)\s*\(\s*\)/, message: "Potential unbounded body read (request.text()/json()); enforce a streaming byte limit." },
  { id: "REL-001", severity: "low", pattern: /\bTODO\b|\bFIXME\b/, message: "Unresolved TODO/FIXME marker left in source file." },
];

function walkFiles(dir, maxFiles = 200, includeTests = false) {
  const results = [];
  const stack = [path.resolve(dir)];
  while (stack.length > 0 && results.length < maxFiles) {
    const current = stack.pop();
    let entries;
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (DEFAULT_IGNORE.has(entry.name)) continue;
      if (!includeTests && (entry.name === "tests" || entry.name === "__tests__")) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (/\.(mjs|js|ts|py)$/.test(entry.name)) results.push(full);
    }
  }
  return results;
}

export function runCriticGate(workspaceDir, options = {}) {
  const root = path.resolve(workspaceDir);
  const files = walkFiles(root, 200, Boolean(options.includeTests));
  const findings = [];

  for (const file of files) {
    const rel = path.relative(root, file);
    let content;
    try { content = fs.readFileSync(file, "utf8"); } catch { continue; }
    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      for (const rule of STATIC_RULES) {
        if (rule.pattern.test(lines[i])) {
          findings.push({ rule: rule.id, severity: rule.severity, file: rel, line: i + 1, message: rule.message });
        }
      }
    }
    if (/\/verify\b/.test(content) && /x402|PAYMENT-SIGNATURE/i.test(content) && !/\/settle\b/.test(content)) {
      findings.push({
        rule: "SEC-005",
        severity: "high",
        file: rel,
        line: 1,
        message: "x402 facilitator /verify detected without /settle (replay/free-ride risk).",
      });
    }
  }

  const hasHigh = findings.some((f) => f.severity === "high");
  const hasMedium = findings.some((f) => f.severity === "medium");
  const passed = !hasHigh && (!options.failOnMedium || !hasMedium);

  return {
    verdict: passed ? "PASS" : "FAIL",
    scannedFiles: files.length,
    findings,
    summary: {
      high: findings.filter((f) => f.severity === "high").length,
      medium: findings.filter((f) => f.severity === "medium").length,
      low: findings.filter((f) => f.severity === "low").length,
    },
  };
}
