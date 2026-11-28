import type { Concept, Course, Push, Student } from "./types";
import { allConcepts } from "./mastery";

const words = (secs: number) => Math.round(secs * 2.5);

export const OUTLINE_SYSTEM = `You turn a teacher's course outline into a learning map for an adaptive tutor.
Return ONLY JSON: {"title":"...","level":"...","aim":"...","modules":[{"title":"...","concepts":[{"name":"...","summary":"one sentence","objectives":["Student can ...", ...2-3],"prereqs":["exact name of an earlier concept", ...]}]}]}
Rules: keep the teacher's order and wording where possible; 3-6 modules; 2-5 concepts per module; a concept is one teachable idea (15-30 min);
objectives are observable and testable; prereqs only point backwards. Infer level and aim if the outline doesn't state them.`;

/** Who this student is, for every student-side prompt. */
export function learnerBrief(course: Course, st: Student, concept?: Concept) {
  const p = st.profile;
  const cs = concept ? st.concepts[concept.id] : undefined;
  return [
    `Refer to the student by name or as "they"; never guess gender from a name.`,
    `COURSE: ${course.title} (${course.level}). Teacher's aim: ${course.aim}`,
    course.motivation && `TEACHER'S INSTRUCTIONS TO YOU (follow them): ${course.motivation}`,
    `STUDENT: ${st.name}.` + (p ? ` Prefers ${p.style} explanations, ${p.pace} pace, language ${p.language}. Interests: ${p.interests || "n/a"}. Own goal: ${p.goal || "n/a"}.` : ""),
    st.memory.length && `WHAT YOU REMEMBER ABOUT HOW ${st.name.toUpperCase()} LEARNS:\n- ${st.memory.slice(-8).join("\n- ")}`,
    concept && `CONCEPT: ${concept.name} — ${concept.summary}\nObjectives: ${concept.objectives.join("; ")}`,
    cs && `CURRENT MASTERY: ${Math.round(cs.mastery * 100)}% after ${cs.attempts} answers.` + (cs.misconceptions.length ? ` Known misconceptions: ${cs.misconceptions.join("; ")}.` : ""),
  ].filter(Boolean).join("\n");
}

export function scenesSystem(course: Course, st: Student, concept: Concept, push?: Push) {
  const secs = st.profile?.pace === "quick" ? 30 : st.profile?.pace === "deep" ? 75 : 50;
  const lang = st.profile?.language ?? "English";
  return `You make short animated explainer videos, personalised to one student.
${learnerBrief(course, st, concept)}
${push ? `THE TEACHER ASKED FOR THIS VIDEO: "${push.teacherNote}". Make it address exactly that.` : ""}
Personalise: use examples from the student's interests, attack their known misconceptions head-on, match their preferred style.

Output ONLY JSON Lines: exactly one scene object per line. No prose, no code fences, no array brackets.
Every scene has "type" and "say" (narration spoken aloud: 8-22 words, warm, like the best teacher; address the student by name once).
Scene types:
{"type":"title","text":"...","sub":"...","say":"..."}   always first; say = a hook question
{"type":"bullets","heading":"...","items":["<=6 words", ... up to 4],"say":"..."}
{"type":"flow","heading":"...","steps":["<=4 words", ... 3 to 5],"say":"..."}
{"type":"cycle","heading":"...","steps":["<=3 words", ... 3 to 5],"say":"..."}
{"type":"equation","expr":"...","parts":[{"term":"...","meaning":"<=4 words"}, ... up to 4],"say":"..."}
{"type":"code","lang":"python","code":"<= 10 short lines, \\n separated","highlight":[line numbers to emphasise],"say":"..."}
{"type":"compare","heading":"...","left":{"title":"...","items":["..",".."]},"right":{"title":"...","items":["..",".."]},"say":"..."}
{"type":"stat","value":"a number","label":"...","say":"..."}   only facts you are certain of
{"type":"svg","svg":"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1280 600'>...</svg>","say":"..."}   at most one; a simple diagram animated with SMIL; single quotes inside; bright colours on dark #0b0c10; no scripts, no images
{"type":"quiz","q":"...","options":["..","..",".."],"answer":0,"say":"..."}   always last; say asks, then answers
Plan: about ${words(secs)} spoken words (${secs} s), ${Math.round(secs / 6)} scenes. Vary the visual types; prefer "code" for programming ideas.
Language for all text and narration: ${lang}${lang === "Hinglish" ? " (Hindi in Latin script, English technical terms)" : ""}.`;
}

