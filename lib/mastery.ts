// The learning model: evidence-only mastery (watching a video is not evidence; answering is).
import type { Card, Concept, ConceptState, Course, Student } from "./types";

const DIFF = { 1: 0.3, 2: 0.55, 3: 0.8 } as const;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export const blank = (): ConceptState => ({ mastery: 0, attempts: 0, correct: 0, lastAt: 0, misconceptions: [] });

/** Elo-style: a surprise moves mastery more than an expected result. */
export function answer(s: ConceptState, correct: boolean, difficulty: 1 | 2 | 3, misconception?: string | null): ConceptState {
  const expected = 1 / (1 + Math.exp(-8 * (s.mastery - DIFF[difficulty])));
  const lr = 0.22 + 0.08 * (difficulty - 1);
  return {
    ...s,
    mastery: clamp(s.mastery + lr * ((correct ? 1 : 0) - expected)),
    attempts: s.attempts + 1,
    correct: s.correct + (correct ? 1 : 0),
    lastAt: Date.now(),
    misconceptions: !correct && misconception ? [...s.misconceptions.filter(m => m !== misconception), misconception].slice(-6) : s.misconceptions,
  };
}

export const difficultyFor = (m: number): 1 | 2 | 3 => (m < 0.35 ? 1 : m < 0.7 ? 2 : 3);

export const allConcepts = (c: Course): Concept[] => c.modules.flatMap(m => m.concepts);

export type Status = "mastered" | "learning" | "ready" | "locked";
export function status(course: Course, st: Student, concept: Concept): Status {
  const s = st.concepts[concept.id];
  if (s && s.mastery >= course.passMastery) return "mastered";
  if (concept.prereqs.some(p => (st.concepts[p]?.mastery ?? 0) < course.passMastery * 0.75)) return "locked";
  return s && s.attempts > 0 ? "learning" : "ready";
}

/** Next best concept: earliest unlocked concept not yet mastered (course order = teacher's intended order). */
export function nextConcept(course: Course, st: Student): Concept | null {
  const cs = allConcepts(course);
  return cs.find(c => ["learning", "ready"].includes(status(course, st, c))) ?? cs.find(c => status(course, st, c) !== "mastered") ?? null;
}

export function progress(course: Course, st: Student) {
  const cs = allConcepts(course);
  const mastered = cs.filter(c => status(course, st, c) === "mastered").length;
  const avg = cs.length ? cs.reduce((a, c) => a + (st.concepts[c.id]?.mastery ?? 0), 0) / cs.length : 0;
  return { mastered, total: cs.length, avg, passed: cs.length > 0 && mastered === cs.length };
}

// Leitner flashcards, short intervals so the demo shows cards coming back.
const GAP = [0, 60e3, 10 * 60e3, 864e5, 3 * 864e5, 7 * 864e5];
export function review(c: Card, correct: boolean, now = Date.now()): Card {
  const box = correct ? Math.min(c.box + 1, 5) : 1;
  return { ...c, box, due: now + GAP[box] };
}
