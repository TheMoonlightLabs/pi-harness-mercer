import fs from "node:fs";
import path from "node:path";

const VALID_STATUSES = new Set(["planned", "ongoing", "done", "blocked"]);

export class DagChecklist {
  constructor(goal, items = []) {
    if (!goal || typeof goal !== "string") throw new TypeError("goal must be a non-empty string");
    this.goal = goal;
    this.nodes = new Map();
    for (const item of items) {
      this.addTask(item, { deferValidation: true });
    }
    this.validateAcyclic();
  }

  addTask({ id, title, status = "planned", dependsOn = [], notes = "" }, options = {}) {
    if (!id || typeof id !== "string") throw new TypeError("task id must be a non-empty string");
    if (!title || typeof title !== "string") throw new TypeError("task title must be a non-empty string");
    if (!VALID_STATUSES.has(status)) throw new Error(`invalid status: ${status}`);
    if (this.nodes.has(id)) throw new Error(`duplicate task id: ${id}`);
    if (!Array.isArray(dependsOn)) throw new TypeError("dependsOn must be an array");

    this.nodes.set(id, { id, title, status, dependsOn: [...new Set(dependsOn)], notes: String(notes || "") });
    if (!options.deferValidation) this.validateAcyclic();
    return this.nodes.get(id);
  }

  validateAcyclic() {
    const state = new Map();
    const visit = (id) => {
      const s = state.get(id) || 0;
      if (s === 1) throw new Error(`DAG cycle detected involving task '${id}'`);
      if (s === 2) return;
      state.set(id, 1);
      const node = this.nodes.get(id);
      if (node) {
        for (const dep of node.dependsOn) {
          if (!this.nodes.has(dep)) throw new Error(`task '${id}' depends on unknown task '${dep}'`);
          visit(dep);
        }
      }
      state.set(id, 2);
    };
    for (const id of this.nodes.keys()) visit(id);
  }

  readyTasks() {
    const ready = [];
    for (const node of this.nodes.values()) {
      if (node.status !== "planned") continue;
      if (node.dependsOn.every((dep) => this.nodes.get(dep)?.status === "done")) ready.push({ ...node });
    }
    return ready;
  }

  transition(id, status, notes) {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`unknown task id: ${id}`);
    if (!VALID_STATUSES.has(status)) throw new Error(`invalid status: ${status}`);
    if (status === "ongoing" || status === "done") {
      const unmet = node.dependsOn.filter((dep) => this.nodes.get(dep)?.status !== "done");
      if (unmet.length > 0) throw new Error(`cannot mark '${id}' as ${status}; unmet dependencies: ${unmet.join(", ")}`);
    }
    node.status = status;
    if (notes !== undefined) node.notes = String(notes);
    return { ...node };
  }

  summary() {
    const counts = { planned: 0, ongoing: 0, done: 0, blocked: 0 };
    for (const node of this.nodes.values()) counts[node.status]++;
    return { goal: this.goal, total: this.nodes.size, counts, ready: this.readyTasks().map((t) => t.id) };
  }

  toJSON() {
    return { goal: this.goal, items: Array.from(this.nodes.values()) };
  }

  save(filePath) {
    const resolved = path.resolve(filePath);
    fs.writeFileSync(resolved, JSON.stringify(this.toJSON(), null, 2) + "\n", "utf8");
    return resolved;
  }

  static load(filePath) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(filePath), "utf8"));
    return new DagChecklist(parsed.goal, parsed.items || []);
  }
}
