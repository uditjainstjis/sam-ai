"use client";
// The concept studio: Explain (personalised animated explainer) · Practice · Ask Sam · Flashcards, plus the held-out before/after checks.
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Player from "@/components/Player";
import { Bar, Button, Empty, api, apiStream, local } from "@/components/ui";
import { AskSam } from "@/components/learn/AskSam";
import { CheckRun } from "@/components/learn/Check";
import { Flashcards } from "@/components/learn/Flashcards";
import { Practice } from "@/components/learn/Practice";
import { Arrow, Burst, CheckIcon, STATUS, TopBar, pct, useStudent, type StudentData } from "@/components/learn/kit";
import { allConcepts, status } from "@/lib/mastery";
import type { ConceptState } from "@/lib/types";

const TABS = [["explain", "Explain"], ["practice", "Practice"], ["ask", "Ask Sam"], ["cards", "Flashcards"]] as const;
type Tab = (typeof TABS)[number][0];
const EASE = [0.16, 1, 0.3, 1] as const;

export default function StudioPage() {
  return <Suspense fallback={<Shell />}><Studio /></Suspense>;
}

function Shell({ sid = "", title }: { sid?: string; title?: string }) {
  return (
    <div className="min-h-dvh">
      <TopBar sid={sid} title={title} />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pt-6" aria-busy>
        <div className="shimmer h-4 w-24 rounded-md" /><div className="shimmer h-9 w-2/3 rounded-lg" /><div className="shimmer h-2 w-full rounded-full" />
        <div className="shimmer mt-6 h-11 rounded-xl" /><div className="shimmer aspect-video rounded-2xl" />
      </div>
    </div>
  );
}

