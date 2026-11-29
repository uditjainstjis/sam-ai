"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "motion/react";
import { Button, Logo, Mark, ThemeToggle } from "@/components/ui";

const rise = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } };

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <main className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink-0/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/join" className="focus-ring rounded-lg px-3 py-2 text-mute hover:text-chalk">Join a class</Link>
            <Link href="/teacher" className="focus-ring rounded-lg bg-ink-2 px-3 py-2 font-medium hover:bg-ink-3">For teachers</Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className="grain relative">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-20%] h-[640px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(161,150,255,.18),transparent)]" />
          <div className="absolute right-[-10%] top-[30%] h-[420px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(200,242,90,.10),transparent)]" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 sm:px-6 grid-cols-1 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:pt-24">
          <div>
            <motion.p {...rise} className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-ink-1 px-3 py-1 text-xs text-mute">
              <span className="size-1.5 rounded-full bg-lime shadow-[0_0_10px_var(--color-lime)]" /> From Class 6 to final-year B.Tech
            </motion.p>
            <motion.h1 {...rise} className="text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[68px]">
              The tutor your<br />teacher can <span className="font-serif font-normal italic text-lime">see.</span>
            </motion.h1>
            <motion.p {...rise} transition={{ ...rise.transition, delay: 0.08 }} className="mt-6 max-w-lg text-lg leading-relaxed text-mute">
              Teachers upload a course. Sam teaches every student their own way, remembers how each one learns, and shows the teacher exactly what was learnt. No black box.
            </motion.p>
            <motion.div {...rise} transition={{ ...rise.transition, delay: 0.16 }} className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => router.push("/teacher")}>I teach a class</Button>
              <form onSubmit={e => { e.preventDefault(); router.push(`/join${code ? `?code=${encodeURIComponent(code.trim().toUpperCase())}` : ""}`); }}
                className="flex h-12 items-center gap-1 rounded-xl border border-line bg-ink-1 pl-4 pr-1 focus-within:border-faint">
                <input value={code} onChange={e => setCode(e.target.value)} placeholder="Class code" maxLength={6} aria-label="Class code"
                  className="w-28 bg-transparent font-mono text-[15px] uppercase tracking-[0.2em] placeholder:normal-case placeholder:tracking-normal placeholder:text-faint focus:outline-none" />
                <Button type="submit" variant="ghost" className="h-10">Join</Button>
              </form>
            </motion.div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
            <Bridge />
          </motion.div>
        </div>
      </section>

      {/* THREE LOOPS */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <motion.h2 {...rise} className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
          ChatGPT helps a student. <span className="text-mute">Nobody tells the teacher what happened.</span>
        </motion.h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {LOOPS.map((l, i) => (
            <motion.div key={l.k} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }} className="card relative overflow-hidden p-6">
              <div className="mb-8 flex items-center gap-2 font-mono text-xs text-mute">
                <span className={`grid size-6 place-items-center rounded-md ${l.tone}`}>{i + 1}</span>{l.k}
              </div>
              <h3 className="text-xl font-medium tracking-tight">{l.title}</h3>
              <ul className="mt-4 space-y-2.5 text-[15px] text-mute">
                {l.points.map(p => <li key={p} className="flex gap-2.5"><span className="mt-2 size-1 shrink-0 rounded-full bg-faint" />{p}</li>)}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* EXPLAINER USP */}
      <section className="border-y border-line/60 bg-ink-1/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 grid-cols-1 lg:grid-cols-2 lg:items-center">
          <motion.div {...rise} className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet">Explainers, not renders</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">A video made for one student, playing while it&rsquo;s still being written.</h2>
            <p className="mt-5 text-lg leading-relaxed text-mute">
              Sam writes a lesson as a script of scenes (diagrams, code traces, worked equations, a quick check) and the browser animates and narrates each one as it arrives.
              No rendering farm and no minutes of waiting. Aarav gets cricket examples in Hinglish; Meera gets diagrams. Same concept, same teacher&rsquo;s aim.
            </p>
          </motion.div>
          <motion.div {...rise} className="card grid min-w-0 grid-cols-1 gap-3 p-5 font-mono text-[12.5px] leading-relaxed">
            {SCRIPT.map((l, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.18 }}
                className="flex min-w-0 gap-3 rounded-lg border border-line bg-ink-0 px-3 py-2">
                <span className="text-lime">{l[0]}</span><span className="truncate text-mute">{l[1]}</span>
              </motion.div>
            ))}
            <p className="pt-1 text-center font-sans text-xs text-faint">each line becomes an animated, narrated scene the moment it lands</p>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
        <Mark size={56} className="mx-auto" />
        <h2 className="mx-auto mt-6 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Upload a course. Watch every student find their way through it.</h2>
        <div className="mt-8 flex justify-center gap-3">
          <Button size="lg" onClick={() => router.push("/teacher")}>Start as a teacher</Button>
          <Button size="lg" variant="ghost" onClick={() => router.push("/join")}>Join a class</Button>
        </div>
      </section>
      <footer className="border-t border-line/60 py-8 text-center text-xs text-faint">Sam · built for students from school to university</footer>
    </main>
  );
}

