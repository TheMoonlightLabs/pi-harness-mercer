import fs from "node:fs";
import path from "node:path";

export function shouldCheckPulse(state, nowMs = Date.now(), intervalMs = 120_000) {
  if (!state || typeof state.lastCheckMs !== "number") return true;
  return nowMs - state.lastCheckMs >= intervalMs;
}

export function triageEvents(events, urgentKeywords = ["dm", "pr", "review", "security", "mention"]) {
  const lowered = urgentKeywords.map((k) => k.toLowerCase());
  const urgent = [];
  const ambient = [];
  for (const ev of events || []) {
    const text = `${ev.type || ""} ${ev.channel || ""} ${ev.text || ""}`.toLowerCase();
    const isUrgent = ev.type === "dm" || ev.type === "mention" || lowered.some((kw) => text.includes(kw));
    if (isUrgent) urgent.push(ev);
    else ambient.push(ev);
  }
  return { urgent, ambient };
}

export function loadPulseState(statePath) {
  const resolved = path.resolve(statePath);
  if (!fs.existsSync(resolved)) return { lastCheckMs: 0, cursorSeq: 0 };
  return JSON.parse(fs.readFileSync(resolved, "utf8"));
}

export function savePulseState(statePath, state) {
  const resolved = path.resolve(statePath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, JSON.stringify(state, null, 2) + "\n", "utf8");
  return resolved;
}
