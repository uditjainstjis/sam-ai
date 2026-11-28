"use client";
// Adaptive practice: one question at a time, instant feedback, mastery moves after every answer.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Bar, Button, Ring, api } from "@/components/ui";
import { difficultyFor } from "@/lib/mastery";
import type { Concept, ConceptState, LearnerProfile, QuizQuestion } from "@/lib/types";
import { Burst, Thinking, pct } from "./kit";
import { Question, normalize } from "./Question";

type QSet = { difficulty: 1 | 2 | 3; questions: QuizQuestion[] };
type Result = { q: QuizQuestion; picked: number; correct: boolean; trap: string | null };
const LEVEL = { 1: "Warm-up", 2: "Core", 3: "Stretch" } as const;
const CHEERS = ["Nailed it.", "Exactly right.", "Clean.", "That's the one.", "You've got this."];
const clampD = (d: unknown, fallback: 1 | 2 | 3): 1 | 2 | 3 => { const n = Math.round(Number(d)); return n >= 1 && n <= 3 ? (n as 1 | 2 | 3) : fallback; };

export function Practice({ sid, concept, pushId, mastery, profile, active, onState }: {
  sid: string; concept: Concept; pushId?: string; mastery: number; profile?: LearnerProfile; active: boolean;
  onState: (s: ConceptState, mastered: boolean) => void;
}) {
  const [set, setSet] = useState<QSet | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [live, setLive] = useState(mastery);
  const startM = useRef(mastery), feedback = useRef<HTMLDivElement>(null);

  async function load() {
    setLoading(true); setErr(""); setSet(null); setI(0); setResults([]); startM.current = live;
    try { const r = await api<QSet>("quiz", { studentId: sid, conceptId: concept.id, pushId, n: 5 }); setSet({ ...r, questions: normalize(r.questions) }); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setLoading(false);
  }
  const auto = useRef(false); // one auto-load per mount (StrictMode runs effects twice in dev)
  useEffect(() => { if (active && !auto.current) { auto.current = true; load(); } }, [active]);

  const q = set?.questions[i];
  const res = results[i];
  const finished = !!set && i >= set.questions.length;

  function pick(k: number) {
    if (!q || res) return;
    const correct = k === q.answer, trap = correct ? null : (q.traps?.[k] ?? null);
    setResults(r => [...r, { q, picked: k, correct, trap }]);
    setTimeout(() => feedback.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120); // on phones the feedback sits below the fold
    api<{ state: ConceptState; mastered: boolean }>("answer", { studentId: sid, conceptId: concept.id, correct, difficulty: clampD(q.difficulty, set!.difficulty), trap, q: q.q })
      .then(r => { setLive(r.state.mastery); onState(r.state, r.mastered); })
      .catch(e => setErr(e instanceof Error ? e.message : String(e)));
  }

  function next() {
    const n = i + 1;
    setI(n);
    if (n >= set!.questions.length) {
      const right = results.filter(r => r.correct).length;
      const log = [`Practice set on "${concept.name}" (${LEVEL[set!.difficulty]} level): ${right}/${results.length} correct. Mastery ${pct(startM.current)} -> ${pct(live)}.`,
        ...results.filter(r => !r.correct).map(r => `Missed: "${r.q.q.slice(0, 140)}" picked "${r.q.options[r.picked]}"${r.trap ? ` (misconception: ${r.trap})` : ""}`)].join("\n");
      api("memory", { studentId: sid, log }).catch(() => {});
    }
  }

  if (loading || (!set && !err)) {
    const lines = [`Writing ${concept.name} questions at your level…`, profile?.interests ? `Weaving in ${profile.interests.split(",")[0].trim()}…` : "Picking the tricky bits…", "Planting a few traps people fall into…", "Almost there…"];
    return <Thinking lines={lines} />;
  }
  if (err && !set) return (
    <div className="card p-6 text-center">
      <p className="text-sm text-coral">Sam couldn&apos;t write this set: {err}</p>
      <Button className="mt-4" onClick={load}>Try again</Button>
    </div>
  );
  if (!set) return null;

  if (finished) {
    const right = results.filter(r => r.correct).length, nd = difficultyFor(live);
    const traps = [...new Set(results.map(r => r.trap).filter(Boolean))] as string[];
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-6">
          <Ring value={right / results.length} size={104} stroke={9}>
            <div><div className="text-2xl font-semibold tabular-nums">{right}/{results.length}</div><div className="text-[11px] text-mute">correct</div></div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wider text-faint">Set complete</p>
            <p className="mt-1 text-xl font-semibold">{right === results.length ? "Flawless." : right >= results.length * 0.6 ? "Solid work." : "Good effort, this is how it sticks."}</p>
            <p className="mt-2 text-sm text-mute">Mastery <span className="tabular-nums text-chalk">{pct(startM.current)}</span> → <span className="tabular-nums text-lime">{pct(live)}</span></p>
          </div>
        </div>
        {traps.length > 0 && (
          <div className="mt-6 rounded-xl border border-violet/25 bg-violet/[.06] p-4">
            <p className="text-xs font-medium text-violet">Sam noticed, and will help you with:</p>
            <ul className="mt-2 space-y-1 text-sm text-chalk/90">{traps.map(t => <li key={t}>· {t}</li>)}</ul>
          </div>
        )}
        <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={load}>
          Next set{nd > set.difficulty ? " · a notch harder" : nd < set.difficulty ? " · a little gentler" : ""}
        </Button>
      </motion.div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <div className="flex gap-1.5" aria-label={`Question ${i + 1} of ${set.questions.length}`}>
          {set.questions.map((_, k) => (
            <span key={k} className={`h-1.5 w-5 rounded-full transition-colors ${k < results.length ? (results[k].correct ? "bg-lime" : "bg-coral") : k === i ? "bg-chalk" : "bg-ink-3"}`} />
          ))}
        </div>
        <span className="whitespace-nowrap text-xs text-faint">{LEVEL[set.difficulty]}</span>
        <div className="ml-auto flex w-24 shrink-0 items-center gap-2">
          <Bar value={live} className="flex-1" />
          <span className="w-8 text-right font-mono text-xs tabular-nums text-mute">{pct(live)}</span>
        </div>
      </div>

      <div className="relative p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div key={q!.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
            <Question q={q!} picked={res?.picked ?? null} onPick={pick} reveal />
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {res && (
            <motion.div ref={feedback} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }} className="mt-5 scroll-mb-4 space-y-3">
              {res.correct ? (
                <div className="relative rounded-xl border border-lime/30 bg-lime/[.07] p-4">
                  <Burst n={18} spread={0.6} />
                  <p className="font-semibold text-lime">{CHEERS[i % CHEERS.length]}</p>
                  {q!.why && <p className="mt-1 text-sm text-chalk/80">{q!.why}</p>}
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-line bg-ink-2 p-4">
                    <p className="text-sm font-medium">The answer is {"ABCD"[q!.answer]}.</p>
                    {q!.why && <p className="mt-1 text-sm text-chalk/80">{q!.why}</p>}
                  </div>
                  {res.trap && (
                    <div className="flex gap-3 rounded-xl border border-violet/30 bg-violet/[.07] p-4">
                      <span className="mt-0.5 text-violet" aria-hidden>✦</span>
                      <p className="text-sm"><span className="font-medium text-violet">Sam noticed a common mix-up:</span> <span className="text-chalk/90">&ldquo;{res.trap.replace(/\.$/, "")}&rdquo;</span> <span className="text-mute">Sam will come back to it.</span></p>
                    </div>
                  )}
                </>
              )}
              <Button size="lg" className="w-full" onClick={next}>{i + 1 < set.questions.length ? "Continue" : "See how you did"}</Button>
            </motion.div>
          )}
        </AnimatePresence>
        {err && <p className="mt-3 text-xs text-coral">{err}</p>}
      </div>
    </div>
  );
}