const LOOPS = [
  { k: "Teacher → Sam", tone: "bg-sky/15 text-sky", title: "The course becomes a map", points: ["Paste an outline; Sam turns it into concepts, objectives and prerequisites", "Edit anything, then tell Sam how to teach: tone, exam focus, what to never do"] },
  { k: "Sam → Student", tone: "bg-violet/15 text-violet", title: "Every student gets their own path", points: ["Explainers in their language, style and interests", "Practice that hunts the exact misconception", "Sam remembers how each student learns"] },
  { k: "Student → Teacher", tone: "bg-lime/15 text-lime", title: "Learning you can actually see", points: ["Held-out before/after checks prove what was learnt", "Live mastery heatmap, who passed, who is stuck, and why", "Push a video or practice set to one student in a click"] },
];

const SCRIPT: [string, string][] = [
  ["title", `{"text":"Recursion","say":"Aarav, how does a batting order end?"}`],
  ["code", `{"code":"def fact(n):\\n  if n == 0: return 1"...}`],
  ["flow", `{"steps":["fact(3)","fact(2)","fact(1)","fact(0) = 1"]...}`],
  ["compare", `{"left":"With base case","right":"Without: stack overflow"}`],
  ["quiz", `{"q":"What does fact(0) return?","answer":0...}`],
];

/** Hero illustration: teacher → Sam → three students, with learning flowing back. */
function Bridge() {
  const students = [
    { y: 70, name: "Aarav", tag: "Hinglish · cricket", m: 0.42, c: "var(--color-gold)" },
    { y: 200, name: "Meera", tag: "visual · diagrams", m: 0.91, c: "var(--color-lime)" },
    { y: 330, name: "Kabir", tag: "step-by-step", m: 0.24, c: "var(--color-coral)" },
  ];
  return (
    <div className="card relative aspect-[5/4] w-full overflow-hidden p-0">
      <svg viewBox="0 0 520 420" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id="orb"><stop offset="0" stopColor="var(--color-violet)" stopOpacity=".55" /><stop offset="1" stopColor="var(--color-violet)" stopOpacity="0" /></radialGradient>
          <linearGradient id="wire" x1="0" x2="1"><stop offset="0" stopColor="var(--color-sky)" stopOpacity=".5" /><stop offset="1" stopColor="var(--color-lime)" stopOpacity=".5" /></linearGradient>
        </defs>
        {/* teacher card */}
        <g transform="translate(22 150)">
          <rect width="120" height="120" rx="16" fill="var(--color-ink-2)" stroke="var(--color-line)" />
          <text x="14" y="26" fill="var(--color-mute)" fontSize="10" fontFamily="var(--font-geist-mono)">TEACHER</text>
          <text x="14" y="46" fill="var(--color-chalk)" fontSize="13" fontWeight="600">CS102 · DSA</text>
          {[62, 76, 90, 104].map((y, i) => <rect key={y} x="14" y={y} width={[78, 64, 86, 52][i]} height="5" rx="2.5" fill="var(--color-line)" />)}
        </g>
        <path d="M142 210 C 190 210, 200 210, 236 210" stroke="url(#wire)" strokeWidth="2" fill="none" strokeDasharray="4 6" />
        {/* Sam orb */}
        <circle cx="270" cy="210" r="90" fill="url(#orb)"><animate attributeName="r" values="80;95;80" dur="4s" repeatCount="indefinite" /></circle>
        <circle cx="270" cy="210" r="34" fill="var(--color-ink-1)" stroke="var(--color-violet)" strokeOpacity=".6" />
        <path d="M270 192l3.6 8.8 8.8 3.6-8.8 3.6-3.6 8.8-3.6-8.8-8.8-3.6 8.8-3.6z" fill="var(--color-lime)"><animateTransform attributeName="transform" type="rotate" from="0 270 210" to="360 270 210" dur="16s" repeatCount="indefinite" /></path>
        <text x="270" y="268" fill="var(--color-violet)" fontSize="11" textAnchor="middle" fontFamily="var(--font-geist-mono)">SAM</text>
        {students.map((s, i) => {
          const d = `M304 210 C 340 210, 340 ${s.y + 22}, 372 ${s.y + 22}`;
          return (
            <g key={s.name}>
              <path d={d} stroke="var(--color-line)" strokeWidth="2" fill="none" />
              <circle r="4" fill="var(--color-violet)"><animateMotion dur="2.6s" begin={`${i * 0.7}s`} repeatCount="indefinite" path={d} /></circle>
              <circle r="3" fill={s.c}><animateMotion dur="3.2s" begin={`${0.4 + i * 0.9}s`} repeatCount="indefinite" path={d} keyPoints="1;0" keyTimes="0;1" calcMode="linear" /></circle>
              <g transform={`translate(372 ${s.y})`}>
                <rect width="128" height="46" rx="12" fill="var(--color-ink-2)" stroke="var(--color-line)" />
                <text x="12" y="19" fill="var(--color-chalk)" fontSize="12" fontWeight="600">{s.name}</text>
                <text x="12" y="34" fill="var(--color-mute)" fontSize="9.5">{s.tag}</text>
                <rect x="88" y="14" width="28" height="4" rx="2" fill="var(--color-ink-3)" />
                <rect x="88" y="14" width={28 * s.m} height="4" rx="2" fill={s.c} />
              </g>
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-3 left-4 right-4 flex justify-between font-mono text-[10.5px] text-faint">
        <span><span className="text-violet">●</span> lessons out</span><span><span className="text-lime">●</span> learning back</span>
      </div>
    </div>
  );
}
