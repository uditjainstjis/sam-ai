"use client";
// Join a class with a code, then four questions so Sam knows how to teach you.
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { Button, Logo, ThemeToggle, api, local } from "@/components/ui";
import { Arrow } from "@/components/learn/kit";
import type { LearnerProfile, Student } from "@/lib/types";

type ClassInfo = { id: string; title: string; level: string; teacherName: string };
const EASE = [0.16, 1, 0.3, 1] as const;

const LANGS: { v: LearnerProfile["language"]; sample: string }[] = [
  { v: "English", sample: "Let's figure out stacks together." },
  { v: "Hinglish", sample: "Chalo, stacks ko saath mein samajhte hain." },
  { v: "Hindi", sample: "चलो, स्टैक को साथ में समझते हैं।" },
];
const STYLES: { v: LearnerProfile["style"]; title: string; preview: ReactNode }[] = [
  { v: "visual", title: "Show me", preview: (
    <svg viewBox="0 0 120 44" className="h-11 w-full" aria-hidden>
      {[0, 1, 2].map(i => <rect key={i} x={8 + i * 38} y="12" width="26" height="20" rx="5" fill="none" stroke="var(--color-sky)" strokeWidth="2" />)}
      <path d="M34 22h12M72 22h12" stroke="var(--color-lime)" strokeWidth="2" strokeLinecap="round" /><path d="M43 18l4 4-4 4M81 18l4 4-4 4" stroke="var(--color-lime)" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>) },
  { v: "examples", title: "Give me examples", preview: (
    <pre className="h-11 overflow-hidden font-mono text-[10px] leading-[14px] text-chalk/80"><span className="text-violet">s</span> = [1, 2]{"\n"}s.append(<span className="text-lime">3</span>){"\n"}<span className="text-faint"># [1, 2, 3]</span></pre>) },
  { v: "step-by-step", title: "Step by step", preview: (
    <div className="flex h-11 flex-col justify-center gap-1">{[1, 2, 3].map(i => <div key={i} className="flex items-center gap-1.5"><span className="grid size-3.5 place-items-center rounded-full bg-lime/20 text-[8px] font-bold text-lime">{i}</span><span className="h-1.5 rounded-full bg-ink-3" style={{ width: `${70 - i * 14}%` }} /></div>)}</div>) },
  { v: "story", title: "Tell me a story", preview: (
    <p className="h-11 font-serif text-[13px] italic leading-[15px] text-chalk/80">&ldquo;A pile of plates at a wedding: you only take from the top…&rdquo;</p>) },
];
const PACES: { v: LearnerProfile["pace"]; title: string; body: string }[] = [
  { v: "quick", title: "Quick", body: "Just the gist, then let me try" },
  { v: "steady", title: "Steady", body: "Explain, then practise, in balance" },
  { v: "deep", title: "Deep", body: "Every why, every edge case" },
];
const INTERESTS = ["Cricket", "Football", "Gaming", "Music", "Movies", "Anime", "Cooking", "Space", "Startups", "Art"];

export default function JoinPage() {
  return <Suspense fallback={<div className="min-h-dvh" />}><Join /></Suspense>;
}

function Join() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState((params.get("code") ?? "").toUpperCase().slice(0, 6));
  const [info, setInfo] = useState<ClassInfo | null>(null);
  const [codeErr, setCodeErr] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sid, setSid] = useState("");
  const [me, setMe] = useState<{ id: string; name: string; course: string; profiled: boolean } | null>(null);
  const [p, setP] = useState<LearnerProfile>({ language: "English", style: "visual", pace: "steady", interests: "", goal: "" });

  // Returning student on this device?
  useEffect(() => {
    const id = local.get("sam:student"); if (!id) return;
    api<{ student: Student; course: { title: string } }>(`student/${id}`)
      .then(d => setMe({ id, name: d.student.name, course: d.course.title, profiled: !!d.student.profile }))
      .catch(() => {});
  }, []);

  // Validate the code as soon as it's 6 characters.
  useEffect(() => {
    setInfo(null); setCodeErr("");
    if (code.length !== 6) return;
    let live = true;
    api<ClassInfo>(`code/${code}`).then(d => live && setInfo(d)).catch(e => live && setCodeErr(e.message));
    return () => { live = false; };
  }, [code]);

  async function join() {
    setBusy(true); setErr("");
    try {
      const st = await api<Student>("join", { code, name });
      local.set("sam:student", st.id); setSid(st.id); setStep(1);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }
  async function finish() {
    setBusy(true); setErr("");
    try { await api("profile", { studentId: sid, profile: p }); router.push(`/learn/${sid}`); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  }
  const toggleInterest = (x: string) => {
    const list = p.interests.split(",").map(s => s.trim()).filter(Boolean);
    setP({ ...p, interests: (list.includes(x) ? list.filter(s => s !== x) : [...list, x]).join(", ") });
  };
  const picked = (x: string) => p.interests.split(",").map(s => s.trim()).includes(x);

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] max-w-[140vw] -translate-x-1/2 rounded-full bg-violet/15 blur-3xl" aria-hidden />
      <header className="relative mx-auto flex h-16 max-w-xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-2">{step > 0 && <Dots step={step} />}<ThemeToggle /></div>
      </header>

      <main className="relative mx-auto max-w-xl px-4 pb-16 pt-6 sm:pt-12">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.28, ease: EASE }}>
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">Join your <span className="font-serif font-normal italic text-lime">class</span></h1>
                  <p className="mt-3 text-mute">Your teacher shared a 6-letter code. Sam will teach you your way, toward what your teacher wants you to learn.</p>
                </div>

                {me && (
                  <button onClick={() => { if (me.profiled) router.push(`/learn/${me.id}`); else { setSid(me.id); setStep(1); } }}
                    className="focus-ring card flex w-full items-center gap-4 p-4 text-left transition-colors hover:border-lime/40">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lime/15 text-base font-semibold text-lime">{me.name[0]?.toUpperCase()}</span>
                    <span className="min-w-0 flex-1"><span className="block font-medium">Continue as {me.name}</span><span className="block truncate text-sm text-mute">{me.course}</span></span>
                    <Arrow />
                  </button>
                )}

                <form className="card space-y-5 p-5 sm:p-6" onSubmit={e => { e.preventDefault(); if (info && name.trim()) join(); }}>
                  <label className="block">
                    <span className="text-sm text-mute">Class code</span>
                    <input value={code} onChange={e => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6))} autoFocus={!code} autoCapitalize="characters" autoComplete="off" spellCheck={false}
                      placeholder="ABC123" inputMode="text" className="field mt-1.5 h-14 text-center font-mono text-2xl tracking-[0.4em]" />
                  </label>
                  <AnimatePresence>
                    {(info || codeErr || code.length === 6) && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        {info ? (
                          <div className="flex items-center gap-3 rounded-xl border border-lime/25 bg-lime/[.06] p-3.5">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-lime text-ink-0">✓</span>
                            <div className="min-w-0"><p className="truncate font-medium">{info.title}</p><p className="truncate text-sm text-mute">{info.teacherName}{info.level ? ` · ${info.level}` : ""}</p></div>
                          </div>
                        ) : codeErr ? <p className="text-sm text-coral">{codeErr}. Check the code with your teacher.</p>
                          : <div className="shimmer h-[68px] rounded-xl" />}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <label className="block">
                    <span className="text-sm text-mute">Your first name</span>
                    <input value={name} onChange={e => setName(e.target.value)} autoFocus={!!code} autoComplete="given-name" maxLength={40} placeholder="Riya" className="field mt-1.5 h-12 text-base" />
                  </label>
                  {err && <p className="text-sm text-coral">{err}</p>}
                  <Button size="lg" type="submit" className="w-full" loading={busy} disabled={!info || !name.trim()}>Join class <Arrow /></Button>
                </form>
              </div>
            )}

            {step === 1 && (
              <Step n={1} title="Which language feels easiest?" sub="Sam explains and narrates in it.">
                {LANGS.map(l => (
                  <Choice key={l.v} on={p.language === l.v} onClick={() => setP({ ...p, language: l.v })}>
                    <span className="font-medium">{l.v}</span><span className="mt-1 block text-sm text-mute">{l.sample}</span>
                  </Choice>
                ))}
              </Step>
            )}

            {step === 2 && (
              <Step n={2} title="How do things click for you?" sub="Pick the one that sounds most like you.">
                <div className="grid grid-cols-2 gap-2.5">
                  {STYLES.map(s => (
                    <Choice key={s.v} on={p.style === s.v} onClick={() => setP({ ...p, style: s.v })}>
                      <span className="block rounded-lg bg-ink-0/60 p-2">{s.preview}</span>
                      <span className="mt-2.5 block text-sm font-medium">{s.title}</span>
                    </Choice>
                  ))}
                </div>
              </Step>
            )}

            {step === 3 && (
              <Step n={3} title="What pace suits you?" sub="You can always ask Sam to slow down or speed up.">
                {PACES.map(x => (
                  <Choice key={x.v} on={p.pace === x.v} onClick={() => setP({ ...p, pace: x.v })}>
                    <span className="font-medium">{x.title}</span><span className="mt-0.5 block text-sm text-mute">{x.body}</span>
                  </Choice>
                ))}
              </Step>
            )}

            {step === 4 && (
              <Step n={4} title="What are you into?" sub="Sam uses it for examples, so stacks might become a cricket scoreboard.">
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map(x => (
                    <button key={x} type="button" onClick={() => toggleInterest(x)}
                      className={`focus-ring h-10 rounded-full border px-4 text-sm transition-colors ${picked(x) ? "border-violet/60 bg-violet/15 text-chalk" : "border-line bg-ink-1 text-mute hover:text-chalk"}`}>{x}</button>
                  ))}
                </div>
                <input value={p.interests} onChange={e => setP({ ...p, interests: e.target.value })} placeholder="Or type your own: K-pop, chess…" className="field h-12 text-base" />
                <label className="block pt-3">
                  <span className="text-sm font-medium">And what do you want out of this course?</span>
                  <textarea value={p.goal} onChange={e => setP({ ...p, goal: e.target.value })} rows={2} placeholder="Ace the end-sem, crack placement interviews, or just finally get recursion…" className="field mt-2 resize-none text-base" />
                </label>
              </Step>
            )}
          </motion.div>
        </AnimatePresence>

        {step > 0 && (
          <div className="mt-8 flex items-center gap-2">
            <Button variant="quiet" size="lg" onClick={() => setStep(step - 1)} disabled={step === 1 || busy}>Back</Button>
            {err && <p className="min-w-0 flex-1 text-sm text-coral">{err}</p>}
            <Button size="lg" className="ml-auto" loading={busy} onClick={() => (step < 4 ? setStep(step + 1) : finish())}>
              {step < 4 ? <>Next <Arrow /></> : "Start learning"}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

function Dots({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Question ${step} of 4`}>
      {[1, 2, 3, 4].map(i => <motion.span key={i} className="h-1.5 rounded-full" animate={{ width: i === step ? 22 : 6, backgroundColor: i <= step ? "var(--color-lime)" : "var(--color-line)" }} transition={{ duration: 0.3, ease: EASE }} />)}
    </div>
  );
}

function Step({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-xs text-faint">How should Sam teach you? · {n}/4</p>
      <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      <p className="mt-2 text-mute">{sub}</p>
      <div className="mt-7 grid gap-2.5">{children}</div>
    </div>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <motion.button type="button" onClick={onClick} whileTap={{ scale: 0.98 }} aria-pressed={on}
      className={`focus-ring relative w-full min-w-0 rounded-2xl border p-4 text-left transition-colors ${on ? "border-lime/60 bg-lime/[.07] shadow-[0_0_0_3px_rgba(200,242,90,.08)]" : "border-line bg-ink-1 hover:border-faint"}`}>
      {children}
      {on && <motion.span layoutId="choice-tick" className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-lime text-[11px] font-bold text-ink-0">✓</motion.span>}
    </motion.button>
  );
}
