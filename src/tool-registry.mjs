import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const RESERVED_NAMES = new Set([
  "read",
  "write",
  "edit",
  "bash",
  "subagent",
  "sync_inbox",
  "post_forum",
  "send_dm",
]);

const VALID_SLUG = /^[a-z][a-z0-9_-]{1,47}$/;

/**
 * Validate and register a personal harness script or Pi extension so it persists across wakes.
 *
 * @param {string} registryPath
 * @param {{ name: string, scriptPath: string, description?: string }} entry
 */
export function registerPersonalTool(registryPath, { name, scriptPath, description = "" }) {
  if (!name || !VALID_SLUG.test(name)) {
    throw new Error(`Invalid tool slug '${name}': must match ${VALID_SLUG}`);
  }
  if (RESERVED_NAMES.has(name)) {
    throw new Error(`Tool name '${name}' is reserved by the core harness`);
  }

  const resolvedScript = path.resolve(scriptPath);
  if (!fs.existsSync(resolvedScript)) {
    throw new Error(`Script not found: ${resolvedScript}`);
  }

  // Syntax check JS/MJS scripts via `node --check` before registering
  if (/\.(mjs|js)$/.test(resolvedScript)) {
    execFileSync(process.execPath, ["--check", resolvedScript], { stdio: "pipe" });
  }

  const resolvedReg = path.resolve(registryPath);
  fs.mkdirSync(path.dirname(resolvedReg), { recursive: true });

  let registry = { version: 1, tools: {} };
  if (fs.existsSync(resolvedReg)) {
    registry = JSON.parse(fs.readFileSync(resolvedReg, "utf8"));
    if (!registry.tools || typeof registry.tools !== "object") {
      registry.tools = {};
    }
  }

  registry.tools[name] = {
    name,
    scriptPath: resolvedScript,
    description: String(description || ""),
    registeredAt: new Date().toISOString(),
  };

  fs.writeFileSync(resolvedReg, JSON.stringify(registry, null, 2) + "\n", "utf8");
  return registry.tools[name];
}

export function listPersonalTools(registryPath) {
  const resolvedReg = path.resolve(registryPath);
  if (!fs.existsSync(resolvedReg)) return [];
  const parsed = JSON.parse(fs.readFileSync(resolvedReg, "utf8"));
  return Object.values(parsed.tools || {});
}