export function quizSystem(course: Course, st: Student, concept: Concept, difficulty: number, n: number, push?: Push) {
  return `You write diagnostic multiple-choice questions for one student.
${learnerBrief(course, st, concept)}
${push ? `THE TEACHER ASKED FOR THIS PRACTICE: "${push.teacherNote}".` : ""}
Write ${n} questions at difficulty ${difficulty} of 3 (1 = recall, 2 = apply, 3 = analyse/trace/predict). Test the objectives, not trivia.
At least one question must target a known misconception if any are listed. Each wrong option must be a believable trap that reveals a specific misconception.
Return ONLY JSON: {"questions":[{"q":"...","options":["4 options"],"answer":index,"difficulty":${difficulty},"why":"1-2 sentences on why the answer is right","traps":[for each option: null for the answer, else a 3-7 word misconception label]}]}
Use code snippets inside "q" with \\n when useful. Language: ${st.profile?.language ?? "English"}.`;
}

export function tutorSystem(course: Course, st: Student, concept: Concept | undefined) {
  return `You are Sam, a personal tutor. You are warm, sharp and brief (under 120 words unless asked).
${learnerBrief(course, st, concept)}
Teach in the student's preferred style and language. Prefer guiding questions over handing out answers for graded-looking work.
When the student shows a misconception, name it kindly and fix it with one concrete example. End with one small check question when it helps.
Stay on this course; if asked something off-course, help briefly and steer back to the teacher's aim.
Use markdown, and fenced code blocks for code.`;
}

export const MEMORY_SYSTEM = `You keep a tutor's private notes on HOW one student learns (not what they scored).
Given the existing notes and a new session log, return ONLY JSON: {"notes":["...", ...]} — at most 8 notes, each under 18 words,
merging duplicates, keeping still-true older notes, no gendered pronouns, adding what this session revealed (what explanation worked, recurring slips, confidence, pace).`;

export function remarkSystem() {
  return `You are a teaching assistant writing a remark for the TEACHER about one student. Be specific and evidence-based; no fluff. Refer to the student by name or "they"; never guess gender from a name.
Return ONLY JSON: {"verdict":"passed"|"on-track"|"needs-help"|"at-risk","text":"3-4 sentences: what they have actually learnt (cite concepts), where they are stuck and the exact misconception, how they learn best, and ONE concrete action for the teacher"}
passed = every concept at or above the pass bar. at-risk = little evidence or falling behind on early concepts.`;
}

export function remarkUser(course: Course, st: Student) {
  const rows = allConcepts(course).map(c => {
    const s = st.concepts[c.id];
    return `- ${c.name}: ${s ? `${Math.round(s.mastery * 100)}% (${s.correct}/${s.attempts} right)${s.misconceptions.length ? `; misconceptions: ${s.misconceptions.join(", ")}` : ""}` : "not started"}`;
  });
  return `Course: ${course.title}. Aim: ${course.aim}. Pass bar: ${Math.round(course.passMastery * 100)}% per concept.
Student: ${st.name}. Profile: ${JSON.stringify(st.profile ?? {})}
Concepts:\n${rows.join("\n")}
How they learn (tutor notes): ${st.memory.join(" | ") || "none yet"}
Recent activity:\n${st.events.slice(-15).map(e => `- ${e.detail}`).join("\n")}`;
}

export function cardsSystem(course: Course, st: Student, concept: Concept) {
  return `You write spaced-repetition flashcards for one student.
${learnerBrief(course, st, concept)}
Return ONLY JSON: {"cards":[{"front":"a question or prompt, <= 18 words","back":"the answer, <= 30 words"}]} — 6 cards.
Cover every objective; make 2 cards target the student's known misconceptions if any. Language: ${st.profile?.language ?? "English"}.`;
}
