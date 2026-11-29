"use client";
// Small shared pieces for the teacher side: response types, top bar, icons, toast, step list, AI progress.
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Logo, Spinner, ThemeToggle } from "@/components/ui";
import type { ConceptState, Course, LearnEvent, LearnerProfile, Module, Push, Student } from "@/lib/types";
import type { Status } from "@/lib/mastery";
import type { Verdict } from "@/lib/verdict";

// ---------- API shapes (mirror app/api/[...slug]/route.ts) ----------
export type CourseCard = { id: string; title: string; level: string; code: string; published: boolean; createdAt: number; concepts: number };
export type StudentSummary = {
  id: string; name: string; profile?: LearnerProfile; memory: string[]; remark?: Student["remark"]; lastActive: number;
  mastered: number; total: number; avg: number; passed: boolean; verdict: Verdict; learningGain: number | null;
  concepts: Record<string, ConceptState & { status: Status }>; events: LearnEvent[];
};
export type ClassData = { course: Course; pushes: Push[]; students: StudentSummary[] };
export type Outline = { title: string; level: string; aim: string; modules: Module[] };
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const signedPts = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}`;

// ---------- chrome ----------
export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-ink-0/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo href="/teacher" />
        <span className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-mute">Teacher</span>
        <div className="ml-auto flex min-w-0 items-center gap-2">{children}<ThemeToggle /></div>
      </div>
    </header>
  );
}

const ic = (d: ReactNode) => function Icon({ className = "size-4" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{d}</svg>;
};
export const I = {
  copy: ic(<><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></>),
  check: ic(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  plus: ic(<path d="M12 5v14M5 12h14" />),
  x: ic(<path d="M6 6l12 12M18 6L6 18" />),
  up: ic(<path d="M6 15l6-6 6 6" />),
  down: ic(<path d="M6 9l6 6 6-6" />),
  arrow: ic(<path d="M5 12h14M13 6l6 6-6 6" />),
  back: ic(<path d="M19 12H5M11 6l-6 6 6 6" />),
  upload: ic(<><path d="M12 15V4M7 9l5-5 5 5" /><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></>),
  play: ic(<path d="M8 5.5v13l10.5-6.5z" />),
  pen: ic(<><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>),
  note: ic(<><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h5" /></>),
  link: ic(<><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>),
  send: ic(<path d="M4 12l16-8-6 16-2.5-6.5z" />),
  refresh: ic(<><path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4" /></>),
};

/** Violet four-point spark: marks anything Sam (the AI) wrote. */
export const Sparkle = ({ className = "size-3.5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={`text-violet ${className}`} fill="currentColor" aria-hidden>
    <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z" />
  </svg>
);

export function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback((text: string) => {
    navigator.clipboard?.writeText(text).then(() => { setCopied(text); setTimeout(() => setCopied(null), 1400); }, () => {});
  }, []);
  return { copied, copy };
}

export function useToast() {
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "err"; n: number } | null>(null);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3200); return () => clearTimeout(t); }, [msg]);
  const show = useCallback((text: string, tone: "ok" | "err" = "ok") => setMsg({ text, tone, n: Date.now() }), []);
  const node = (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {msg && (
          <motion.div key={msg.n} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl border border-line bg-ink-2/95 px-4 py-3 text-sm shadow-2xl backdrop-blur">
            <span className={`grid size-5 shrink-0 place-items-center rounded-full ${msg.tone === "ok" ? "bg-lime/15 text-lime" : "bg-coral/15 text-coral"}`}>
              {msg.tone === "ok" ? <I.check className="size-3" /> : <I.x className="size-3" />}
            </span>
            {msg.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
  return { show, node };
}

/** Vertical checklist for a multi-call job (demo builder). */
export function StepList({ steps, at, error }: { steps: string[]; at: number; error?: string | null }) {
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const state = i < at ? "done" : i === at ? (error ? "err" : "run") : "todo";
        return (
          <li key={s} className={`flex items-center gap-3 text-sm transition-colors ${state === "todo" ? "text-faint" : state === "err" ? "text-coral" : "text-chalk"}`}>
            <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${state === "done" ? "border-lime/40 bg-lime/15 text-lime" : state === "run" ? "border-violet/40 text-violet" : state === "err" ? "border-coral/40 text-coral" : "border-line"}`}>
              {state === "done" ? <I.check className="size-3" /> : state === "run" ? <Spinner className="size-2.5 border-[1.5px]" /> : state === "err" ? <I.x className="size-3" /> : null}
            </span>
            {s}
          </li>
        );
      })}
      {error && <p className="pl-8 text-xs text-coral/90">{error}</p>}
    </ol>
  );
}

const LINES = [
  "Reading your outline", "Finding the units", "Splitting topics into teachable concepts", "Writing what students should be able to do",
  "Working out which ideas depend on which", "Ordering concepts for a first-time learner", "Checking the map for gaps",
];
/** What the teacher sees while Sonnet structures the outline (15-40 s). */
export function StructuringState() {
  const [i, setI] = useState(0);
  const [secs, setSecs] = useState(0);
  const t0 = useRef(Date.now());
  useEffect(() => {
    const a = setInterval(() => setI(x => Math.min(x + 1, LINES.length - 1)), 4200);
    const b = setInterval(() => setSecs(Math.floor((Date.now() - t0.current) / 1000)), 1000);
    return () => { clearInterval(a); clearInterval(b); };
  }, []);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="relative grid size-8 place-items-center rounded-full bg-violet/10">
          <span className="absolute inset-0 animate-ping rounded-full bg-violet/20 [animation-duration:2s]" />
          <Sparkle className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <AnimatePresence mode="wait">
            <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
              className="truncate text-[15px] font-medium">{LINES[i]}…</motion.p>
          </AnimatePresence>
          <p className="font-mono text-xs text-faint">Sam is structuring the course · {secs}s</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
          {[3, 2, 3, 2].map((n, m) => (
            <motion.div key={m} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: m * 0.12 }} className="card space-y-3 p-4">
              <div className="shimmer h-3 w-1/3 rounded" />
              {Array.from({ length: n }, (_, k) => <div key={k} className="shimmer h-9 rounded-lg" style={{ animationDelay: `${k * 120}ms` }} />)}
            </motion.div>
          ))}
      </div>
    </div>
  );
}

export const enter = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } };
