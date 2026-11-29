// All of Sam's API in one place. POST /api/<action>, GET /api/<resource>/<id>.
import { FAST, SMART, json, streamResponse, streamText } from "@/lib/ai";
import { allConcepts, answer, blank, difficultyFor, progress, review, status } from "@/lib/mastery";
import { MEMORY_SYSTEM, OUTLINE_SYSTEM, cardsSystem, quizSystem, remarkSystem, remarkUser, scenesSystem, tutorSystem } from "@/lib/prompts";
import { DEMO_MOTIVATION, DEMO_OUTLINE, seedStudents } from "@/lib/seed";
import { withIds } from "@/lib/slug";
import { id } from "@/lib/db";
import * as S from "@/lib/store";
import type { Course, LearnerProfile, Push, QuizQuestion, Student } from "@/lib/types";
import { verdict } from "@/lib/verdict";
import { stt, tts, voiceEnabled, type Lang } from "@/lib/voice";

export const maxDuration = 120;

const ok = (data: unknown, status = 200) => Response.json(data, { status });
const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status });

async function ctx(studentId: string, conceptId?: string, pushId?: string) {
  const st = await S.getStudent(studentId); if (!st) throw new HttpError(404, "student not found");
  const course = await S.getCourse(st.courseId); if (!course) throw new HttpError(404, "course not found");
  const concept = conceptId ? allConcepts(course).find(c => c.id === conceptId) : undefined;
  if (conceptId && !concept) throw new HttpError(404, "concept not found");
  const push = pushId ? (await S.getPushes(course.id)).find(p => p.id === pushId) : undefined;
  return { st, course, concept, push };
}
/** Models sometimes write the string "null" for the correct option's trap. */
const clean = (q: Omit<QuizQuestion, "id">): QuizQuestion => ({ ...q, id: id(6), traps: q.options.map((_, i) => (i === q.answer || !q.traps?.[i] || q.traps[i] === "null" ? null : q.traps[i])) });
const VOICE_RULES = `\nTHIS IS A LIVE VOICE CALL. Speak, don't write: 1-3 short sentences per turn, no markdown, no lists, no code blocks.
Read code or symbols aloud in words ("n minus one"). Ask one question at a time and then stop talking so the student can answer.
The transcript may contain speech-recognition slips; infer what the student meant.`;
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

/** What the teacher dashboard needs per student, computed (no AI). */
function summary(course: Course, st: Student) {
  const p = progress(course, st);
  const last = st.events.at(-1)?.at ?? st.joinedAt;
  const gains = Object.values(st.concepts).filter(c => c.pre != null && c.post != null).map(c => c.post! - c.pre!);
  return {
    id: st.id, name: st.name, profile: st.profile, memory: st.memory, remark: st.remark, lastActive: last, ...p,
    verdict: verdict(course, st), learningGain: gains.length ? gains.reduce((a, b) => a + b, 0) / gains.length : null,
    concepts: Object.fromEntries(allConcepts(course).map(c => [c.id, { ...(st.concepts[c.id] ?? blank()), status: status(course, st, c) }])),
    events: st.events.slice(-40),
  };
}

const GET_ROUTES: Record<string, (p: string[], url: URL) => Promise<Response>> = {
  // ponytail: hide repeat "Try the demo class" copies — newest per title wins (list is newest-first). Data is kept.
  async courses() { const seen = new Set<string>(); return ok((await S.listCourses()).filter(c => { const k = c.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12); return !seen.has(k) && !!seen.add(k); }).map(c => ({ id: c.id, title: c.title, level: c.level, code: c.code, published: c.published, createdAt: c.createdAt, concepts: allConcepts(c).length }))); },
  async course([cid]) {
    const course = await S.getCourse(cid); if (!course) return bad("not found", 404);
    const students = await S.roster(cid);
    return ok({ course, pushes: await S.getPushes(cid), students: students.map(s => summary(course, s)).sort((a, b) => b.lastActive - a.lastActive) });
  },
  async student([sid]) {
    const { st, course } = await ctx(sid);
    const pushes = (await S.getPushes(course.id)).filter(p => p.target === "all" || p.target === sid);
    return ok({ student: st, course, pushes, summary: summary(course, st) });
  },
  async code([code]) { const cid = await S.courseIdByCode(code); if (!cid) return bad("No class with that code", 404); const c = await S.getCourse(cid); return ok({ id: cid, title: c?.title, level: c?.level, teacherName: c?.teacherName }); },
  async demo() { return ok({ outline: DEMO_OUTLINE, motivation: DEMO_MOTIVATION }); },
  async voice() { return ok({ enabled: voiceEnabled() }); },
};

