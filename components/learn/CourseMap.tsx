"use client";
// The course as a winding path: one section per module, one node per concept, coloured by status and mastery.
import { motion } from "motion/react";
import Link from "next/link";
import { Ring, masteryColor } from "@/components/ui";
import type { Course } from "@/lib/types";
import { CheckIcon, LockIcon, PlayIcon, type ConceptSummary } from "./kit";

const ROW = 168, AMP = 24; // px between nodes, % sway either side of centre
const xAt = (i: number) => 50 + Math.sin(i * 1.15) * AMP;

export function CourseMap({ sid, course, concepts, nextId }: { sid: string; course: Course; concepts: Record<string, ConceptSummary>; nextId?: string }) {
  let n = 0; // global index so the path keeps swaying across modules
  return (
    <div className="space-y-6">
      {course.modules.map((m, mi) => {
        const start = n; n += m.concepts.length;
        const got = m.concepts.filter(c => concepts[c.id]?.status === "mastered").length;
        const h = (m.concepts.length - 1) * ROW + 160;
        const pts = m.concepts.map((_, i) => ({ x: xAt(start + i), y: i * ROW + 72 }));
        // Path runs from under a node's label to just above the next node, so it never crosses text.
        const seg = (i: number) => {
          const a = pts[i], b = pts[i + 1], y1 = a.y + (m.concepts[i].name.length > 18 ? 76 : 60) + (m.concepts[i].id === nextId ? 14 : 0), y2 = b.y - 40, mid = (y1 + y2) / 2;
          return `M${a.x} ${y1} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${y2}`;
        };
        return (
          <section key={m.id} className="card overflow-hidden">
            <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
              <span className="font-mono text-[11px] text-faint">{String(mi + 1).padStart(2, "0")}</span>
              <h3 className="min-w-0 flex-1 truncate font-medium">{m.title}</h3>
              <span className={`text-xs tabular-nums ${got === m.concepts.length ? "text-lime" : "text-mute"}`}>{got}/{m.concepts.length}</span>
            </header>
            <div className="relative mx-auto max-w-[340px]" style={{ height: h }}>
              <svg className="absolute inset-0 size-full" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden>
                {pts.slice(0, -1).map((_, i) => {
                  const done = concepts[m.concepts[i].id]?.status === "mastered";
                  return (
                    <g key={i}>
                      <path d={seg(i)} fill="none" stroke="var(--color-line)" strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      {done && <motion.path d={seg(i)} fill="none" stroke="var(--color-lime)" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke"
                        initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }} />}
                    </g>
                  );
                })}
              </svg>
              {m.concepts.map((c, i) => (
                <Node key={c.id} href={`/learn/${sid}/c/${c.id}`} name={c.name} s={concepts[c.id]} next={c.id === nextId}
                  style={{ left: `${pts[i].x}%`, top: pts[i].y }} delay={i * 0.06} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Node({ href, name, s, next, style, delay }: { href: string; name: string; s?: ConceptSummary; next: boolean; style: React.CSSProperties; delay: number }) {
  const st = s?.status ?? "locked", m = s?.mastery ?? 0;
  return (
    <motion.div className="absolute w-36 -translate-x-1/2 -translate-y-[30px]" style={style}
      initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.3, delay, ease: [0.16, 1, 0.3, 1] }}>
      <Link href={href} className={`focus-ring group flex flex-col items-center gap-2 rounded-2xl text-center ${st === "locked" ? "opacity-50 hover:opacity-80" : ""}`}>
        <span className="relative grid size-[60px] place-items-center">
          {next && <motion.span className="absolute inset-[-6px] rounded-full border-2 border-lime/60" animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0, 0.7] }} transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }} aria-hidden />}
          {st === "mastered" ? (
            <span className="grid size-[60px] place-items-center rounded-full bg-lime text-ink-0 shadow-[0_0_0_4px_rgba(200,242,90,.15),0_10px_30px_-8px_rgba(200,242,90,.6)] transition-transform group-hover:scale-105"><CheckIcon size={26} /></span>
          ) : st === "learning" ? (
            <span className="grid size-[60px] place-items-center rounded-full bg-ink-2 transition-transform group-hover:scale-105">
              <Ring value={m} size={60} stroke={5} color={masteryColor(m, 1)}><span className="text-[13px] font-semibold tabular-nums">{Math.round(m * 100)}</span></Ring>
            </span>
          ) : st === "ready" ? (
            <span className="grid size-[60px] place-items-center rounded-full border-2 border-violet/50 bg-ink-2 text-violet shadow-[0_0_24px_-6px_rgba(161,150,255,.5)] transition-transform group-hover:scale-105"><PlayIcon size={18} /></span>
          ) : (
            <span className="grid size-[60px] place-items-center rounded-full border border-line bg-ink-1 text-faint"><LockIcon size={18} /></span>
          )}
        </span>
        <span className={`line-clamp-3 text-[13px] leading-tight ${st === "mastered" ? "text-chalk" : st === "locked" ? "text-mute" : "text-chalk/90"} group-hover:text-chalk`}>
          {next && <span className="block text-[10px] font-semibold uppercase tracking-wider text-lime">Up next</span>}{name}
        </span>
      </Link>
    </motion.div>
  );
}
