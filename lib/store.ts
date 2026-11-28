import { addToSet, get, id, members, set, update } from "./db";
import type { Course, LearnEvent, Push, Student } from "./types";

export const getCourse = (cid: string) => get<Course>(`course:${cid}`);
export const getStudent = (sid: string) => get<Student>(`student:${sid}`);
export const getPushes = async (cid: string) => (await get<Push[]>(`pushes:${cid}`)) ?? [];

export async function saveCourse(c: Course) {
  await set(`course:${c.id}`, c);
  await set(`code:${c.code}`, c.id);
  await addToSet("courses", c.id);
}

export async function listCourses() {
  const ids = await members("courses");
  return (await Promise.all(ids.map(getCourse))).filter(Boolean).sort((a, b) => b!.createdAt - a!.createdAt) as Course[];
}

export const courseIdByCode = (code: string) => get<string>(`code:${code.trim().toUpperCase()}`);

export async function newStudent(courseId: string, name: string, extra: Partial<Student> = {}) {
  const st: Student = { id: id(), name: name.trim().slice(0, 40), courseId, concepts: {}, memory: [], events: [], cards: [], joinedAt: Date.now(), ...extra };
  st.events.unshift({ at: st.joinedAt, kind: "joined", detail: `${st.name} joined the class` });
  await set(`student:${st.id}`, st);
  await addToSet(`roster:${courseId}`, st.id);
  return st;
}

export async function roster(courseId: string) {
  const ids = await members(`roster:${courseId}`);
  return (await Promise.all(ids.map(getStudent))).filter(Boolean) as Student[];
}

export const updateStudent = (sid: string, fn: (s: Student) => Student | void) => update<Student>(`student:${sid}`, fn);

export function logEvent(s: Student, e: Omit<LearnEvent, "at">) {
  s.events.push({ ...e, at: Date.now() });
  if (s.events.length > 200) s.events = s.events.slice(-200);
}

export async function addPush(p: Omit<Push, "id" | "at" | "openedBy">) {
  const push: Push = { ...p, id: id(8), at: Date.now(), openedBy: [] };
  const all = await getPushes(p.courseId);
  await set(`pushes:${p.courseId}`, [...all, push]);
  return push;
}

export async function markPushOpened(courseId: string, pushId: string, sid: string) {
  const all = await getPushes(courseId);
  const p = all.find(x => x.id === pushId);
  if (p && !p.openedBy.includes(sid)) { p.openedBy.push(sid); await set(`pushes:${courseId}`, all); }
  return p;
}

export const joinCode = () => id(6).toUpperCase();