const POST_ROUTES: Record<string, (b: any) => Promise<Response>> = {
  // ---------- teacher ----------
  async outline({ outline, title, level, aim }) {
    if (!outline || outline.length < 20) return bad("Paste a course outline first");
    const d = await json<{ title: string; level: string; aim: string; modules: Parameters<typeof withIds>[0] }>({ model: SMART, maxTokens: 8000, system: OUTLINE_SYSTEM,
      messages: [{ role: "user", content: `${title ? `Title: ${title}\n` : ""}${level ? `Level: ${level}\n` : ""}${aim ? `Aim: ${aim}\n` : ""}OUTLINE:\n${outline.slice(0, 20000)}` }] });
    return ok({ title: title || d.title, level: level || d.level, aim: aim || d.aim, modules: withIds(d.modules) });
  },
  async "course-save"({ course }: { course: Course }) {
    const prev = course.id ? await S.getCourse(course.id) : null;
    const c: Course = { ...course, id: prev?.id ?? id(), code: prev?.code ?? S.joinCode(), createdAt: prev?.createdAt ?? Date.now(),
      passMastery: Math.min(0.95, Math.max(0.5, course.passMastery || 0.7)), teacherName: course.teacherName || "Teacher" };
    await S.saveCourse(c);
    return ok(c);
  },
  async "seed-class"({ courseId }) {
    const c = await S.getCourse(courseId); if (!c) return bad("not found", 404);
    return ok({ added: (await seedStudents(c)).length });
  },
  async remark({ studentId }) {
    const { st, course } = await ctx(studentId);
    const r = await json<{ verdict: NonNullable<Student["remark"]>["verdict"]; text: string }>({ model: SMART, maxTokens: 800, system: remarkSystem(), messages: [{ role: "user", content: remarkUser(course, st) }] });
    const remark = { text: r.text, verdict: r.verdict, at: Date.now() };
    await S.updateStudent(studentId, s => { s.remark = remark; });
    return ok(remark);
  },
  async push({ courseId, target, conceptId, kind, note }) {
    const c = await S.getCourse(courseId); if (!c) return bad("not found", 404);
    const concept = allConcepts(c).find(x => x.id === conceptId); if (!concept) return bad("pick a concept");
    const title = `${kind === "video" ? "Watch" : kind === "quiz" ? "Practice" : "Note"}: ${concept.name}`;
    return ok(await S.addPush({ courseId, target: target || "all", conceptId, kind, title, teacherNote: String(note || "").slice(0, 600) }));
  },

  // ---------- student ----------
  async join({ code, name }) {
    if (!name?.trim()) return bad("Tell us your name");
    const cid = await S.courseIdByCode(code || ""); if (!cid) return bad("No class with that code", 404);
    return ok(await S.newStudent(cid, name));
  },
  async profile({ studentId, profile }: { studentId: string; profile: LearnerProfile }) {
    return ok(await S.updateStudent(studentId, s => { s.profile = profile; }));
  },
  async explain({ studentId, conceptId, pushId }) {
    const { course, st, concept, push } = await ctx(studentId, conceptId, pushId);
    await S.updateStudent(studentId, s => {
      s.concepts[conceptId] = { ...(s.concepts[conceptId] ?? blank()), seenVideo: true };
      S.logEvent(s, { kind: "video", conceptId, detail: `Watched a personalised ${s.profile?.style ?? ""} explainer on ${concept!.name}${push ? " (sent by teacher)" : ""}` });
    });
    if (push) await S.markPushOpened(course.id, push.id, studentId);
    return streamResponse(streamText({ model: FAST, maxTokens: 5000, system: scenesSystem(course, st, concept!, push), messages: [{ role: "user", content: `Make the explainer on "${concept!.name}" for ${st.name}.` }] }));
  },
  async quiz({ studentId, conceptId, pushId, n = 5 }) {
    const { course, st, concept, push } = await ctx(studentId, conceptId, pushId);
    const difficulty = difficultyFor(st.concepts[conceptId]?.mastery ?? 0);
    const r = await json<{ questions: Omit<QuizQuestion, "id">[] }>({ model: FAST, maxTokens: 4000, system: quizSystem(course, st, concept!, difficulty, n, push), messages: [{ role: "user", content: "Write the questions." }] });
    if (push) await S.markPushOpened(course.id, push.id, studentId);
    return ok({ difficulty, questions: r.questions.map(clean) });
  },
  async answer({ studentId, conceptId, correct, difficulty, trap, q }) {
    const { course, concept } = await ctx(studentId, conceptId);
    let before = "", after = "";
    const st = await S.updateStudent(studentId, s => {
      before = status(course, s, concept!);
      s.concepts[conceptId] = answer(s.concepts[conceptId] ?? blank(), !!correct, difficulty, trap);
      after = status(course, s, concept!);
      S.logEvent(s, { kind: "quiz", conceptId, correct: !!correct, detail: `${correct ? "✓" : "✗"} ${concept!.name}: ${String(q).slice(0, 90)}${!correct && trap ? ` — fell for "${trap}"` : ""}` });
    });
    return ok({ state: st.concepts[conceptId], mastered: before !== "mastered" && after === "mastered", progress: progress(course, st) });
  },
  // Held-out check: never feeds mastery, only measures it (pre before teaching, post after mastery).
  async check({ studentId, conceptId, phase }) {
    const { course, st, concept } = await ctx(studentId, conceptId);
    const r = await json<{ questions: Omit<QuizQuestion, "id">[] }>({ model: FAST, maxTokens: 3000,
      system: quizSystem(course, { ...st, memory: [], concepts: {} }, concept!, 2, 4) + `\nThis is a held-out ${phase === "pre" ? "PRE" : "POST"}-test: neutral, no personalisation, cover each objective once, mix difficulty 1-3.`,
      messages: [{ role: "user", content: "Write the questions." }] });
    return ok({ questions: r.questions.map(clean) });
  },
  async "check-result"({ studentId, conceptId, phase, score }) {
    const { concept } = await ctx(studentId, conceptId);
    const st = await S.updateStudent(studentId, s => {
      const c = s.concepts[conceptId] ?? blank();
      s.concepts[conceptId] = { ...c, [phase === "pre" ? "pre" : "post"]: Math.max(0, Math.min(1, +score)) };
      S.logEvent(s, { kind: "quiz", conceptId, detail: `${phase === "pre" ? "Pre-check" : "Post-check"} on ${concept!.name}: ${Math.round(score * 100)}%` });
    });
    return ok(st.concepts[conceptId]);
  },
  async tutor({ studentId, conceptId, messages, voice }) {
    const { course, st, concept } = await ctx(studentId, conceptId || undefined);
    const last = [...messages].reverse().find((m: { role: string }) => m.role === "user")?.content ?? "";
    await S.updateStudent(studentId, s => S.logEvent(s, { kind: "tutor", conceptId: conceptId || undefined, detail: `${voice ? "On a voice call, said" : "Asked Sam"}: "${String(last).slice(0, 120)}"` }));
    const system = tutorSystem(course, st, concept) + (voice ? VOICE_RULES : "");
    return streamResponse(streamText({ model: FAST, maxTokens: voice ? 400 : 1200, system, messages: messages.slice(-16) }));
  },
  async memory({ studentId, log }) {
    const { st } = await ctx(studentId);
    const r = await json<{ notes: string[] }>({ model: FAST, maxTokens: 800, system: MEMORY_SYSTEM,
      messages: [{ role: "user", content: `EXISTING NOTES:\n${st.memory.map(m => "- " + m).join("\n") || "(none)"}\n\nSESSION LOG:\n${String(log).slice(0, 6000)}` }] });
    const s2 = await S.updateStudent(studentId, s => { s.memory = r.notes.slice(0, 8); });
    return ok(s2.memory);
  },
  async cards({ studentId, conceptId }) {
    const { course, st, concept } = await ctx(studentId, conceptId);
    const r = await json<{ cards: { front: string; back: string }[] }>({ model: FAST, maxTokens: 2000, system: cardsSystem(course, st, concept!), messages: [{ role: "user", content: "Write the cards." }] });
    const s2 = await S.updateStudent(studentId, s => {
      s.cards = [...s.cards.filter(c => c.conceptId !== conceptId), ...r.cards.map(c => ({ ...c, id: id(6), conceptId, due: 0, box: 0 }))];
      S.logEvent(s, { kind: "flashcards", conceptId, detail: `Made flashcards for ${concept!.name}` });
    });
    return ok(s2.cards.filter(c => c.conceptId === conceptId));
  },
  async "card-review"({ studentId, cardId, correct }) {
    const s2 = await S.updateStudent(studentId, s => { s.cards = s.cards.map(c => (c.id === cardId ? review(c, !!correct) : c)); });
    return ok(s2.cards.find(c => c.id === cardId));
  },
  async tts({ text, language }) {
    const audio = await tts(String(text || ""), (language as Lang) || "English");
    return new Response(new Uint8Array(audio), { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
  },
  async "push-open"({ studentId, pushId }) {
    const st = await S.getStudent(studentId); if (!st) return bad("not found", 404);
    return ok(await S.markPushOpened(st.courseId, pushId, studentId));
  },
};

async function handle(fn: () => Promise<Response>) {
  try { return await fn(); }
  catch (e) {
    if (e instanceof HttpError) return bad(e.message, e.status);
    console.error(e);
    return bad(e instanceof Error ? e.message : String(e), 500);
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const [name, ...rest] = (await params).slug;
  const fn = GET_ROUTES[name]; if (!fn) return bad("unknown route", 404);
  return handle(() => fn(rest, new URL(req.url)));
}

export async function POST(req: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const [name] = (await params).slug;
  if (name === "stt") return handle(async () => {   // multipart: file + language
    const fd = await req.formData(), file = fd.get("file");
    if (!(file instanceof Blob) || file.size < 800) return bad("No speech heard");
    return ok(await stt(file, (String(fd.get("language") || "English") as Lang)));
  });
  const fn = POST_ROUTES[name]; if (!fn) return bad("unknown route", 404);
  const body = await req.json().catch(() => ({}));
  return handle(() => fn(body));
}

export type { Push };
