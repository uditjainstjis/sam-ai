"use client";
// Student home: what to do next, what the teacher sent, the whole course as a path, and what Sam has learnt about you.
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button, Ring, ago, local } from "@/components/ui";
import { CallSam } from "@/components/learn/CallSam";
import { CourseMap } from "@/components/learn/CourseMap";
import { Arrow, CheckIcon, PlayIcon, STATUS, TopBar, pct, useStudent, type StudentData } from "@/components/learn/kit";
import { allConcepts, nextConcept } from "@/lib/mastery";
import type { Push } from "@/lib/types";

const KIND = { video: { icon: "▶", label: "Watch" }, quiz: { icon: "✎", label: "Practice" }, note: { icon: "✉", label: "Note" } } as const;
const STYLE = { visual: "pictures and diagrams", examples: "worked examples", "step-by-step": "small steps", story: "stories" } as const;
const greet = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

export default function LearnHome() {
  const { sid } = useParams<{ sid: string }>();
  const { data, error } = useStudent(sid, true);
  useEffect(() => { local.set("sam:student", sid); }, [sid]);

  return (
    <div className="min-h-dvh pb-16">
      <TopBar sid={sid} title={data?.course.title} />
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:pt-10">
        {data ? <Home sid={sid} data={data} /> : error ? <p className="py-20 text-center text-sm text-coral">{error}</p> : <Skeleton />}
      </main>
    </div>
  );
}

