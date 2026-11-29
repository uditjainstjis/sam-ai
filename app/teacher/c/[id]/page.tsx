"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Ring, Spinner, VERDICT, ago, api, masteryColor } from "@/components/ui";
import { CourseMap } from "@/components/teacher/CourseMap";
import { Heatmap } from "@/components/teacher/Heatmap";
import { StudentDrawer } from "@/components/teacher/StudentDrawer";
import { I, Sparkle, TopBar, enter, pct, signedPts, useCopy, useToast, type ClassData } from "@/components/teacher/kit";
import type { Verdict } from "@/lib/verdict";

const VERDICTS: Verdict[] = ["passed", "on-track", "needs-help", "at-risk"];

export default function ClassDashboard() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ClassData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Verdict | null>(null);
  const [origin, setOrigin] = useState("");
  const toast = useToast();
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try { setData(await api<ClassData>(`course/${id}`)); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { inFlight.current = false; }
  }, [id]);

  useEffect(() => {
    setOrigin(location.origin);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  if (!data) return (
    <div className="min-h-dvh"><TopBar />
      <div className="grid place-items-center py-40 text-mute">{error ? <p className="text-coral">{error}</p> : <Spinner />}</div>
    </div>
  );

  const { course, students, pushes } = data;
  const open = students.find(s => s.id === openId);
  const shown = filter ? students.filter(s => s.verdict === filter) : students;
  const joinLink = `${origin}/join?code=${course.code}`;

  return (
    <div className="min-h-dvh pb-24">
      <TopBar>
        <Link href="/teacher" className="focus-ring hidden rounded-md px-2 py-1 text-[13px] text-mute hover:text-chalk sm:block">All classes</Link>
        <LiveDot />
      </TopBar>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6">
        <Header data={data} joinLink={joinLink} onSeeded={load} toast={toast.show} />

        {students.length === 0 ? (
          <EmptyClass code={course.code} joinLink={joinLink} courseId={course.id} onSeeded={load} toast={toast.show} />
        ) : (
          <>
            <Stats data={data} filter={filter} setFilter={setFilter} />

            <motion.section {...enter} className="rounded-[18px] border border-line bg-ink-1 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="font-medium">Mastery map</h2>
                <p className="text-xs text-faint">Each square is one student on one concept. Tap a row for the full picture.</p>
                {filter && (
                  <button onClick={() => setFilter(null)} className="focus-ring ml-auto inline-flex items-center gap-1 rounded-md text-xs text-mute hover:text-chalk">
                    Showing {VERDICT[filter].label.toLowerCase()} · clear <I.x className="size-3" />
                  </button>
                )}
              </div>
              {shown.length
                ? <Heatmap modules={course.modules} students={shown} onOpen={setOpenId} />
                : <p className="py-8 text-center text-sm text-mute">No students in this group right now.</p>}
            </motion.section>

            <div className="grid gap-6 lg:grid-cols-12">
              <Stuck data={data} toast={toast.show} onSent={load} />
              <Activity data={data} onOpen={setOpenId} />
            </div>
          </>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="min-w-0 lg:col-span-8">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-medium">Course map</h2>
              <p className="text-xs text-faint">{course.modules.flatMap(m => m.concepts).length} concepts{students.length > 0 && " · bars show class average"}</p>
            </div>
            <CourseMap modules={course.modules} stats={students.length ? classAvg(data) : undefined} />
          </section>
          <div className="space-y-6 lg:col-span-4">
            <Brief data={data} onSaved={load} toast={toast.show} />
            {pushes.length > 0 && <Sent data={data} />}
          </div>
        </div>
      </main>

      <AnimatePresence>
        {open && <StudentDrawer key={open.id} student={open} course={course} onClose={() => setOpenId(null)} toast={toast.show} />}
      </AnimatePresence>
      {toast.node}
    </div>
  );
}

type Toast = (t: string, tone?: "ok" | "err") => void;
const tile = "rounded-[18px] border border-line bg-ink-1 p-4 sm:p-5";
const classAvg = ({ course, students }: ClassData) =>
  Object.fromEntries(course.modules.flatMap(m => m.concepts).map(c => [c.id, students.reduce((a, s) => a + (s.concepts[c.id]?.mastery ?? 0), 0) / students.length]));

function LiveDot() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-line px-2.5 py-1 text-[11px] text-mute">
      <span className="relative flex size-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-lime/70" /><span className="relative size-1.5 rounded-full bg-lime" /></span>
      Live
    </span>
  );
}

function Header({ data, joinLink, onSeeded, toast }: { data: ClassData; joinLink: string; onSeeded: () => void; toast: Toast }) {
  const { course, students } = data;
  const { copied, copy } = useCopy();
  return (
    <motion.div {...enter} className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-faint">{course.level} · {course.teacherName}</p>
        <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-balance sm:text-4xl">{course.title}</h1>
        <p className="mt-2 text-sm text-mute">{students.length} {students.length === 1 ? "student" : "students"} · pass bar {pct(course.passMastery)} on every concept</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {students.length > 0 && <button onClick={() => copy(joinLink)} title="Copy join link"
          className="focus-ring group inline-flex h-10 items-center gap-3 rounded-xl border border-line bg-ink-1 pl-3.5 pr-3 transition-colors hover:border-faint">
          <span className="text-[11px] text-faint">Join code</span>
          <span className="font-mono text-base tracking-[.2em] text-lime">{course.code}</span>
          {copied === joinLink ? <I.check className="size-3.5 text-lime" /> : <I.copy className="size-3.5 text-mute group-hover:text-chalk" />}
        </button>}
        {students.length > 0 && <SeedButton courseId={course.id} onSeeded={onSeeded} toast={toast} variant="ghost" />}
      </div>
    </motion.div>
  );
}

function SeedButton({ courseId, onSeeded, toast, variant = "primary" }: { courseId: string; onSeeded: () => void; toast: Toast; variant?: "primary" | "ghost" }) {
  const [busy, setBusy] = useState(false);
  const seed = async () => {
    setBusy(true);
    try { const r = await api<{ added: number }>("seed-class", { courseId }); toast(`${r.added} demo students joined.`); onSeeded(); }
    catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };
  return <Button variant={variant} loading={busy} onClick={seed}>{!busy && <I.plus className="size-3.5" />}Add demo students</Button>;
}

function EmptyClass({ code, joinLink, courseId, onSeeded, toast }: { code: string; joinLink: string; courseId: string; onSeeded: () => void; toast: Toast }) {
  const { copied, copy } = useCopy();
  return (
    <motion.section {...enter} className="grain relative overflow-hidden rounded-[22px] border border-line bg-ink-1 px-6 py-14 text-center sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-80 w-[min(640px,100%)] rounded-full bg-lime/[.07] blur-3xl" />
      <p className="relative text-sm text-mute">No one has joined yet. Students open <span className="text-chalk">/join</span> and type</p>
      <p className="relative mt-4 font-mono text-[clamp(44px,13vw,104px)] font-medium leading-none tracking-[.18em] text-lime">{code}</p>
      <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button variant="ghost" onClick={() => copy(joinLink)} className="max-w-full">
          {copied === joinLink ? <I.check className="size-3.5 text-lime" /> : <I.link className="size-3.5" />}
          <span className="truncate font-mono text-xs">{joinLink.replace(/^https?:\/\//, "")}</span>
        </Button>
        <SeedButton courseId={courseId} onSeeded={onSeeded} toast={toast} />
      </div>
      <p className="relative mt-4 text-xs text-faint">Demo students arrive with a few days of realistic history, so the dashboard has something to show.</p>
    </motion.section>
  );
}

function Stats({ data, filter, setFilter }: { data: ClassData; filter: Verdict | null; setFilter: (v: Verdict | null) => void }) {
  const { students } = data;
  const counts = Object.fromEntries(VERDICTS.map(v => [v, students.filter(s => s.verdict === v).length])) as Record<Verdict, number>;
  const avg = students.reduce((a, s) => a + s.avg, 0) / students.length;
  // Held-out checks never feed mastery, so pre→post is the honest "did they learn" number.
  const pairs = students.flatMap(s => Object.values(s.concepts).filter(c => c.pre != null && c.post != null));
  const pre = pairs.reduce((a, c) => a + c.pre!, 0) / (pairs.length || 1), post = pairs.reduce((a, c) => a + c.post!, 0) / (pairs.length || 1);
  const gains = students.map(s => s.learningGain).filter((g): g is number => g != null);
  const gain = gains.length ? gains.reduce((a, b) => a + b, 0) / gains.length : null;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {gain != null && <motion.div {...enter} className={`${tile} relative overflow-hidden lg:col-span-5`}>
        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-lime/[.06] blur-3xl" />
        <p className="text-[13px] text-mute">Learning gain</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className={`font-mono text-5xl font-medium tabular-nums tracking-tight ${gain >= 0 ? "text-lime" : "text-coral"}`}>{signedPts(gain)}</span>
          <span className="text-sm text-mute">points, before → after</span>
        </p>
        <div className="mt-5 space-y-2.5">
          {[["Before Sam", pre, "var(--color-faint)"], ["After mastery", post, "var(--color-lime)"]].map(([l, v, c]) => (
            <div key={l as string} className="flex items-center gap-3 text-xs">
              <span className="w-24 shrink-0 text-mute">{l}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-3">
                <motion.div className="h-full rounded-full" style={{ background: c as string }} initial={{ width: 0 }} animate={{ width: pct(v as number) }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
              </div>
              <span className="w-9 text-right font-mono tabular-nums">{pct(v as number)}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-faint">Held-out checks, never used for practice · {pairs.length} concept checks across {gains.length} {gains.length === 1 ? "student" : "students"}</p>
      </motion.div>}

      <motion.div {...enter} transition={{ ...enter.transition, delay: 0.05 }} className={`grid grid-cols-2 gap-4 sm:grid-cols-4 ${gain == null ? "lg:col-span-8" : "lg:col-span-4 lg:grid-cols-2"}`}>
        {VERDICTS.map(v => (
          <button key={v} onClick={() => setFilter(filter === v ? null : v)} aria-pressed={filter === v}
            className={`focus-ring ${tile} text-left transition-colors hover:border-faint ${filter === v ? "!border-chalk/40 bg-ink-2" : ""}`}>
            <span className="flex items-center gap-2 text-[13px] text-mute"><span className={`size-1.5 rounded-full ${VERDICT[v].dot}`} />{VERDICT[v].label}</span>
            <span className={`mt-2 block font-mono text-3xl tabular-nums ${counts[v] ? VERDICT[v].color : "text-faint"}`}>{counts[v]}</span>
          </button>
        ))}
      </motion.div>

      <motion.div {...enter} transition={{ ...enter.transition, delay: 0.1 }} className={`${tile} flex items-center gap-5 lg:col-span-3 lg:flex-col lg:items-start lg:justify-between`}>
        <p className="text-[13px] text-mute">Class mastery</p>
        <Ring value={avg} size={104} stroke={9} color={masteryColor(avg, 1)}>
          <span className="font-mono text-2xl tabular-nums">{pct(avg)}</span>
        </Ring>
        <p className="text-xs text-faint">{students.reduce((a, s) => a + s.mastered, 0)} of {students.length * (students[0]?.total ?? 0)} student-concepts learnt</p>
        {gain == null && <p className="hidden text-[11px] leading-relaxed text-faint lg:block">Learning gain shows here once students take the held-out check before and after a concept.</p>}
      </motion.div>
    </div>
  );
}

function Stuck({ data, toast, onSent }: { data: ClassData; toast: Toast; onSent: () => void }) {
  const { course, students } = data;
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const rows = useMemo(() => {
    const m = new Map<string, { conceptId: string; label: string; who: string[] }>();
    for (const s of students) for (const [cid, c] of Object.entries(s.concepts)) for (const label of c.misconceptions) {
      const k = `${cid}::${label}`;
      if (!m.has(k)) m.set(k, { conceptId: cid, label, who: [] });
      m.get(k)!.who.push(s.name.split(" ")[0]);
    }
    return [...m.entries()].sort((a, b) => b[1].who.length - a[1].who.length).slice(0, 6);
  }, [students]);
  const name = (cid: string) => course.modules.flatMap(m => m.concepts).find(c => c.id === cid)?.name ?? cid;

  const push = async (k: string, conceptId: string, label: string) => {
    setBusy(k);
    try {
      await api("push", { courseId: course.id, target: "all", conceptId, kind: "video", note: `Several students believe "${label}". Tackle this misconception head-on and show why it's wrong.` });
      setSent(new Set(sent).add(k)); toast("Sent. A video on this is on every student's home now."); onSent();
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(null); }
  };

  return (
    <motion.section {...enter} className={`${tile} min-w-0 lg:col-span-7`}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-medium">Where the class is stuck</h2>
        <p className="text-xs text-faint">From wrong answers</p>
      </div>
      {rows.length === 0 ? <p className="py-6 text-sm text-mute">No repeated misconceptions yet.</p> : (
        <ul className="divide-y divide-line/60">
          {rows.map(([k, r]) => (
            <li key={k} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="mt-0.5 grid h-6 min-w-6 place-items-center rounded-md bg-coral/12 px-1.5 font-mono text-xs text-coral">{r.who.length}</span>
                <div className="min-w-0">
                  <p className="text-[14px]">“{r.label}”</p>
                  <p className="mt-0.5 truncate text-xs text-faint">{name(r.conceptId)} · {r.who.join(", ")}</p>
                </div>
              </div>
              <Button size="sm" variant="ghost" className="shrink-0 self-start sm:self-auto" loading={busy === k} disabled={sent.has(k)} onClick={() => push(k, r.conceptId, r.label)}>
                {sent.has(k) ? <><I.check className="size-3.5 text-lime" />Sent</> : busy !== k && <><I.play className="size-3.5" />Push a video on this</>}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

function Activity({ data, onOpen }: { data: ClassData; onOpen: (id: string) => void }) {
  const feed = data.students.flatMap(s => s.events.map(e => ({ ...e, sid: s.id, who: s.name }))).sort((a, b) => b.at - a.at).slice(0, 14);
  return (
    <motion.section {...enter} className={`${tile} min-w-0 lg:col-span-5`}>
      <div className="mb-4 flex items-baseline justify-between"><h2 className="font-medium">Live activity</h2><p className="text-xs text-faint">Updates every few seconds</p></div>
      <ul className="max-h-[420px] space-y-1 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {feed.map(e => (
            <motion.li key={`${e.sid}:${e.at}:${e.kind}`} layout="position" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <button onClick={() => onOpen(e.sid)} className="focus-ring flex w-full gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-ink-2">
                <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${e.correct === false ? "bg-coral" : e.correct ? "bg-lime" : e.kind === "tutor" ? "bg-violet" : "bg-faint"}`} />
                <span className="min-w-0 flex-1 text-[13px] leading-snug">
                  <span className="font-medium">{e.who.split(" ")[0]}</span> <span className="text-mute">{e.detail.startsWith(e.who) ? e.detail.slice(e.who.length).trim() : e.detail}</span>
                </span>
                <span className="shrink-0 pt-0.5 text-[11px] text-faint">{ago(e.at)}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

function Brief({ data, onSaved, toast }: { data: ClassData; onSaved: () => void; toast: Toast }) {
  const { course } = data;
  // Drafts start from the saved course and are never overwritten by the poll.
  const [motivation, setMotivation] = useState(course.motivation);
  const [pass, setPass] = useState(course.passMastery);
  const [busy, setBusy] = useState(false);
  const dirty = motivation !== course.motivation || pass !== course.passMastery;
  const save = async () => {
    setBusy(true);
    try { await api("course-save", { course: { ...course, motivation, passMastery: pass } }); toast("Saved. Sam teaches with this from the next lesson."); onSaved(); }
    catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };
  return (
    <section className={tile}>
      <div className="mb-3 flex items-center gap-2"><Sparkle /><h2 className="font-medium">How Sam teaches this class</h2></div>
      <textarea value={motivation} onChange={e => setMotivation(e.target.value)} rows={6} className="field resize-y text-[13px] leading-relaxed" placeholder="Tone, priorities, exam focus, what to avoid…" />
      <label className="mt-4 block">
        <span className="flex items-baseline justify-between text-[13px]"><span className="text-mute">Pass bar per concept</span><span className="font-mono text-lime">{pct(pass)}</span></span>
        <input type="range" min={0.5} max={0.95} step={0.05} value={pass} onChange={e => setPass(+e.target.value)} className="mt-2 w-full accent-lime" />
      </label>
      <div className="mt-4 flex items-center justify-end gap-2">
        {dirty && <Button size="sm" variant="quiet" onClick={() => { setMotivation(course.motivation); setPass(course.passMastery); }}>Reset</Button>}
        <Button size="sm" disabled={!dirty} loading={busy} onClick={save}>Save</Button>
      </div>
    </section>
  );
}

function Sent({ data }: { data: ClassData }) {
  const { pushes, students } = data;
  const nameOf = (id: string) => students.find(s => s.id === id)?.name ?? "a student";
  return (
    <section className={tile}>
      <h2 className="mb-3 font-medium">Sent by you</h2>
      <ul className="space-y-3">
        {[...pushes].reverse().slice(0, 6).map(p => {
          const reach = p.target === "all" ? students.length : 1;
          return (
            <li key={p.id} className="text-[13px]">
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate">{p.title}</span>
                <span className="shrink-0 font-mono text-[11px] text-faint">{ago(p.at)}</span>
              </div>
              <p className="mt-0.5 text-xs text-faint">
                {p.target === "all" ? "Whole class" : nameOf(p.target)} · <span className={p.openedBy.length ? "text-lime" : ""}>opened {p.openedBy.length}/{reach}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
