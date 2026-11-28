// Demo content: a CS course outline (as a teacher would paste it) and a class of students with real-looking history.
import { json, FAST } from "./ai";
import { allConcepts, blank } from "./mastery";
import { newStudent, updateStudent } from "./store";
import type { Course, LearnerProfile, Student } from "./types";

export const DEMO_OUTLINE = `CS102 — Data Structures & Algorithms in Python (B.Tech Year 1, Semester 2)
Aim: by the end-sem exam, every student can choose the right data structure for a problem, implement it in Python, and reason about its time complexity.

Unit 1: Thinking about cost
 - Big-O notation: counting steps, best/worst case, comparing growth
 - Python lists as dynamic arrays: indexing, append, insert, amortised cost
Unit 2: Recursion
 - Base case and recursive case
 - The call stack: tracing recursive calls, stack overflow
 - Recursion vs iteration
Unit 3: Linear structures
 - Stacks (LIFO): push/pop, bracket matching
 - Queues (FIFO) and deque
 - Linked lists: nodes, pointers, insertion and deletion
Unit 4: Searching and sorting
 - Binary search on sorted data
 - Merge sort: divide and conquer, O(n log n)
Unit 5: Trees
 - Binary trees and traversals (in/pre/post order)
 - Binary search trees: insert and search`;

export const DEMO_MOTIVATION = `Half this class failed recursion last year. Be patient there and always make them trace by hand before running code.
Exams are pen-and-paper: push them to predict output, not just read it. Use Indian everyday examples. Never hand out full assignment solutions.`;

// Hand-written traps for the demo course, keyed by concept-name keyword.
const TRAPS: Record<string, string[]> = {
  "big-o": ["drops the wrong term", "thinks O(2n) beats O(n)"],
  list: ["insert(0) is O(1)", "confuses index with length"],
  base: ["missing base case", "base case never reached"],
  stack: ["recursion runs in parallel", "forgets return value bubbles up"],
  iteration: ["recursion always faster"],
  lifo: ["pops from the wrong end"],
  queue: ["uses list.pop(0) without cost"],
  linked: ["loses reference to next node", "off-by-one at head"],
  binary: ["mid = (lo+hi)/2 float", "searches unsorted data"],
  merge: ["merge step drops leftovers"],
  traversal: ["mixes pre- and in-order"],
  "search tree": ["inserts duplicates on wrong side"],
};
const trapsFor = (name: string) => Object.entries(TRAPS).find(([k]) => name.toLowerCase().includes(k))?.[1] ?? [];

type Persona = { name: string; profile: LearnerProfile; curve: (i: number, n: number) => number | null; memory: string[]; asks: string[]; idleHours: number };

const PERSONAS: Persona[] = [
  { name: "Meera Iyer", profile: { language: "English", style: "visual", pace: "deep", interests: "sketching, chess", goal: "Top the class and crack a Google internship" },
    curve: () => 0.86, idleHours: 2,
    memory: ["Draws the call stack herself before asking; diagrams land instantly", "Prefers proofs of why, not just how", "Chess analogies (search trees of moves) work well"],
    asks: ["Why is merge sort O(n log n) and not O(n²)?", "Can a BST degrade to a linked list?"] },
  { name: "Aarav Sharma", profile: { language: "Hinglish", style: "examples", pace: "quick", interests: "cricket, IPL stats", goal: "Pass DSA without backlog" },
    curve: (i) => (i < 3 ? 0.78 : i < 5 ? 0.34 : null), idleHours: 5,
    memory: ["Cricket examples (batting order, scorecards) make abstract ideas click", "Rushes quizzes; misses on tracing questions, not recall", "Gets defensive when told he is wrong; ask him to predict first"],
    asks: ["Meri recursion kabhi rukti kyun nahi?", "Factorial ka base case 0 hai ya 1?", "Stack overflow ka matlab exactly kya hai?"] },
  { name: "Zoya Khan", profile: { language: "Hinglish", style: "story", pace: "steady", interests: "Bollywood, baking", goal: "Understand it properly, not mug up" },
    curve: (i, n) => (i < Math.ceil(n * 0.55) ? 0.74 + (i % 2) * 0.06 : null), idleHours: 20,
    memory: ["Story framing (characters passing a parcel) helps her with pointers", "Steady: does every practice set fully", "Confuses head/tail updates in linked lists"],
    asks: ["Linked list mein delete karte waqt next ka kya hota hai?"] },
  { name: "Ishaan Verma", profile: { language: "English", style: "examples", pace: "quick", interests: "F1, startups", goal: "Build a startup, needs DSA for interviews" },
    curve: (i, n) => (i < Math.ceil(n * 0.4) ? 0.71 : i === Math.ceil(n * 0.4) ? 0.52 : null), idleHours: 9,
    memory: ["Likes real-world cost framing (latency, money)", "Skips videos, jumps straight to practice"],
    asks: ["Is a deque just a list with extra steps?"] },
  { name: "Kabir Singh", profile: { language: "English", style: "step-by-step", pace: "steady", interests: "Valorant, football", goal: "Not sure yet" },
    curve: (i) => (i === 0 ? 0.24 : null), idleHours: 76,
    memory: ["Only one short session so far; disengaged after two wrong answers"],
    asks: [] },
];

