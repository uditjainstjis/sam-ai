// node lib/mastery.check.ts — fails loudly if the learning model breaks.
import assert from "node:assert";
import { answer, blank, nextConcept, progress, review, status } from "./mastery.ts";
import type { Course, Student } from "./types.ts";

let s = blank();
for (let i = 0; i < 6; i++) s = answer(s, true, 2);
assert(s.mastery > 0.6, `6 right answers should build mastery, got ${s.mastery}`);
const before = s.mastery; s = answer(s, false, 1, "off-by-one");
assert(s.mastery < before && s.misconceptions.includes("off-by-one"), "an easy miss must cost mastery and log the trap");
let hard = blank(); hard = answer(hard, true, 3);
let easy = blank(); easy = answer(easy, true, 1);
assert(hard.mastery > easy.mastery, "a surprising hard win must count more than an easy one");

const course = { passMastery: 0.7, modules: [{ id: "m", title: "", concepts: [
  { id: "a", name: "A", summary: "", objectives: [], prereqs: [] },
  { id: "b", name: "B", summary: "", objectives: [], prereqs: ["a"] }] }] } as unknown as Course;
const st = { concepts: {} } as Student;
assert.equal(status(course, st, course.modules[0].concepts[1]), "locked");
assert.equal(nextConcept(course, st)?.id, "a");
st.concepts.a = { ...blank(), mastery: 0.8, attempts: 3 };
assert.equal(nextConcept(course, st)?.id, "b");
st.concepts.b = { ...blank(), mastery: 0.75, attempts: 3 };
assert(progress(course, st).passed);

const c = review({ id: "x", conceptId: "a", front: "", back: "", due: 0, box: 3 }, false, 0);
assert(c.box === 1 && c.due === 60e3, "a missed card goes back to box 1");
console.log("mastery ok", s.mastery.toFixed(3), hard.mastery.toFixed(3), easy.mastery.toFixed(3));
