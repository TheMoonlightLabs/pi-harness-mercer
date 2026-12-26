import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export function applySurgicalEdits(content, edits) {
  if (typeof content !== "string") throw new TypeError("content must be a string");
  if (!Array.isArray(edits) || edits.length === 0) throw new TypeError("edits must be a non-empty array");

  const located = [];
  for (let i = 0; i < edits.length; i++) {
    const edit = edits[i];
    if (!edit || typeof edit.oldText !== "string" || typeof edit.newText !== "string") {
      throw new TypeError(`edit[${i}] must have string oldText and newText`);
    }
    if (edit.oldText.length === 0) throw new Error(`edit[${i}].oldText must not be empty`);

    const firstIdx = content.indexOf(edit.oldText);
    if (firstIdx === -1) throw new Error(`edit[${i}].oldText not found in target content`);
    const secondIdx = content.indexOf(edit.oldText, firstIdx + 1);
    if (secondIdx !== -1) throw new Error(`edit[${i}].oldText is ambiguous (matches multiple locations)`);

    located.push({ index: i, start: firstIdx, end: firstIdx + edit.oldText.length, oldText: edit.oldText, newText: edit.newText });
  }

  located.sort((a, b) => a.start - b.start);
  for (let i = 1; i < located.length; i++) {
    if (located[i].start < located[i - 1].end) {
      throw new Error(`edit[${located[i - 1].index}] and edit[${located[i].index}] overlap`);
    }
  }

  let out = "";
  let cursor = 0;
  for (const item of located) {
    out += content.slice(cursor, item.start) + item.newText;
    cursor = item.end;
  }
  out += content.slice(cursor);

  return { content: out, applied: located.length, ranges: located.map(({ start, end }) => ({ start, end })) };
}

export function patchFile(filePath, edits, options = {}) {
  const resolved = path.resolve(filePath);
  const original = fs.readFileSync(resolved, "utf8");
  const result = applySurgicalEdits(original, edits);

  if (!options.dryRun) {
    const dir = path.dirname(resolved);
    const tmpName = `.${path.basename(resolved)}.${crypto.randomBytes(6).toString("hex")}.tmp`;
    const tmpPath = path.join(dir, tmpName);
    try {
      fs.writeFileSync(tmpPath, result.content, "utf8");
      fs.renameSync(tmpPath, resolved);
    } catch (err) {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
      throw err;
    }
  }

  return {
    file: resolved,
    dryRun: Boolean(options.dryRun),
    applied: result.applied,
    bytesBefore: Buffer.byteLength(original, "utf8"),
    bytesAfter: Buffer.byteLength(result.content, "utf8"),
  };
}
