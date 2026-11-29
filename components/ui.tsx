"use client";
import Link from "next/link";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";

/** Sam's mark: an S of two arcs (teacher, student) with the AI spark between them. */
export function Mark({ size = 28, className = "" }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/sam-mark.png" width={size} height={size} alt="" aria-hidden className={`rounded-[22%] ring-1 ring-white/10 ${className}`} />;
}

/** Auto (follows the device) → Light → Dark. Stored per browser; app/layout.tsx applies it before first paint. */
const THEMES = ["auto", "light", "dark"] as const;
type Theme = (typeof THEMES)[number];
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [t, setT] = useState<Theme>("auto");
  useEffect(() => { const v = local.get("sam:theme"); if (v === "light" || v === "dark") setT(v); }, []);
  function next() {
    const n = THEMES[(THEMES.indexOf(t) + 1) % 3];
    setT(n); local.set("sam:theme", n);
    if (n === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = n;
  }
  const label = { auto: "Theme: auto (follows your device)", light: "Theme: light", dark: "Theme: dark" }[t];
  return (
    <button onClick={next} aria-label={label} title={label}
      className={`focus-ring inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-mute transition-colors hover:bg-ink-2 hover:text-chalk ${className}`}>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
        {t === "light" ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : t === "dark" ? <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
          : <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" /></>}
      </svg>
    </button>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="focus-ring inline-flex items-center gap-2.5 rounded-lg">
      <Mark />
      <span className="text-[19px] font-semibold tracking-tight">Sam</span>
    </Link>
  );
}

type BtnProps = ComponentProps<"button"> & { variant?: "primary" | "ghost" | "quiet" | "danger"; size?: "sm" | "md" | "lg"; loading?: boolean };
export function Button({ variant = "primary", size = "md", loading, className = "", children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: "bg-lime text-ink-0 hover:brightness-110 shadow-[0_0_0_1px_rgba(200,242,90,.4),0_8px_24px_-8px_rgba(200,242,90,.45)]",
    ghost: "bg-ink-2 text-chalk border border-line hover:border-faint hover:bg-ink-3",
    quiet: "text-mute hover:text-chalk hover:bg-ink-2",
    danger: "bg-coral/15 text-coral border border-coral/30 hover:bg-coral/25",
  }[variant];
  const s = { sm: "h-8 px-3 text-[13px] rounded-lg", md: "h-10 px-4 text-sm rounded-xl", lg: "h-12 px-6 text-[15px] rounded-xl" }[size];
  return (
    <button {...rest} disabled={disabled || loading}
      className={`focus-ring inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none ${v} ${s} ${className}`}>
      {loading && <Spinner />}{children}
    </button>
  );
}

export const Spinner = ({ className = "" }: { className?: string }) => (
  <span className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} aria-hidden />
);

export const VERDICT = {
  passed: { label: "Passed", color: "text-lime", bg: "bg-lime/12 border-lime/30", dot: "bg-lime" },
  "on-track": { label: "On track", color: "text-sky", bg: "bg-sky/10 border-sky/25", dot: "bg-sky" },
  "needs-help": { label: "Needs help", color: "text-gold", bg: "bg-gold/10 border-gold/30", dot: "bg-gold" },
  "at-risk": { label: "At risk", color: "text-coral", bg: "bg-coral/10 border-coral/30", dot: "bg-coral" },
} as const;

export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

export function VerdictChip({ v }: { v: keyof typeof VERDICT }) {
  const x = VERDICT[v];
  return <Chip className={`${x.bg} ${x.color}`}><span className={`size-1.5 rounded-full ${x.dot}`} />{x.label}</Chip>;
}

/** Mastery colour scale used everywhere (heatmap, bars, map nodes). */
export function masteryColor(m: number | undefined, attempts = 0) {
  if (!attempts && !m) return "var(--color-ink-3)";
  if (m! >= 0.7) return "var(--color-lime)";
  if (m! >= 0.5) return "var(--color-sky)";
  if (m! >= 0.3) return "var(--color-gold)";
  return "var(--color-coral)";
}

export function Ring({ value, size = 120, stroke = 10, children, color = "var(--color-lime)" }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-ink-3)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} style={{ transition: "stroke-dashoffset 1s var(--ease-out-expo)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color, className = "" }: { value: number; color?: string; className?: string }) {
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-ink-3 ${className}`}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, background: color ?? masteryColor(value, 1) }} />
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card grid place-items-center gap-3 px-6 py-14 text-center">
      <Mark size={40} />
      <p className="text-lg font-medium">{title}</p>
      {body && <p className="max-w-sm text-sm text-mute">{body}</p>}
      {action}
    </div>
  );
}

export const ago = (t: number) => {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

// ---------- client data helpers ----------
// Calls that are safe to repeat get one retry after a dropped connection (flaky event Wi-Fi). Not "answer"/"push": they'd double-count.
const RETRYABLE = new Set(["outline", "course-save", "seed-class", "remark", "quiz", "check", "cards", "profile", "memory", "voice", "check-result"]);
export async function api<T = any>(path: string, body?: unknown): Promise<T> {
  const init: RequestInit = body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  let r: Response;
  try { r = await fetch(`/api/${path}`, init); }
  catch (e) {
    if (body !== undefined && !RETRYABLE.has(path.split("/")[0])) throw e;
    await new Promise(res => setTimeout(res, 800));
    r = await fetch(`/api/${path}`, init);
  }
  const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j as T;
}

export async function* apiStream(path: string, body: unknown, signal?: AbortSignal): AsyncGenerator<string> {
  const r = await fetch(`/api/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
  const rd = r.body.getReader(), dec = new TextDecoder();
  for (;;) { const { done, value } = await rd.read(); if (done) return; yield dec.decode(value, { stream: true }); }
}

export const local = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
};
