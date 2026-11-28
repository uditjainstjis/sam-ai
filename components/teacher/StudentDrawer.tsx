"use client";
// Slide-over for one student: progress, proof of learning, Sam's memory, AI remark, and a "send material" composer.
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Bar, Button, Ring, VerdictChip, ago, api, masteryColor } from "@/components/ui";
import type { Course, Push, Student } from "@/lib/types";
import { I, Sparkle, pct, signedPts, type StudentSummary } from "./kit";

type Remark = NonNullable<Student["remark"]>;
// Session-wide: a student whose remark is already being written is never auto-requested again (the 4 s poll re-renders constantly).
const requested = new Set<string>();

export function StudentDrawer({ student: s, course, onClose, toast }: { student: StudentSummary; course: Course; onClose: () => void; toast: (t: string, tone?: "ok" | "err") => void }) {
  const [local, setLocal] = useState<Remark | null>(null);
  const [loading, setLoading] = useState(false);
  const remark = local && (!s.remark || local.at >= s.remark.at) ? local : s.remark;
  const first = s.name.split(" ")[0];
  const all = course.modules.flatMap(m => m.concepts);

  const fetchRemark = async () => {
    setLoading(true);
    try { setLocal(await api<Remark>("remark", { studentId: s.id })); }
    catch (e) { toast(`Couldn't write the remark: ${(e as Error).message}`, "err"); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    if (s.remark || requested.has(s.id)) return;
    requested.add(s.id); fetchRemark();
  }, [s.id]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);

  const checks = all.filter(c => s.concepts[c.id]?.pre != null);
  const sec = "font-mono text-[11px] uppercase tracking-wider text-faint";

  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-ink-0/60 backdrop-blur-[2px]" onClick={onClose}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <motion.aside role="dialog" aria-modal aria-label={`${s.name} details`}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[520px] flex-col border-l border-line bg-ink-1 shadow-[-30px_0_60px_-30px_rgba(0,0,0,.8)]"
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
        <header className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold tracking-tight">{s.name}</h2>
              <VerdictChip v={s.verdict} />
            </div>
            <p className="mt-0.5 truncate text-xs text-mute">
              {s.profile ? `${s.profile.style} learner · ${s.profile.pace} pace · ${s.profile.language}` : "Profile not set yet"} · active {ago(s.lastActive)}
            </p>
          </div>
          <button aria-label="Close" onClick={onClose} className="focus-ring grid size-9 place-items-center rounded-lg text-mute hover:bg-ink-3 hover:text-chalk"><I.x /></button>
        </header>

        <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
          {/* progress + gain */}
          <div className="flex items-center gap-5">
            <Ring value={s.avg} size={96} stroke={8} color={masteryColor(s.avg, 1)}>
              <div><p className="font-mono text-xl tabular-nums">{pct(s.avg)}</p><p className="text-[10px] text-faint">mastery</p></div>
            </Ring>
            <div className="grid flex-1 grid-cols-2 gap-3">
              <div className="rounded-xl border border-line bg-ink-0/50 p-3">
                <p className="font-mono text-2xl tabular-nums">{s.mastered}<span className="text-base text-faint">/{s.total}</span></p>
                <p className="text-[11px] text-mute">concepts learnt</p>
              </div>
              <div className="rounded-xl border border-line bg-ink-0/50 p-3">
                <p className={`font-mono text-2xl tabular-nums ${s.learningGain == null ? "text-faint" : s.learningGain >= 0 ? "text-lime" : "text-coral"}`}>
                  {s.learningGain == null ? "—" : signedPts(s.learningGain)}{s.learningGain != null && <span className="text-sm"> pts</span>}
                </p>
                <p className="text-[11px] text-mute">pre → post check</p>
              </div>
            </div>
          </div>

          {/* AI remark */}
          <section className="relative overflow-hidden rounded-2xl border border-violet/25 bg-violet/[.06] p-4">
            <div className="mb-2 flex items-center gap-2">
              <Sparkle />
              <span className="text-[13px] font-medium text-violet">Sam's remark</span>
              {remark && !loading && <span className="text-[11px] text-faint">· {ago(remark.at)}</span>}
              <button onClick={fetchRemark} disabled={loading} className="focus-ring ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-mute hover:text-chalk disabled:opacity-40">
                <I.refresh className={`size-3 ${loading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            {loading && !remark ? (
              <div className="space-y-2 py-1"><div className="shimmer h-3 rounded" /><div className="shimmer h-3 w-11/12 rounded" /><div className="shimmer h-3 w-2/3 rounded" /></div>
            ) : remark ? (
              <p className={`text-[14px] leading-relaxed text-chalk/90 transition-opacity ${loading ? "opacity-50" : ""}`}>{remark.text}</p>
            ) : <p className="text-[13px] text-mute">No remark yet.</p>}
          </section>

          {/* memory */}
          <section>
            <p className={`${sec} mb-2.5 flex items-center gap-1.5`}><Sparkle className="size-3" /> How {first} learns · Sam's memory</p>
            {s.memory.length ? (
              <ul className="space-y-2">{s.memory.map((m, i) => (
                <li key={i} className="flex gap-2.5 text-[13px] leading-relaxed text-chalk/85"><span className="mt-2 size-1 shrink-0 rounded-full bg-violet" />{m}</li>
              ))}</ul>
            ) : <p className="text-[13px] text-mute">Sam writes notes here after {first}'s first sessions.</p>}
            {s.profile?.interests && <p className="mt-3 text-xs text-faint">Interests: {s.profile.interests}{s.profile.goal && <> · Goal: “{s.profile.goal}”</>}</p>}
          </section>

          {/* per concept */}
          <section>
            <div className="mb-2.5 flex items-baseline justify-between">
              <p className={sec}>What {first} has learnt</p>
              {checks.length > 0 && <p className="text-[11px] text-faint">held-out check: pre → post</p>}
            </div>
            <ul className="space-y-3">
              {all.map(c => {
                const cs = s.concepts[c.id];
                return (
                  <li key={c.id}>
                    <div className="flex items-baseline gap-2 text-[13px]">
                      <span className={`min-w-0 flex-1 truncate ${cs?.status === "locked" ? "text-faint" : ""}`}>{c.name}</span>
                      {cs?.pre != null && (
                        <span className="shrink-0 font-mono text-[11px] text-mute">
                          {pct(cs.pre)}{cs.post != null && <> → <span className="text-lime">{pct(cs.post)}</span></>}
                        </span>
                      )}
                      <span className="w-10 shrink-0 text-right font-mono text-[12px] tabular-nums" style={{ color: masteryColor(cs?.mastery, cs?.attempts) }}>
                        {cs?.attempts ? pct(cs.mastery) : cs?.status === "locked" ? "lock" : "—"}
                      </span>
                    </div>
                    <Bar value={cs?.mastery ?? 0} color={masteryColor(cs?.mastery, cs?.attempts)} className="mt-1.5" />
                    {!!cs?.misconceptions.length && <p className="mt-1 text-[11px] text-coral/90">Confuses: {cs.misconceptions.map(m => `“${m}”`).join(", ")}</p>}
                  </li>
                );
              })}
            </ul>
          </section>

          <Composer student={s} course={course} toast={toast} />

          {/* activity */}
          <section>
            <p className={`${sec} mb-2.5`}>Recent activity</p>
            <ul className="space-y-2.5 border-l border-line pl-4">
              {s.events.slice(-12).reverse().map((e, i) => (
                <li key={`${e.at}-${i}`} className="relative text-[13px] leading-snug">
                  <span className={`absolute -left-[19.5px] top-1.5 size-1.5 rounded-full ${e.correct === false ? "bg-coral" : e.correct ? "bg-lime" : "bg-faint"}`} />
                  <span className="text-chalk/85">{e.detail}</span> <span className="whitespace-nowrap text-[11px] text-faint">{ago(e.at)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </motion.aside>
    </>
  );
}

const KINDS: { k: Push["kind"]; label: string; icon: keyof typeof I }[] = [
  { k: "video", label: "Video", icon: "play" }, { k: "quiz", label: "Practice", icon: "pen" }, { k: "note", label: "Note", icon: "note" },
];

function Composer({ student: s, course, toast }: { student: StudentSummary; course: Course; toast: (t: string, tone?: "ok" | "err") => void }) {
  const all = course.modules.flatMap(m => m.concepts);
  // Default to the weakest concept the student has actually tried.
  const weakest = all.filter(c => s.concepts[c.id]?.attempts).sort((a, b) => s.concepts[a.id].mastery - s.concepts[b.id].mastery)[0] ?? all[0];
  const [conceptId, setConceptId] = useState(weakest?.id ?? "");
  const [kind, setKind] = useState<Push["kind"]>("video");
  const [note, setNote] = useState("");
  const [target, setTarget] = useState<"me" | "all">("me");
  const [busy, setBusy] = useState(false);
  const first = s.name.split(" ")[0];

  const send = async () => {
    setBusy(true);
    try {
      await api("push", { courseId: course.id, target: target === "all" ? "all" : s.id, conceptId, kind, note });
      toast(target === "all" ? "Sent. It's on every student's home now." : `Sent. It's on ${first}'s home now.`);
      setNote("");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };

  return (
    <section className="rounded-2xl border border-line bg-ink-0/40 p-4">
      <p className="mb-3 text-[13px] font-medium">Send material</p>
      <div className="space-y-3">
        <select aria-label="Concept" value={conceptId} onChange={e => setConceptId(e.target.value)} className="field py-2 text-[13px]">
          {all.map(c => <option key={c.id} value={c.id}>{c.name}{s.concepts[c.id]?.attempts ? ` · ${pct(s.concepts[c.id].mastery)}` : ""}</option>)}
        </select>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-ink-0 p-1" role="radiogroup" aria-label="Material type">
          {KINDS.map(({ k, label, icon }) => {
            const Icon = I[icon];
            return (
              <button key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                className={`focus-ring inline-flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] transition-colors ${kind === k ? "bg-ink-3 text-chalk" : "text-mute hover:text-chalk"}`}>
                <Icon className="size-3.5" />{label}
              </button>
            );
          })}
        </div>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={600}
          placeholder="Note to Sam, e.g. Explain pointer updates using a train-coupling analogy" className="field resize-none text-[13px] leading-relaxed" />
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-line p-0.5 text-xs" role="radiogroup" aria-label="Send to">
            {(["me", "all"] as const).map(t => (
              <button key={t} role="radio" aria-checked={target === t} onClick={() => setTarget(t)}
                className={`focus-ring rounded-md px-2.5 py-1 transition-colors ${target === t ? "bg-ink-3 text-chalk" : "text-mute hover:text-chalk"}`}>
                {t === "me" ? `Only ${first}` : "Whole class"}
              </button>
            ))}
          </div>
          <Button size="sm" className="ml-auto" loading={busy} disabled={!conceptId} onClick={send}>{!busy && <I.send className="size-3.5" />}Send</Button>
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-faint"><Sparkle className="mt-px size-3 shrink-0" />Sam builds it in {first}'s own style{s.profile ? ` (${s.profile.style}, ${s.profile.language})` : ""}, following your note.</p>
      </div>
    </section>
  );
}
