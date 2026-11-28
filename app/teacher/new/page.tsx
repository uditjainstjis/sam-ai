"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type DragEvent } from "react";
import { Button, api, local } from "@/components/ui";
import { CourseMap } from "@/components/teacher/CourseMap";
import { I, Sparkle, StructuringState, TopBar, pct, useCopy, type Outline } from "@/components/teacher/kit";
import type { Course } from "@/lib/types";

const STEPS = ["Outline", "Course map", "Teaching brief"];
const ease = [0.16, 1, 0.3, 1] as const;
const label = "mb-1.5 block text-[13px] text-mute";

export default function NewCourse() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [outline, setOutline] = useState("");
  const [meta, setMeta] = useState({ title: "", level: "", aim: "" });
  const [sample, setSample] = useState<{ outline: string; motivation: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const [map, setMap] = useState<Outline | null>(null);
  const [structuring, setStructuring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [motivation, setMotivation] = useState("");
  const [pass, setPass] = useState(0.7);
  const [teacherName, setTeacherName] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => { setTeacherName(local.get("sam.teacherName") ?? ""); }, []);

  const loadSample = async () => {
    const d = sample ?? await api<{ outline: string; motivation: string }>("demo");
    setSample(d); setOutline(d.outline);
  };
  const readFile = async (f?: File) => { if (f) setOutline((await f.text()).slice(0, 20000)); };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files[0]); };

  const structure = async () => {
    setStep(1); setStructuring(true); setError(null); setMap(null);
    try {
      const o = await api<Outline>("outline", { outline, title: meta.title || undefined, level: meta.level || undefined, aim: meta.aim || undefined });
      setMap(o);
    } catch (e) { setError((e as Error).message); }
    finally { setStructuring(false); }
  };

  const publish = async () => {
    if (!map) return;
    setPublishing(true); setError(null);
    local.set("sam.teacherName", teacherName);
    try {
      setCourse(await api<Course>("course-save", { course: { ...map, motivation, passMastery: pass, teacherName, published: true } }));
      setStep(3);
    } catch (e) { setError((e as Error).message); }
    finally { setPublishing(false); }
  };

  const concepts = map?.modules.flatMap(m => m.concepts).length ?? 0;

  return (
    <div className="min-h-dvh pb-28">
      <TopBar><Link href="/teacher" className="focus-ring rounded-md px-2 py-1 text-[13px] text-mute hover:text-chalk">Cancel</Link></TopBar>

      <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-12">
        {step < 3 && <Stepper step={step} onGo={s => s < step && !structuring && setStep(s)} />}

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease }} className="mt-8">
            {step === 0 && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 lg:col-span-8">
                  <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Start from the outline you already have</h1>
                  <p className="mt-2 text-sm text-mute">Syllabus, unit plan, a list of topics. Sam turns it into concepts with objectives and prerequisites; you edit the result.</p>
                  <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
                    className={`relative mt-6 rounded-2xl transition-shadow ${drag ? "shadow-[0_0_0_2px_var(--color-lime)]" : ""}`}>
                    <textarea value={outline} onChange={e => setOutline(e.target.value)} rows={16} aria-label="Course outline"
                      placeholder={"Unit 1: Thinking about cost\n - Big-O notation\n - Python lists as dynamic arrays\nUnit 2: Recursion\n - Base case and recursive case\n …"}
                      className="field min-h-[320px] resize-y rounded-2xl p-4 font-mono text-[13px] leading-relaxed" />
                    <span className="pointer-events-none absolute bottom-3 right-4 font-mono text-[11px] text-faint">{outline.length.toLocaleString()} chars</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="focus-ring inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-line bg-ink-2 px-3 text-[13px] transition-colors hover:border-faint">
                      <I.upload className="size-3.5" /> Upload .txt or .md
                      <input type="file" accept=".txt,.md,text/plain,text/markdown" className="sr-only" onChange={e => readFile(e.target.files?.[0])} />
                    </label>
                    <Button size="sm" variant="quiet" onClick={loadSample}>Use sample CS outline</Button>
                    <span className="hidden text-xs text-faint sm:inline">or drop a file on the box</span>
                  </div>
                </div>
                <aside className="space-y-4 lg:col-span-4 lg:pt-[92px]">
                  <p className="text-[13px] text-faint">Optional. Sam fills in anything you leave blank.</p>
                  <label className="block"><span className={label}>Course title</span><input className="field" value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} placeholder="CS102 Data Structures" /></label>
                  <label className="block"><span className={label}>Level</span><input className="field" value={meta.level} onChange={e => setMeta({ ...meta, level: e.target.value })} placeholder="B.Tech year 1" /></label>
                  <label className="block"><span className={label}>By the end, students can…</span><textarea className="field resize-none" rows={3} value={meta.aim} onChange={e => setMeta({ ...meta, aim: e.target.value })} placeholder="Pick the right data structure and analyse its cost" /></label>
                </aside>
              </div>
            )}

            {step === 1 && (
              structuring ? <StructuringState /> : error && !map ? (
                <div className="card p-8 text-center">
                  <p className="font-medium text-coral">Sam couldn't structure that outline</p>
                  <p className="mt-1 text-sm text-mute">{error}</p>
                  <div className="mt-5 flex justify-center gap-2"><Button variant="ghost" onClick={() => setStep(0)}>Edit outline</Button><Button onClick={structure}>Try again</Button></div>
                </div>
              ) : map && (
                <div className="space-y-6">
                  <div className="card space-y-3 p-5">
                    <p className="flex items-center gap-2 text-[13px] text-violet"><Sparkle />Structured by Sam · {map.modules.length} modules · {concepts} concepts. Edit anything.</p>
                    <input aria-label="Course title" value={map.title} onChange={e => setMap({ ...map, title: e.target.value })}
                      className="focus-ring -mx-2 w-[calc(100%+1rem)] rounded-lg bg-transparent px-2 py-1 text-2xl font-semibold tracking-tight outline-none hover:bg-ink-3/60 focus:bg-ink-0 sm:text-3xl" />
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="block"><span className={label}>Level</span><input className="field" value={map.level} onChange={e => setMap({ ...map, level: e.target.value })} /></label>
                      <label className="block sm:col-span-2"><span className={label}>Aim</span><input className="field" value={map.aim} onChange={e => setMap({ ...map, aim: e.target.value })} /></label>
                    </div>
                  </div>
                  <CourseMap modules={map.modules} onChange={modules => setMap({ ...map, modules })} />
                </div>
              )
            )}

            {step === 2 && map && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="min-w-0 space-y-6 lg:col-span-7">
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Teach Sam how to teach</h1>
                    <p className="mt-2 text-sm text-mute">Sam reads this before every lesson, quiz and remark. Write it the way you'd brief a teaching assistant.</p>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between"><span className={label}>Your brief</span>
                      {!motivation && <button onClick={async () => setMotivation((sample ?? await api<{ motivation: string }>("demo")).motivation)} className="focus-ring rounded text-xs text-mute hover:text-chalk">Insert example</button>}
                    </div>
                    <textarea value={motivation} onChange={e => setMotivation(e.target.value)} rows={8} className="field resize-y text-[14px] leading-relaxed"
                      placeholder="Half this class failed recursion last year. Be patient there and always make them trace by hand. Exams are pen-and-paper…" />
                  </div>
                  <label className="block">
                    <span className="flex items-baseline justify-between"><span className={label}>Pass bar: a concept counts as learnt at</span><span className="font-mono text-lg text-lime">{pct(pass)}</span></span>
                    <input type="range" min={0.5} max={0.95} step={0.05} value={pass} onChange={e => setPass(+e.target.value)} className="w-full accent-lime" />
                    <span className="mt-1 flex justify-between font-mono text-[11px] text-faint"><span>50% lenient</span><span>95% strict</span></span>
                  </label>
                  <label className="block"><span className={label}>Your name, as students see it</span><input className="field" value={teacherName} onChange={e => setTeacherName(e.target.value)} placeholder="Prof. Rao" /></label>
                </div>
                <aside className="lg:col-span-5">
                  <div className="sticky top-20 rounded-2xl border border-violet/25 bg-violet/[.05] p-5">
                    <p className="flex items-center gap-2 text-[13px] font-medium text-violet"><Sparkle />What every student gets</p>
                    <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-chalk/85">
                      <li>Their own route through <b className="font-medium text-chalk">{concepts} concepts</b>, in your order, unlocking as prerequisites are learnt.</li>
                      <li>Explanations in the style that works for them: visual, examples, step by step or story, in English, Hinglish or Hindi.</li>
                      <li>Practice that adapts to what they get wrong. A concept is learnt at <b className="font-medium text-lime">{pct(pass)}</b> mastery.</li>
                      <li>A short check before and after each concept, so you see what they actually learnt.</li>
                    </ul>
                    <p className="mt-4 border-t border-violet/15 pt-4 text-xs text-mute">You see every student's progress live, and can send a video, a practice set or a note to anyone.</p>
                  </div>
                </aside>
              </div>
            )}

            {step === 3 && course && <Published course={course} onOpen={() => router.push(`/teacher/c/${course.id}`)} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {step < 3 && !(step === 1 && (structuring || !map)) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-ink-0/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
            {step > 0 && <Button variant="quiet" onClick={() => setStep(step - 1)}><I.back className="size-3.5" />Back</Button>}
            {error && step === 2 && <p className="min-w-0 truncate text-xs text-coral">{error}</p>}
            <div className="ml-auto">
              {step === 0 && <Button disabled={outline.trim().length < 20} onClick={structure}><Sparkle className="size-3.5 !text-ink-0" />Structure with Sam</Button>}
              {step === 1 && <Button disabled={!concepts} onClick={() => setStep(2)}>Continue<I.arrow className="size-3.5" /></Button>}
              {step === 2 && <Button loading={publishing} disabled={!concepts} onClick={publish}>Publish class</Button>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ step, onGo }: { step: number; onGo: (s: number) => void }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3">
      {STEPS.map((s, i) => (
        <li key={s} className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button onClick={() => onGo(i)} disabled={i >= step} className="focus-ring flex min-w-0 items-center gap-2 rounded-lg disabled:cursor-default">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[11px] transition-colors ${i < step ? "border-lime/40 bg-lime/15 text-lime" : i === step ? "border-chalk/60 text-chalk" : "border-line text-faint"}`}>
              {i < step ? <I.check className="size-3" /> : i + 1}
            </span>
            <span className={`truncate text-[13px] ${i === step ? "text-chalk" : "text-faint"} ${i === step ? "" : "hidden sm:inline"}`}>{s}</span>
          </button>
          {i < STEPS.length - 1 && <span className={`h-px w-6 shrink-0 sm:w-12 ${i < step ? "bg-lime/40" : "bg-line"}`} />}
        </li>
      ))}
    </ol>
  );
}

function Published({ course, onOpen }: { course: Course; onOpen: () => void }) {
  const { copied, copy } = useCopy();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(location.origin), []);
  const link = `${origin}/join?code=${course.code}`;
  return (
    <section className="grain relative overflow-hidden rounded-[22px] border border-line bg-ink-1 px-6 py-14 text-center sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-80 w-[min(640px,100%)] rounded-full bg-lime/[.08] blur-3xl" />
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}
        className="relative mx-auto grid size-12 place-items-center rounded-full bg-lime/15 text-lime"><I.check className="size-5" /></motion.div>
      <h1 className="relative mt-5 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{course.title} is live</h1>
      <p className="relative mt-2 text-sm text-mute">Students go to <span className="text-chalk">/join</span> and type this code</p>
      <motion.p initial={{ opacity: 0, y: 10, letterSpacing: "0.4em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.18em" }} transition={{ delay: 0.15, duration: 0.6, ease }}
        className="relative mt-6 font-mono text-[clamp(48px,14vw,112px)] font-medium leading-none text-lime">{course.code}</motion.p>
      <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button variant="ghost" onClick={() => copy(link)} className="max-w-full">
          {copied === link ? <I.check className="size-3.5 text-lime" /> : <I.copy className="size-3.5" />}
          <span className="truncate font-mono text-xs">{link.replace(/^https?:\/\//, "")}</span>
        </Button>
        <Button onClick={onOpen}>Open class dashboard<I.arrow className="size-3.5" /></Button>
      </div>
    </section>
  );
}
