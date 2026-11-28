import { allConcepts, progress } from "./mastery";
import type { Course, Student } from "./types";

export type Verdict = "passed" | "on-track" | "needs-help" | "at-risk";

/** Rule-based status the teacher sees instantly; the AI remark explains it. */
export function verdict(course: Course, st: Student, now = Date.now()): Verdict {
  const p = progress(course, st);
  if (p.passed) return "passed";
  const states = allConcepts(course).map(c => st.concepts[c.id]).filter(Boolean);
  const idleH = (now - (st.events.at(-1)?.at ?? st.joinedAt)) / 36e5;
  const attempted = states.filter(s => s!.attempts > 0);
  if ((idleH > 48 && p.avg < 0.25) || (attempted.length > 0 && attempted.every(s => s!.mastery < 0.35))) return "at-risk";
  if (attempted.some(s => s!.attempts >= 4 && s!.mastery < course.passMastery * 0.65)) return "needs-help";
  return "on-track";
}