function Studio() {
  const { sid, cid } = useParams<{ sid: string; cid: string }>();
  const pushId = useSearchParams().get("push") ?? undefined;
  const { data, setData, error } = useStudent(sid);
  const [tab, setTab] = useState<Tab | null>(null);
  const [visited, setVisited] = useState<Tab[]>([]);
  const [check, setCheck] = useState<"pre" | "post" | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [explained, setExplained] = useState(false);
  const skipKey = `sam:skip-pre:${sid}:${cid}`;
  const [skipPre, setSkipPre] = useState(false);

  useEffect(() => { setSkipPre(local.get(skipKey) === "1"); }, [skipKey]);
  useEffect(() => { if (pushId) api("push-open", { studentId: sid, pushId }).catch(() => {}); }, [sid, pushId]);

  const push = data?.pushes.find(p => p.id === pushId);
  const current: Tab = tab ?? (push?.kind === "quiz" ? "practice" : "explain");
  useEffect(() => { setVisited(v => (v.includes(current) ? v : [...v, current])); }, [current]);

  if (error) return <div className="min-h-dvh"><TopBar sid={sid} /><p className="py-20 text-center text-sm text-coral">{error}</p></div>;
  if (!data) return <Shell sid={sid} />;
  const { course, student, summary } = data;
  const concept = allConcepts(course).find(c => c.id === cid);
  const mod = course.modules.find(m => m.concepts.some(c => c.id === cid));
  if (!concept) return <div className="min-h-dvh"><TopBar sid={sid} title={course.title} /><div className="mx-auto max-w-3xl px-4 pt-10"><Empty title="That concept isn't in your course" action={<Link href={`/learn/${sid}`} className="text-sm text-lime">Back to your path</Link>} /></div></div>;
  const cs = summary.concepts[cid];

  function patch(update: Partial<ConceptState>) {
    setData(d => {
      if (!d) return d;
      const next: ConceptState = { ...d.summary.concepts[cid], ...update };
      const st = { ...d.student, concepts: { ...d.student.concepts, [cid]: next } };
      return { ...d, student: st, summary: { ...d.summary, concepts: { ...d.summary.concepts, [cid]: { ...next, status: status(d.course, st, concept!) } } } } satisfies StudentData;
    });
  }

  const offerPre = !check && cs.pre == null && cs.attempts === 0 && !cs.seenVideo && !skipPre;
  const offerPost = !check && cs.status === "mastered" && cs.post == null;

  return (
    <div className="min-h-dvh pb-16">
      <TopBar sid={sid} title={course.title} />
      <main className="mx-auto max-w-3xl px-4 pt-5 sm:pt-8">
        <Link href={`/learn/${sid}`} className="focus-ring -ml-1 inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-sm text-mute hover:text-chalk"><Arrow back />Your path</Link>

        <header className="mt-3">
          {mod && <p className="text-xs text-faint">{mod.title}</p>}
          <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight sm:text-4xl">{concept.name}</h1>
          <div className="mt-4 flex items-center gap-3">
            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS[cs.status].cls}`}>{STATUS[cs.status].label}</span>
            <Bar value={cs.mastery} className="h-2 flex-1" />
            <span className="w-10 text-right font-mono text-sm tabular-nums text-mute">{pct(cs.mastery)}</span>
          </div>
          {cs.post != null && !check && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-lime/25 bg-lime/[.07] px-3 py-1 text-xs">
              <span className="text-lime"><CheckIcon size={12} /></span>
              {cs.pre != null ? <>Before <b className="tabular-nums">{pct(cs.pre)}</b> → After <b className="tabular-nums text-lime">{pct(cs.post)}</b></> : <>After-check <b className="tabular-nums text-lime">{pct(cs.post)}</b></>}
            </p>
          )}
        </header>

        <div className="mt-5 space-y-3">
          {push && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3 rounded-2xl border border-sky/30 bg-sky/[.07] p-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sky/20 text-xs font-semibold text-sky">{course.teacherName.trim()[0]?.toUpperCase()}</span>
              <div className="min-w-0 text-sm">
                <p className="font-medium text-sky">Your teacher sent this</p>
                <p className="mt-0.5 text-chalk/90">{push.teacherNote || push.title}</p>
              </div>
            </motion.div>
          )}
          {offerPre && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium">Before we start: 4 quick questions</p>
                <p className="mt-1 text-sm text-mute">So we can show you how much you learn. Guessing is fine; it never counts against you.</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="quiet" onClick={() => { local.set(skipKey, "1"); setSkipPre(true); }}>Skip</Button>
                <Button onClick={() => setCheck("pre")}>Take it · 1 min</Button>
              </div>
            </motion.div>
          )}
          {offerPost && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card flex flex-col gap-4 border-lime/30 p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium">You&apos;ve mastered this. Now see how far you came.</p>
                <p className="mt-1 text-sm text-mute">4 fresh questions you&apos;ve never seen{cs.pre != null ? `, compared with your ${pct(cs.pre)} before` : ""}.</p>
              </div>
              <Button className="shrink-0" onClick={() => setCheck("post")}>Take the after-check</Button>
            </motion.div>
          )}
        </div>

        {check && (
          <div className="mt-5">
            <CheckRun sid={sid} concept={concept} phase={check} pre={cs.pre}
              onRecorded={score => patch(check === "pre" ? { pre: score } : { post: score })}
              onClose={() => { if (check === "pre") { local.set(skipKey, "1"); setSkipPre(true); } setCheck(null); }} />
          </div>
        )}
        {/* Tabs stay mounted (hidden) during a check so an in-progress set, chat or deck is never lost. */}
        <div hidden={!!check}>
            <nav className="sticky top-14 z-20 -mx-4 mt-5 bg-ink-0/85 px-4 py-2 backdrop-blur-xl" aria-label="Study modes">
              <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-ink-1 p-1">
                {TABS.map(([k, label]) => (
                  <button key={k} onClick={() => setTab(k)} aria-current={current === k ? "page" : undefined}
                    className={`focus-ring relative h-10 rounded-xl text-[13px] font-medium transition-colors sm:text-sm ${current === k ? "text-ink-0" : "text-mute hover:text-chalk"}`}>
                    {current === k && <motion.span layoutId="tab-pill" className={`absolute inset-0 rounded-xl ${k === "ask" ? "bg-violet" : "bg-lime"}`} transition={{ duration: 0.3, ease: EASE }} />}
                    <span className="relative">{label}</span>
                  </button>
                ))}
              </div>
            </nav>

            <div className="mt-3">
              {current === "explain" && !check && (
                <motion.div key="explain" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="space-y-5">
                  <Player key={cid} title={concept.name} language={student.profile?.language}
                    start={() => { patch({ seenVideo: true }); return apiStream("explain", { studentId: sid, conceptId: cid, pushId }); }} onDone={() => setExplained(true)} />
                  <AnimatePresence>
                    {explained && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card flex items-center gap-4 border-lime/25 p-4">
                        <p className="min-w-0 flex-1 text-sm"><span className="font-medium">Got the idea?</span> <span className="text-mute">Lock it in with a few questions.</span></p>
                        <Button onClick={() => setTab("practice")}>Practise</Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {concept.objectives.length > 0 && (
                    <div className="card p-5">
                      <p className="text-xs uppercase tracking-wider text-faint">By the end you can</p>
                      <ul className="mt-3 space-y-2">
                        {concept.objectives.map(o => <li key={o} className="flex gap-2.5 text-sm text-chalk/90"><span className="mt-0.5 text-lime"><CheckIcon size={14} /></span>{o.replace(/^(the )?student (can|will)\s*/i, "").replace(/^./, x => x.toUpperCase())}</li>)}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}
              {/* Practice, chat and cards stay mounted once opened so switching tabs never loses your place. */}
              {visited.includes("practice") && (
                <div hidden={current !== "practice"}>
                  <Practice sid={sid} concept={concept} pushId={push?.kind === "quiz" ? pushId : undefined} mastery={cs.mastery} profile={student.profile} active={current === "practice"}
                    onState={(s, mastered) => { patch(s); if (mastered) setCelebrate(true); }} />
                </div>
              )}
              {visited.includes("ask") && <div hidden={current !== "ask"}><AskSam sid={sid} concept={concept} language={student.profile?.language} active={current === "ask"} /></div>}
              {visited.includes("cards") && (
                <div hidden={current !== "cards"}>
                  <Flashcards sid={sid} concept={concept} initial={student.cards.filter(c => c.conceptId === cid)} active={current === "cards"} />
                </div>
              )}
            </div>
        </div>
      </main>

      <AnimatePresence>
        {celebrate && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-ink-0/80 p-4 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            role="dialog" aria-modal aria-label={`You mastered ${concept.name}`}>
            <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 22 }}
              className="card grain relative w-full max-w-sm overflow-visible p-8 text-center">
              <Burst n={44} spread={1.6} />
              <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
                className="mx-auto grid size-20 place-items-center rounded-full bg-lime text-ink-0 shadow-[0_0_0_8px_rgba(200,242,90,.12),0_20px_50px_-10px_rgba(200,242,90,.7)]">
                <CheckIcon size={36} />
              </motion.div>
              <p className="mt-6 text-xs uppercase tracking-wider text-lime">Mastered</p>
              <p className="mt-1 font-serif text-4xl italic leading-tight">{concept.name}</p>
              <p className="mt-3 text-sm text-mute">That&apos;s real evidence, not a guess. {course.teacherName} can see it too.</p>
              <Button size="lg" className="mt-7 w-full" onClick={() => { setCelebrate(false); if (cs.post == null) setCheck("post"); }}>
                {cs.post == null ? "See how much you learnt" : "Keep going"}
              </Button>
              <button className="focus-ring mt-2 w-full rounded-lg py-2 text-sm text-mute hover:text-chalk" onClick={() => setCelebrate(false)}>Later</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