/** Adds the demo class to a course: five students whose histories follow the course's own concepts. */
export async function seedStudents(course: Course) {
  const cs = allConcepts(course), now = Date.now();
  let traps: Record<string, string[]> = Object.fromEntries(cs.map(c => [c.id, trapsFor(c.name)]));
  if (Object.values(traps).every(t => !t.length)) {
    try {
      const r = await json<{ traps: Record<string, string[]> }>({ model: FAST, system: "Return ONLY JSON.",
        messages: [{ role: "user", content: `For each concept, give 2 common student misconceptions as 3-7 word labels. {"traps":{"<concept id>":["..",".."]}}\n${cs.map(c => `${c.id}: ${c.name} — ${c.summary}`).join("\n")}` }] });
      traps = { ...traps, ...r.traps };
    } catch { /* seeded students simply have no misconception labels */ }
  }
  const out: Student[] = [];
  for (const p of PERSONAS) {
    const st = await newStudent(course.id, p.name, { profile: p.profile, memory: p.memory });
    await updateStudent(st.id, s => {
      const last = now - p.idleHours * 36e5;
      s.events = [{ at: last - 4 * 864e5, kind: "joined", detail: `${p.name} joined the class` }];
      let t = last - 3 * 864e5;
      cs.forEach((c, i) => {
        const m = p.curve(i, cs.length); if (m == null) return;
        const attempts = 3 + ((i * 7 + p.name.length) % 6), correct = Math.round(attempts * Math.min(0.95, m + 0.08));
        const tr = traps[c.id] ?? [];
        // Held-out checks: everyone sat the pre-check; only students who reached the bar sat the post-check.
        const pre = 0.15 + ((i * 13 + p.name.length * 7) % 25) / 100;
        s.concepts[c.id] = { ...blank(), mastery: m, attempts, correct, lastAt: t, seenVideo: p.name !== "Ishaan Verma",
          misconceptions: m < 0.6 ? tr : m < 0.8 ? tr.slice(0, 1) : [], pre, post: m >= course.passMastery ? Math.min(1, m + 0.04) : undefined };
        if (p.name !== "Ishaan Verma") s.events.push({ at: t, kind: "video", conceptId: c.id, detail: `Watched a ${p.profile.style} explainer on ${c.name}` });
        t += 25 * 6e4;
        s.events.push({ at: t, kind: "quiz", conceptId: c.id, correct: m >= 0.6, detail: `Practice on ${c.name}: ${correct}/${attempts} right` + (m < 0.6 && tr[0] ? ` — keeps hitting "${tr[0]}"` : "") });
        t = Math.min(last, t + (last - t) / Math.max(2, cs.length - i));
      });
      p.asks.forEach((q, k) => s.events.push({ at: last - k * 36e5, kind: "tutor", detail: `Asked Sam: "${q}"` }));
      s.events.sort((a, b) => a.at - b.at);
      s.cards = [];
    });
    out.push(st);
  }
  return out;
}