function Home({ sid, data }: { sid: string; data: StudentData }) {
  const { student, course, pushes, summary } = data;
  const next = nextConcept(course, student);
  const unread = pushes.filter(p => !p.openedBy.includes(sid)).length;
  const first = student.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight sm:text-4xl">{greet()}, <span className="font-serif font-normal italic text-lime">{first}</span></h1>
          <p className="mt-2 text-sm text-mute"><span className="text-faint">{course.teacherName}&apos;s aim:</span> {course.aim}</p>
        </div>
        <Ring value={summary.total ? summary.mastered / summary.total : 0} size={88} stroke={8}>
          <div className="leading-none"><span className="text-xl font-semibold tabular-nums">{summary.mastered}</span><span className="text-sm text-mute">/{summary.total}</span><div className="mt-1 text-[10px] text-faint">mastered</div></div>
        </Ring>
      </motion.section>

      {pushes.length > 0 && <Inbox sid={sid} pushes={pushes} teacher={course.teacherName} unread={unread} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          {next ? <UpNext sid={sid} data={data} conceptId={next.id} /> : <AllDone name={first} />}
          <div>
            <h2 className="mb-3 px-1 text-sm font-medium text-mute">Your path</h2>
            <CourseMap sid={sid} course={course} concepts={summary.concepts} nextId={next?.id} />
          </div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <CallSam studentId={sid} language={student.profile?.language} title="Call Sam" sub="Stuck on anything? Talk it out." />
          <section className="card p-5">
            <div className="flex items-center gap-2">
              <span className="text-violet" aria-hidden>✦</span>
              <h2 className="text-sm font-medium">What Sam knows about you</h2>
            </div>
            {student.profile && (
              <p className="mt-3 text-sm leading-relaxed text-chalk/85">
                You like learning through <b className="font-medium text-chalk">{STYLE[student.profile.style]}</b>, at a <b className="font-medium text-chalk">{student.profile.pace}</b> pace, in <b className="font-medium text-chalk">{student.profile.language}</b>
                {student.profile.interests ? <>, and you&apos;re into <b className="font-medium text-chalk">{student.profile.interests}</b></> : null}.
              </p>
            )}
            {student.memory.length ? (
              <ul className="mt-4 space-y-2.5 border-t border-line pt-4">
                {student.memory.map(m => <li key={m} className="flex gap-2.5 text-sm text-chalk/85"><span className="mt-2 size-1 shrink-0 rounded-full bg-violet" />{m}</li>)}
              </ul>
            ) : (
              <p className="mt-4 border-t border-line pt-4 text-sm text-mute">Sam is still getting to know you. Practise or ask a question and notes on what helps you will show up here.</p>
            )}
            <p className="mt-4 text-[11px] text-faint">Sam uses these to teach you. Your teacher can see them.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Inbox({ sid, pushes, teacher, unread }: { sid: string; pushes: Push[]; teacher: string; unread: number }) {
  const sorted = [...pushes].sort((a, b) => b.at - a.at);
  return (
    <section className="card overflow-hidden border-sky/25">
      <header className="flex items-center gap-2.5 border-b border-line px-5 py-3">
        <span className="grid size-6 place-items-center rounded-full bg-sky/15 text-[11px] font-semibold text-sky">{teacher.trim()[0]?.toUpperCase()}</span>
        <h2 className="text-sm font-medium">From {teacher}</h2>
        {unread > 0 && <span className="ml-auto rounded-full bg-sky px-2 py-0.5 text-[11px] font-semibold text-ink-0">{unread} new</span>}
      </header>
      <ul className="divide-y divide-line">
        <AnimatePresence initial={false}>
          {sorted.map(p => {
            const isNew = !p.openedBy.includes(sid), k = KIND[p.kind] ?? KIND.note;
            return (
              <motion.li key={p.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
                <Link href={`/learn/${sid}/c/${p.conceptId}?push=${p.id}`} className={`focus-ring flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-ink-2 ${isNew ? "bg-sky/[.04]" : ""}`}>
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-base ${isNew ? "bg-sky/15 text-sky" : "bg-ink-3 text-mute"}`} aria-hidden>{k.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className={`truncate text-[15px] ${isNew ? "font-semibold" : "font-medium text-chalk/85"}`}>{p.title}</span>
                      {isNew && <span className="size-2 shrink-0 rounded-full bg-sky" aria-label="unread" />}
                    </span>
                    {p.teacherNote && <span className="mt-1 line-clamp-2 block text-sm text-mute">&ldquo;{p.teacherNote}&rdquo;</span>}
                    <span className="mt-1.5 block text-xs text-faint">{ago(p.at)}</span>
                  </span>
                  <span className="mt-2.5 text-faint"><Arrow /></span>
                </Link>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </section>
  );
}

function UpNext({ sid, data, conceptId }: { sid: string; data: StudentData; conceptId: string }) {
  const router = useRouter();
  const { course, summary } = data;
  const all = allConcepts(course);
  const c = all.find(x => x.id === conceptId)!, s = summary.concepts[c.id];
  const pre = c.prereqs.map(p => all.find(x => x.id === p)?.name).filter(Boolean);
  const why = s.status === "learning" ? `You're at ${pct(s.mastery)}. A few more questions and it's yours.`
    : s.status === "locked" ? "Next on your path. Sam will help you build up to it."
      : pre.length ? `You're ready: you've got ${pre.join(" and ")} down.` : "The perfect place to start.";
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
      className="card grain relative overflow-hidden p-6 sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-violet/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-28 -left-16 size-64 rounded-full bg-lime/10 blur-3xl" aria-hidden />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-lime">Up next for you</span>
          <span className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS[s.status].cls}`}>{STATUS[s.status].label}</span>
        </div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{c.name}</h2>
        {c.summary && <p className="mt-2 max-w-xl text-sm leading-relaxed text-mute">{c.summary}</p>}
        <p className="mt-4 flex items-start gap-2 text-sm text-chalk/90"><span className="mt-0.5 text-lime"><CheckIcon size={15} /></span>{why}</p>
        <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={() => router.push(`/learn/${sid}/c/${c.id}`)}>
          <PlayIcon />{s.status === "learning" ? "Keep going" : "Start with your explainer"}
        </Button>
      </div>
    </motion.section>
  );
}

function AllDone({ name }: { name: string }) {
  return (
    <section className="card grain relative overflow-hidden p-7 text-center">
      <div className="pointer-events-none absolute inset-x-0 -top-20 mx-auto h-48 w-2/3 rounded-full bg-lime/15 blur-3xl" aria-hidden />
      <p className="relative font-serif text-4xl italic">You did it, {name}.</p>
      <p className="relative mt-2 text-sm text-mute">Every concept mastered. You&apos;ve reached your teacher&apos;s aim. Revisit any node to keep it fresh.</p>
    </section>
  );
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="flex items-center gap-5"><div className="flex-1 space-y-3"><div className="shimmer h-8 w-2/3 rounded-lg" /><div className="shimmer h-4 w-5/6 rounded-md" /></div><div className="shimmer size-[88px] rounded-full" /></div>
      <div className="shimmer h-56 rounded-[18px]" />
      <div className="shimmer h-96 rounded-[18px]" />
    </div>
  );
}
