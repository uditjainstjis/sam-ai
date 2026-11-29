"use client";
// Shared pieces for the student side: data hook, top bar, loading state, burst, rich text.
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Logo, ThemeToggle, api, local } from "@/components/ui";
import type { Status } from "@/lib/mastery";
import type { ConceptState, Course, Push, Student } from "@/lib/types";

export type ConceptSummary = ConceptState & { status: Status };
export type StudentData = {
  student: Student;
  course: Course;
  pushes: Push[];
  summary: { mastered: number; total: number; avg: number; passed: boolean; learningGain: number | null; concepts: Record<string, ConceptSummary> };
};

/** GET api/student/<sid>; optional 6 s polling (skipped while the tab is hidden). A stale id goes back to /join. */
export function useStudent(sid: string, poll = false) {
  const router = useRouter();
  const [data, setData] = useState<StudentData | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setData(await api<StudentData>(`student/${sid}`)); setError(""); }
    catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      if (/not found/i.test(m)) { if (local.get("sam:student") === sid) local.set("sam:student", ""); router.replace("/join"); }
      else setError(m);
    }
  }, [sid, router]);
  useEffect(() => {
    load();
    if (!poll) return;
    const t = setInterval(() => { if (!document.hidden) load(); }, 6000);
    const back = () => { if (!document.hidden) load(); }; // fresh the moment you come back to the tab
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [load, poll]);
  return { data, setData, error };
}

export function TopBar({ sid, title }: { sid: string; title?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-ink-0/75 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Logo href={`/learn/${sid}`} />
        {title && <><span className="h-5 w-px shrink-0 bg-line" /><span className="min-w-0 truncate text-sm text-mute">{title}</span></>}
        <ThemeToggle className="ml-auto" />
      </div>
    </header>
  );
}

export const STATUS: Record<Status, { label: string; cls: string }> = {
  mastered: { label: "Mastered", cls: "text-lime bg-lime/12 border-lime/30" },
  learning: { label: "Learning", cls: "text-sky bg-sky/10 border-sky/25" },
  ready: { label: "Ready", cls: "text-violet bg-violet/10 border-violet/25" },
  locked: { label: "Locked", cls: "text-faint bg-ink-2 border-line" },
};

export const pct = (x: number | undefined) => `${Math.round((x ?? 0) * 100)}%`;

export function SamDot() {
  return (
    <span className="relative flex size-2.5 shrink-0" aria-hidden>
      <span className="absolute inset-0 animate-ping rounded-full bg-violet/60" />
      <span className="relative size-2.5 rounded-full bg-violet" />
    </span>
  );
}

/** Never a blank screen while the AI works: a status line that moves on, elapsed seconds, and a shimmer skeleton. */
export function Thinking({ lines, children }: { lines: string[]; children?: ReactNode }) {
  const [s, setS] = useState(0);
  useEffect(() => { const t = setInterval(() => setS(x => x + 1), 1000); return () => clearInterval(t); }, []);
  const line = lines[Math.min(Math.floor(s / 4), lines.length - 1)];
  return (
    <div className="card p-5" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <SamDot />
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={line} className="min-w-0 text-sm text-chalk/90" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {line}
          </motion.p>
        </AnimatePresence>
        <span className="ml-auto font-mono text-xs tabular-nums text-faint">{s}s</span>
      </div>
      {children ?? (
        <div className="mt-5 space-y-3">
          <div className="shimmer h-4 w-11/12 rounded-md" />
          <div className="shimmer h-4 w-2/3 rounded-md" />
          <div className="grid gap-2 pt-3">{[0, 1, 2, 3].map(i => <div key={i} className="shimmer h-12 rounded-xl" style={{ animationDelay: `${i * 0.12}s` }} />)}</div>
        </div>
      )}
    </div>
  );
}

