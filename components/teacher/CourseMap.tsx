"use client";
// The course map: modules → concepts → objectives + prerequisite links. Editable when onChange is given.
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { masteryColor } from "@/components/ui";
import type { Concept, Module } from "@/lib/types";
import { I, pct } from "./kit";

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
const inline = "focus-ring w-full rounded-md bg-transparent px-1.5 py-0.5 -mx-1.5 outline-none transition-colors hover:bg-ink-3/60 focus:bg-ink-0";

export function CourseMap({ modules, onChange, stats }: { modules: Module[]; onChange?: (m: Module[]) => void; stats?: Record<string, number> }) {
  const edit = !!onChange;
  const [open, setOpen] = useState<string | null>(null);
  const all = modules.flatMap(m => m.concepts);
  const nameOf = (id: string) => all.find(c => c.id === id)?.name;
  const order = new Map(all.map((c, i) => [c.id, i + 1]));

  const setMod = (mi: number, f: (m: Module) => Module) => onChange?.(modules.map((m, i) => (i === mi ? f(m) : m)));
  const setConcept = (mi: number, ci: number, patch: Partial<Concept>) =>
    setMod(mi, m => ({ ...m, concepts: m.concepts.map((c, i) => (i === ci ? { ...c, ...patch } : c)) }));
  const move = (mi: number, d: -1 | 1) => {
    const next = [...modules]; [next[mi], next[mi + d]] = [next[mi + d], next[mi]]; onChange?.(next);
  };
  // Removing ids must also clear them from prereqs, or status() would lock dependants forever.
  const drop = (ids: string[], mods: Module[]) =>
    mods.map(m => ({ ...m, concepts: m.concepts.filter(c => !ids.includes(c.id)).map(c => ({ ...c, prereqs: c.prereqs.filter(p => !ids.includes(p)) })) }));
  const addConcept = (mi: number) => {
    const c: Concept = { id: uid("concept"), name: "New concept", summary: "", objectives: ["Student can "], prereqs: [] };
    setMod(mi, m => ({ ...m, concepts: [...m.concepts, c] })); setOpen(c.id);
  };

  return (
    <div className="space-y-4">
      {modules.map((m, mi) => (
        <motion.section key={m.id} layout="position" transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="card overflow-hidden">
          <header className="flex items-center gap-3 border-b border-line/70 px-4 py-3 sm:px-5">
            <span className="font-mono text-xs text-faint">{String(mi + 1).padStart(2, "0")}</span>
            {edit
              ? <input aria-label="Module title" value={m.title} onChange={e => setMod(mi, x => ({ ...x, title: e.target.value }))} className={`${inline} min-w-0 flex-1 font-medium`} />
              : <h3 className="min-w-0 flex-1 truncate font-medium">{m.title}</h3>}
            <span className="hidden text-xs text-faint sm:inline">{m.concepts.length} concepts</span>
            {edit && (
              <div className="flex shrink-0 items-center">
                <IconBtn label="Move module up" disabled={mi === 0} onClick={() => move(mi, -1)}><I.up /></IconBtn>
                <IconBtn label="Move module down" disabled={mi === modules.length - 1} onClick={() => move(mi, 1)}><I.down /></IconBtn>
                <IconBtn label="Delete module" danger onClick={() => onChange!(drop(m.concepts.map(c => c.id), modules).filter(x => x.id !== m.id))}><I.x /></IconBtn>
              </div>
            )}
          </header>

          <ul className="divide-y divide-line/50">
            {m.concepts.map((c, ci) => {
              const isOpen = open === c.id, s = stats?.[c.id];
              return (
                <li key={c.id} className="px-4 py-3 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-md bg-ink-3 font-mono text-[11px] text-mute">{order.get(c.id)}</span>
                    <div className="min-w-0 flex-1">
                      {edit
                        ? <input aria-label="Concept name" value={c.name} onChange={e => setConcept(mi, ci, { name: e.target.value })} className={`${inline} text-[15px]`} />
                        : <p className="text-[15px]">{c.name}</p>}
                      {!isOpen && c.summary && <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-mute">{c.summary}</p>}
                      {c.prereqs.length > 0 && !isOpen && (
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                          <I.link className="size-3" />
                          {c.prereqs.map(p => <span key={p} className="rounded border border-line px-1.5 py-px">{nameOf(p) ?? p}</span>)}
                        </p>
                      )}
                    </div>
                    {s != null && (
                      <div className="hidden w-24 shrink-0 pt-1.5 sm:block" title="Class average mastery">
                        <div className="h-1 overflow-hidden rounded-full bg-ink-3"><div className="h-full rounded-full" style={{ width: pct(s), background: masteryColor(s, 1) }} /></div>
                        <p className="mt-1 text-right font-mono text-[11px] text-faint">{pct(s)}</p>
                      </div>
                    )}
                    <IconBtn label={isOpen ? "Collapse" : edit ? "Edit details" : "Show objectives"} onClick={() => setOpen(isOpen ? null : c.id)}>
                      {isOpen ? <I.up /> : edit ? <I.pen /> : <I.down />}
                    </IconBtn>
                    {edit && <IconBtn label="Delete concept" danger onClick={() => onChange!(drop([c.id], modules))}><I.x /></IconBtn>}
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                        <div className="space-y-4 pb-1 pl-9 pt-3">
                          <Details c={c} edit={edit} all={all} order={order} onPatch={p => setConcept(mi, ci, p)} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
          {edit && (
            <button onClick={() => addConcept(mi)} className="focus-ring flex w-full items-center gap-2 border-t border-line/50 px-5 py-2.5 text-[13px] text-mute transition-colors hover:bg-ink-2 hover:text-chalk">
              <I.plus className="size-3.5" /> Add concept
            </button>
          )}
        </motion.section>
      ))}
      {edit && (
        <button onClick={() => onChange!([...modules, { id: uid("m"), title: "New module", concepts: [] }])}
          className="focus-ring flex w-full items-center justify-center gap-2 rounded-[18px] border border-dashed border-line py-4 text-sm text-mute transition-colors hover:border-faint hover:text-chalk">
          <I.plus /> Add module
        </button>
      )}
    </div>
  );
}

function Details({ c, edit, all, order, onPatch }: { c: Concept; edit: boolean; all: Concept[]; order: Map<string, number>; onPatch: (p: Partial<Concept>) => void }) {
  const label = "mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-faint";
  const candidates = all.filter(x => x.id !== c.id && !c.prereqs.includes(x.id));
  if (!edit) return (
    <>
      {c.summary && <p className="text-[13px] leading-relaxed text-mute">{c.summary}</p>}
      <div>
        <span className={label}>Students will be able to</span>
        <ul className="space-y-1 text-[13px] text-chalk/90">{c.objectives.map((o, i) => <li key={i} className="flex gap-2"><span className="text-lime">›</span>{o}</li>)}</ul>
      </div>
    </>
  );
  return (
    <>
      <label className="block">
        <span className={label}>Summary</span>
        <textarea value={c.summary} rows={2} onChange={e => onPatch({ summary: e.target.value })} className="field resize-y text-[13px] leading-relaxed" />
      </label>
      <div>
        <span className={label}>Objectives</span>
        <div className="space-y-1.5">
          {c.objectives.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input aria-label={`Objective ${i + 1}`} value={o} onChange={e => onPatch({ objectives: c.objectives.map((x, j) => (j === i ? e.target.value : x)) })} className="field py-1.5 text-[13px]" />
              <IconBtn label="Remove objective" danger onClick={() => onPatch({ objectives: c.objectives.filter((_, j) => j !== i) })}><I.x /></IconBtn>
            </div>
          ))}
          <button onClick={() => onPatch({ objectives: [...c.objectives, "Student can "] })} className="focus-ring inline-flex items-center gap-1.5 rounded-md px-1 text-[13px] text-mute hover:text-chalk">
            <I.plus className="size-3.5" /> Objective
          </button>
        </div>
      </div>
      <div>
        <span className={label}>Builds on</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {c.prereqs.map(p => (
            <span key={p} className="inline-flex items-center gap-1 rounded-md border border-line bg-ink-2 py-0.5 pl-2 pr-1 text-xs">
              <span className="font-mono text-faint">{order.get(p)}</span> {all.find(x => x.id === p)?.name ?? p}
              <button aria-label="Remove prerequisite" onClick={() => onPatch({ prereqs: c.prereqs.filter(x => x !== p) })} className="focus-ring rounded p-0.5 text-faint hover:text-coral"><I.x className="size-3" /></button>
            </span>
          ))}
          {candidates.length > 0 && (
            <select aria-label="Add prerequisite" value="" onChange={e => e.target.value && onPatch({ prereqs: [...c.prereqs, e.target.value] })}
              className="focus-ring h-7 max-w-full rounded-md border border-dashed border-line bg-transparent px-2 text-xs text-mute hover:text-chalk">
              <option value="">+ prerequisite</option>
              {candidates.map(x => <option key={x.id} value={x.id}>{order.get(x.id)}. {x.name}</option>)}
            </select>
          )}
        </div>
      </div>
    </>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`focus-ring grid size-8 shrink-0 place-items-center rounded-lg text-faint transition-colors hover:bg-ink-3 disabled:opacity-30 disabled:hover:bg-transparent ${danger ? "hover:text-coral" : "hover:text-chalk"}`}>
      {children}
    </button>
  );
}
