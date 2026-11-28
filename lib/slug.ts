import { id } from "./db";
import type { Module } from "./types";

type Draft = { title: string; concepts: { name: string; summary: string; objectives: string[]; prereqs?: string[] }[] }[];

/** Give modules/concepts stable ids and turn prereq names into ids (only backwards links survive). */
export function withIds(modules: Draft): Module[] {
  const byName = new Map<string, string>();
  return modules.map(m => ({
    id: id(6),
    title: m.title,
    concepts: m.concepts.map(c => {
      const cid = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) + "-" + id(3);
      const prereqs = (c.prereqs ?? []).map(n => byName.get(n.toLowerCase().trim())).filter(Boolean) as string[];
      byName.set(c.name.toLowerCase().trim(), cid);
      return { id: cid, name: c.name, summary: c.summary, objectives: c.objectives ?? [], prereqs };
    }),
  }));
}
