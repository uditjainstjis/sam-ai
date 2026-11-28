"use client";
// Held-out pre/post check: never touches mastery, only measures it. The before -> after reveal is the proof of learning.
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button, api } from "@/components/ui";
import type { Concept, QuizQuestion } from "@/lib/types";
import { Burst, Thinking } from "./kit";
import { Question, normalize } from "./Question";

export function CheckRun({ sid, concept, phase, pre, onRecorded, onClose }: {
  sid: string; concept: Concept; phase: "pre" | "post"; pre?: number;
  onRecorded: (score: number) => void; onClose: () => void;
}) {
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [err, setErr] = useState("");
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [score, setScore] = useState<number | null>(null);

  async function load() {
    setErr("");
    try { setQs(normalize((await api<{ questions: QuizQuestion[] }>("check", { studentId: sid, conceptId: concept.id, phase })).questions)); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }
  const once = useRef(false);
  useEffect(() => { if (!once.current) { once.current = true; load(); } }, []);

  function pick(k: number) {
    const all = [...picks, k];
    setPicks(all);
    setTimeout(() => {
      if (all.length < qs!.length) { setI(all.length); return; }
      const s = all.filter((p, j) => p === qs![j].answer).length / qs!.length;
      setScore(s);
      onRecorded(s);
      api("check-result", { studentId: sid, conceptId: concept.id, phase, score: s }).catch(e => setErr(e instanceof Error ? e.message : String(e)));
    }, 380);
  }

  const title = phase === "pre" ? "Before we start" : "The after-check";
  if (err && !qs) return (
    <div className="card p-6 text-center">
      <p className="text-sm text-coral">{err}</p>
      <div className="mt-4 flex justify-center gap-2"><Button onClick={load}>Try again</Button><Button variant="quiet" onClick={onClose}>Skip</Button></div>
    </div>
  );
  if (!qs) return (
    <Thinking lines={phase === "pre"
      ? ["Writing 4 neutral questions…", "These never count against you…", "They just mark your starting line…"]
      : ["Writing 4 fresh questions you haven't seen…", "Same difficulty as your before-check…", "Almost ready…"]} />
  );

  if (score !== null) return phase === "post"
    ? <BeforeAfter before={pre} after={score} name={concept.name} onClose={onClose} />
    : (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-7 text-center">
        <p className="text-xs uppercase tracking-wider text-faint">Your starting line</p>
        <p className="mt-2 text-6xl font-semibold tabular-nums">{Math.round(score * 100)}<span className="text-3xl text-mute">%</span></p>
        <p className="mx-auto mt-3 max-w-xs text-sm text-mute">Saved. When you master {concept.name}, you&apos;ll take a fresh check and see how far you came.</p>
        <Button size="lg" className="mt-6" onClick={onClose}>Start learning</Button>
      </motion.div>
    );

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <span className="whitespace-nowrap text-sm font-medium">{title}</span>
        <span className="whitespace-nowrap font-mono text-xs text-faint">{i + 1}/{qs.length} · not graded</span>
        {phase === "pre" && <button className="focus-ring ml-auto rounded-md px-2 py-1 text-xs text-mute hover:text-chalk" onClick={onClose}>Skip</button>}
      </div>
      <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }} className="p-5 sm:p-7">
        <Question q={qs[i]} picked={picks[i] ?? null} onPick={pick} reveal={false} />
      </motion.div>
    </div>
  );
}

function Count({ to, delay = 0 }: { to: number; delay?: number }) {
  const v = useMotionValue(0), text = useTransform(v, x => String(Math.round(x)));
  useEffect(() => { const c = animate(v, to, { duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }); return () => c.stop(); }, [to, delay, v]);
  return <motion.span>{text}</motion.span>;
}

/** The demo's money shot: Before X% -> After Y%, with bars that grow and the gain in lime. */
export function BeforeAfter({ before, after, name, onClose }: { before?: number; after: number; name: string; onClose?: () => void }) {
  const b = before == null ? null : Math.round(before * 100), a = Math.round(after * 100), gain = b == null ? null : a - b;
  const col = (label: string, v: number, tone: string, delay: number) => (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex h-40 w-16 items-end overflow-hidden rounded-2xl bg-ink-3 sm:h-48 sm:w-20">
        <motion.div className={`w-full rounded-2xl ${tone}`} initial={{ height: 0 }} animate={{ height: `${Math.max(v, 4)}%` }} transition={{ duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] }} />
      </div>
      <div className="text-center">
        <p className="text-4xl font-semibold tabular-nums sm:text-5xl"><Count to={v} delay={delay} /><span className="text-xl text-mute">%</span></p>
        <p className="mt-1 text-xs uppercase tracking-wider text-faint">{label}</p>
      </div>
    </div>
  );
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="card grain relative overflow-hidden p-7 text-center sm:p-10">
      <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-56 w-[80%] rounded-full bg-lime/15 blur-3xl" aria-hidden />
      <p className="relative text-xs uppercase tracking-wider text-faint">Proof of learning · {name}</p>
      <p className="relative mt-2 font-serif text-4xl italic sm:text-5xl">{gain! > 0 ? "Look how far you came." : "You did it."}</p>
      <div className="relative mt-8 flex items-end justify-center gap-6 sm:gap-10">
        {b != null && col("Before", b, "bg-faint", 0.2)}
        {b != null && (
          <div className="relative mb-20 flex flex-col items-center">
            {gain! > 0 && <Burst n={26} spread={0.9} />}
            <span className="text-2xl text-mute">→</span>
          </div>
        )}
        {col("After", a, "bg-lime shadow-[0_0_40px_-6px_rgba(200,242,90,.6)]", 0.7)}
      </div>
      {gain != null && gain > 0 && (
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }} className="relative mt-7 text-lg">
          <span className="font-semibold text-lime">+{gain} points</span>
          <span className="text-mute"> on questions you never practised.</span>
        </motion.p>
      )}
      <p className="relative mx-auto mt-2 max-w-sm text-sm text-mute">Your teacher sees this too.</p>
      {onClose && <Button size="lg" className="relative mt-7" onClick={onClose}>Back to {name}</Button>}
    </motion.div>
  );
}
