"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, ago, api } from "@/components/ui";
import { I, Sparkle, StepList, TopBar, enter, type CourseCard, type Outline } from "@/components/teacher/kit";
import type { Course } from "@/lib/types";

const DEMO_STEPS = ["Load a sample CS course outline", "Sam structures it into a course map", "Publish the class", "Five students join with a few days of history"];

export default function TeacherHome() {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseCard[] | null>(null);
  const [demo, setDemo] = useState<{ at: number; error: string | null } | null>(null);

  useEffect(() => { api<CourseCard[]>("courses").then(setCourses, () => setCourses([])); }, []);

  const runDemo = async () => {
    let at = 0;
    const step = (n: number) => { at = n; setDemo({ at: n, error: null }); };
    try {
      step(0); const { outline, motivation } = await api<{ outline: string; motivation: string }>("demo");
      step(1); const o = await api<Outline>("outline", { outline });
      step(2); const c = await api<Course>("course-save", { course: { ...o, motivation, teacherName: "Prof. Rao", passMastery: 0.7, published: true } });
      step(3); await api("seed-class", { courseId: c.id });
      step(4); router.push(`/teacher/c/${c.id}`);
    } catch (e) { setDemo({ at, error: (e as Error).message }); }
  };

  return (
    <div className="min-h-dvh pb-24">
      <TopBar>
        <Button size="sm" onClick={() => router.push("/teacher/new")}><I.plus className="size-3.5" />New course</Button>
      </TopBar>

      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.section {...enter} className="grid gap-10 pb-12 pt-14 sm:pt-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h1 className="text-[40px] font-semibold leading-[1.02] tracking-tight text-balance sm:text-6xl">
              Your syllabus. <span className="font-serif font-normal italic text-lime">Every</span> student's own path.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-mute sm:text-base">
              Upload a course outline and tell Sam how you teach. Sam tutors each student in the way they learn, and shows you exactly what every one of them has understood.
            </p>
          </div>
          <div className="card relative overflow-hidden p-5 lg:col-span-5">
            <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-violet/10 blur-3xl" />
            <AnimatePresence mode="wait" initial={false}>
              {demo ? (
                <motion.div key="run" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative space-y-4">
                  <p className="flex items-center gap-2 text-sm font-medium"><Sparkle />Building the demo class</p>
                  <StepList steps={DEMO_STEPS} at={demo.at} error={demo.error} />
                  {demo.error
                    ? <div className="flex gap-2"><Button size="sm" onClick={runDemo}>Try again</Button><Button size="sm" variant="quiet" onClick={() => setDemo(null)}>Cancel</Button></div>
                    : <p className="text-xs text-faint">Structuring takes about half a minute.</p>}
                </motion.div>
              ) : (
                <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
                  <p className="text-sm font-medium">See it with a real class</p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-mute">A first-year Data Structures course, structured by Sam, with five students already learning: one flying, one stuck on recursion, one gone quiet.</p>
                  <Button className="mt-4" onClick={runDemo}><I.play className="size-3.5" />Try the demo class</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        <section>
          <div className="mb-4 flex items-baseline justify-between border-t border-line pt-8">
            <h2 className="font-medium">Your classes</h2>
            {courses && courses.length > 0 && <span className="text-xs text-faint">{courses.length}</span>}
          </div>
          {!courses ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map(i => <div key={i} className="shimmer h-40 rounded-[18px]" />)}</div>
          ) : courses.length === 0 ? (
            <div className="grid place-items-center rounded-[18px] border border-dashed border-line px-6 py-16 text-center">
              <p className="font-medium">No classes yet</p>
              <p className="mt-1 max-w-sm text-sm text-mute">Paste the outline you already have. Sam turns it into a course map you can edit in a couple of minutes.</p>
              <Button variant="ghost" className="mt-5" onClick={() => router.push("/teacher/new")}><I.plus className="size-3.5" />Create your first course</Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[...courses].sort((a, b) => b.createdAt - a.createdAt).map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04, duration: 0.3 }}>
                  <Link href={`/teacher/c/${c.id}`} className="focus-ring card group flex h-full flex-col p-5 transition-colors hover:border-faint">
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate font-mono text-[11px] uppercase tracking-wider text-faint">{c.level}</span>
                      {!c.published && <span className="rounded border border-line px-1.5 text-[11px] text-mute">Draft</span>}
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-[17px] font-medium leading-snug">{c.title}</h3>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-6">
                      <div>
                        <p className="font-mono text-lg tracking-[.18em] text-lime">{c.code}</p>
                        <p className="text-xs text-faint">{c.concepts} concepts · {ago(c.createdAt)}</p>
                      </div>
                      <span className="grid size-8 place-items-center rounded-full border border-line text-mute transition-all group-hover:border-faint group-hover:text-chalk group-hover:translate-x-0.5"><I.arrow className="size-3.5" /></span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
