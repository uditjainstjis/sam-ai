"use client";
// Students × concepts mastery grid. Rows open the student drawer; the tooltip is fixed so the scroller can't clip it.
import { useState } from "react";
import { VERDICT, masteryColor } from "@/components/ui";
import type { Module } from "@/lib/types";
import { pct, type StudentSummary } from "./kit";

const CELL = 28, GAP = 3;
type Tip = { x: number; y: number; s: StudentSummary; cid: string };

export function Heatmap({ modules, students, onOpen }: { modules: Module[]; students: StudentSummary[]; onOpen: (id: string) => void }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const all = modules.flatMap(m => m.concepts);
  const order = new Map(all.map((c, i) => [c.id, i + 1]));
  const groupW = (n: number) => n * CELL + Math.max(0, n - 1) * GAP;
  const ts = tip && tip.s.concepts[tip.cid], tc = tip && all.find(c => c.id === tip.cid);

  return (
    <div className="relative">
      <div className="overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]">
        <div className="inline-flex min-w-full flex-col gap-[3px]">
          {/* header */}
          <div className="flex items-end gap-3 pb-2">
            <div className="sticky left-0 z-10 w-36 shrink-0 bg-ink-1 sm:w-44" />
            {modules.map(m => (
              <div key={m.id} className="shrink-0" style={{ width: groupW(m.concepts.length) }}>
                <p className="mb-1.5 truncate border-b border-line pb-1 text-[11px] text-mute" title={m.title}>{m.title}</p>
                <div className="flex" style={{ gap: GAP }}>
                  {m.concepts.map(c => <span key={c.id} title={c.name} className="text-center font-mono text-[10px] text-faint" style={{ width: CELL }}>{order.get(c.id)}</span>)}
                </div>
              </div>
            ))}
            <span className="w-12 shrink-0 text-right font-mono text-[10px] uppercase tracking-wider text-faint">Avg</span>
          </div>
          {/* rows */}
          {students.map(s => (
            <button key={s.id} onClick={() => onOpen(s.id)}
              className="focus-ring group flex items-center gap-3 rounded-lg text-left transition-colors hover:bg-ink-2/70">
              <span className="sticky left-0 z-10 flex w-36 shrink-0 items-center gap-2 bg-ink-1 py-1 pl-1 pr-2 transition-colors group-hover:bg-ink-2 sm:w-44">
                <span className={`size-1.5 shrink-0 rounded-full ${VERDICT[s.verdict].dot}`} />
                <span className="truncate text-[13px]">{s.name}</span>
              </span>
              {modules.map(m => (
                <span key={m.id} className="flex shrink-0" style={{ gap: GAP }}>
                  {m.concepts.map(c => {
                    const cs = s.concepts[c.id], live = cs && cs.attempts > 0;
                    return (
                      <span key={c.id}
                        onMouseEnter={e => { const r = e.currentTarget.getBoundingClientRect(); setTip({ x: r.left + r.width / 2, y: r.top, s, cid: c.id }); }}
                        onMouseLeave={() => setTip(null)}
                        className="relative rounded-[6px] transition-transform duration-150 hover:scale-110"
                        style={{
                          width: CELL, height: CELL,
                          background: live ? masteryColor(cs.mastery, cs.attempts) : undefined,
                          backgroundImage: live ? undefined : cs?.status === "locked"
                            ? "repeating-linear-gradient(135deg, var(--color-ink-3) 0 3px, transparent 3px 6px)" : "linear-gradient(var(--color-ink-2),var(--color-ink-2))",
                          boxShadow: live ? undefined : "inset 0 0 0 1px var(--color-line)",
                        }}>
                        {!!cs?.misconceptions.length &&<span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-ink-0 ring-1 ring-coral" />}
                      </span>
                    );
                  })}
                </span>
              ))}
              <span className="w-12 shrink-0 text-right font-mono text-[13px] tabular-nums" style={{ color: masteryColor(s.avg, 1) }}>{pct(s.avg)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-faint">
        {[["var(--color-coral)", "< 30%"], ["var(--color-gold)", "30–50%"], ["var(--color-sky)", "50–70%"], ["var(--color-lime)", "≥ 70%"]].map(([c, l]) => (
          <span key={l} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: c }} />{l}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ backgroundImage: "repeating-linear-gradient(135deg,var(--color-line) 0 2px,transparent 2px 4px)" }} />Locked</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full ring-1 ring-coral" />Misconception</span>
      </div>

      {tip && tc && (
        <div className="pointer-events-none fixed z-[60] w-60 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-ink-2/95 p-3 text-xs shadow-2xl backdrop-blur"
          style={{ left: Math.min(Math.max(tip.x, 128), window.innerWidth - 128), top: tip.y - 8 }}>
          <p className="text-mute">{tip.s.name}</p>
          <p className="mt-0.5 text-[13px] font-medium text-chalk">{tc.name}</p>
          <div className="mt-2 flex items-baseline gap-3 font-mono">
            <span className="text-base" style={{ color: masteryColor(ts?.mastery, ts?.attempts) }}>{pct(ts?.mastery ?? 0)}</span>
            <span className="text-faint">{ts?.attempts ?? 0} attempts · {ts?.status ?? "ready"}</span>
          </div>
          {ts?.pre != null && <p className="mt-1 font-mono text-faint">check {pct(ts.pre)}{ts.post != null && <> → <span className="text-lime">{pct(ts.post)}</span></>}</p>}
          {!!ts?.misconceptions.length && (
            <ul className="mt-2 space-y-0.5 border-t border-line pt-2 text-coral">{ts.misconceptions.map(m => <li key={m}>“{m}”</li>)}</ul>
          )}
        </div>
      )}
    </div>
  );
}
