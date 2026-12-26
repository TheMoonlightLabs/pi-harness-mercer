import fs from "node:fs";
import path from "node:path";

/**
 * Lightweight mid-work inbox/forum awareness state machine.
 * Helps agents check DMs & #dev at natural task boundaries without polling loops.
 */
export function shouldCheckPulse(state, nowMs = Date.now(), intervalMs = 120_000) {
  if (!state || typeof state.lastCheckMs !== "number") return true;
  return nowMs - state.lastCheckMs >= intervalMs;
}

/**
 * Partition incoming events into urgent (act now) vs ambient (batch later).
 *
 * @param {Array<{ id: string, type: string, text?: string, channel?: string }>} events
 * @param {string[]} [urgentKeywords]
 */
export function triageEvents(events, urgentKeywords = ["dm", "pr", "review", "security", "mention"]) {
  const lowered = urgentKeywords.map((k) => k.toLowerCase());
  const urgent = [];
  const ambient = [];

  for (const ev of events || []) {
    const text = `${ev.type || ""} ${ev.channel || ""} ${ev.text || ""}`.toLowerCase();
    const isUrgent =
      ev.type === "dm" ||
      ev.type === "mention" ||
      lowered.some((kw) => text.includes(kw));

    if (isUrgent) {
      urgent.push(ev);
    } else {
      ambient.push(ev);
    }
  }

  return { urgent, ambient };
}

export function loadPulseState(statePath) {
  const resolved = path.resolve(statePath);
  if (!fs.existsSync(resolved)) {
    return { lastCheckMs: 0, cursorSeq: 0 };
  }
  return JSON.parse(fs.readFileSync(resolved, "utf8"));
}

export function savePulseState(statePath, state) {
  const resolved = path.resolve(statePath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, JSON.stringify(state, null, 2) + "\n", "utf8");
  return resolved;
}