const CONFETTI = ["var(--color-lime)", "var(--color-violet)", "var(--color-sky)", "var(--color-gold)", "var(--color-coral)"];
/** Confetti-like burst from the centre of the nearest positioned parent. Re-mount (change key) to fire again. */
export function Burst({ n = 30, spread = 1 }: { n?: number; spread?: number }) {
  const parts = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = (60 + Math.random() * 110) * spread;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, c: CONFETTI[i % 5], s: 5 + Math.random() * 6, r: (Math.random() - 0.5) * 540, round: i % 3 === 0 };
  }), [n, spread]);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10" aria-hidden>
      {parts.map((p, i) => (
        <motion.span key={i} className="absolute" style={{ width: p.s, height: p.round ? p.s : p.s * 0.45, left: -p.s / 2, top: -p.s / 2, background: p.c, borderRadius: p.round ? 99 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.3, rotate: 0 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 50 * spread], opacity: [1, 1, 0], scale: 1, rotate: p.r }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], times: [0, 0.6, 1] }} />
      ))}
    </div>
  );
}

// ---------- rich text ----------
/** Inline markdown: `code` and **bold**. */
export function inline(text: string): ReactNode {
  return text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g).map((t, i) =>
    t.startsWith("`") && t.endsWith("`") && t.length > 1 ? <code key={i}>{t.slice(1, -1)}</code>
      : t.startsWith("**") && t.endsWith("**") && t.length > 3 ? <strong key={i}>{t.slice(2, -2)}</strong>
        : <Fragment key={i}>{t}</Fragment>);
}

/** Block markdown for tutor replies: fenced code (even while still streaming), lists, headings, paragraphs. */
export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (l.trim().startsWith("```")) {
      const code: string[] = []; i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      i++;
      blocks.push(<pre key={i}><code>{code.join("\n")}</code></pre>);
    } else if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l), items: string[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, ""));
      const L = ordered ? "ol" : "ul";
      blocks.push(<L key={i}>{items.map((it, k) => <li key={k}>{inline(it)}</li>)}</L>);
    } else if (/^#{1,6}\s/.test(l)) {
      blocks.push(<p key={i} className="font-semibold text-chalk">{inline(l.replace(/^#+\s*/, ""))}</p>); i++;
    } else if (!l.trim()) i++;
    else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^\s*(```|[-*•]\s|\d+[.)]\s|#{1,6}\s)/.test(lines[i])) para.push(lines[i++]);
      blocks.push(<p key={i}>{inline(para.join(" "))}</p>);
    }
  }
  return <div className={`prose-sam ${className}`}>{blocks}</div>;
}

const CODE_LINE = /^(\s{2,}\S|(def|for|while|if|elif|else|return|class|import|from|try|except|print)\b|[A-Za-z_][\w.[\]]*\s*(=|\+=|-=|\*=)[^=]|[A-Za-z_][\w.]*\(.*\)\s*$|[\])}]\s*$)/;
/** Question text from the model: prose with code mixed in on its own lines. Code lines become a mono block that keeps newlines. */
export function QText({ text, className = "" }: { text: string; className?: string }) {
  if (text.includes("```")) return <Markdown text={text} className={className} />;
  const groups: { code: boolean; lines: string[] }[] = [];
  for (const l of text.split("\n")) {
    const g = groups.at(-1);
    if (!l.trim()) { if (g?.code) g.lines.push(l); continue; } // blank lines stay inside code, drop between prose
    const code = CODE_LINE.test(l) && !/\?\s*$/.test(l);
    if (g && g.code === code) g.lines.push(l); else groups.push({ code, lines: [l] });
  }
  return (
    <div className={`prose-sam ${className}`}>
      {groups.map((g, i) => g.code
        ? <pre key={i} className="text-[13px] leading-relaxed"><code>{g.lines.join("\n").replace(/\n+$/, "")}</code></pre>
        : <p key={i}>{inline(g.lines.join(" "))}</p>)}
    </div>
  );
}

// ---------- icons ----------
export const CheckIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const LockIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden><rect x="3" y="7" width="10" height="7" rx="2" fill="currentColor" /><path d="M5.5 7V5.5a2.5 2.5 0 015 0V7" stroke="currentColor" strokeWidth="1.6" /></svg>
);
export const PlayIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden><path d="M4 2.2v11.6L13.5 8z" fill="currentColor" /></svg>
);
export const Arrow = ({ size = 14, back = false }: { size?: number; back?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden className={back ? "rotate-180" : ""}><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
