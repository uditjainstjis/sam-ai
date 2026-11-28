export type Concept = {
  id: string;
  name: string;
  summary: string;
  objectives: string[];     // "Student can ..." statements the teacher expects
  prereqs: string[];        // concept ids
};

export type Module = { id: string; title: string; concepts: Concept[] };

export type Course = {
  id: string;
  code: string;             // 6-char join code
  title: string;
  level: string;            // "Class 8", "B.Tech year 2", ...
  teacherName: string;
  aim: string;              // what the teacher wants students to be able to do at the end
  motivation: string;       // teacher's voice for the AI: tone, priorities, exam focus
  passMastery: number;      // 0..1, a concept counts as learnt at or above this
  modules: Module[];
  published: boolean;
  createdAt: number;
};

export type LearnerProfile = {
  language: "English" | "Hinglish" | "Hindi";
  style: "visual" | "examples" | "step-by-step" | "story";
  pace: "quick" | "steady" | "deep";
  interests: string;        // free text: "cricket, Minecraft"
  goal: string;             // student's own words
};

export type ConceptState = {
  mastery: number;          // 0..1
  attempts: number;
  correct: number;
  lastAt: number;
  misconceptions: string[]; // short phrases, newest last
  seenVideo?: boolean;
  // Held-out proof of learning: questions never used in practice. pre = before teaching, post = after mastery.
  pre?: number;             // 0..1
  post?: number;            // 0..1
};

export type LearnEvent = {
  at: number;
  kind: "video" | "quiz" | "tutor" | "flashcards" | "push-opened" | "joined";
  conceptId?: string;
  detail: string;           // human-readable, shown to teacher
  correct?: boolean;
};

export type Card = { id: string; conceptId: string; front: string; back: string; due: number; box: number };

export type Student = {
  id: string;
  name: string;
  courseId: string;
  profile?: LearnerProfile;
  concepts: Record<string, ConceptState>;
  memory: string[];         // AI-written notes on how this student learns ("gets recursion via call-stack drawings")
  events: LearnEvent[];
  cards: Card[];
  remark?: { text: string; at: number; verdict: "on-track" | "needs-help" | "at-risk" | "passed" };
  joinedAt: number;
};

export type Push = {
  id: string;
  courseId: string;
  target: "all" | string;   // student id
  conceptId: string;
  kind: "video" | "quiz" | "note";
  title: string;
  teacherNote: string;
  at: number;
  openedBy: string[];
};

export type QuizQuestion = {
  id: string;
  q: string;
  options: string[];
  answer: number;
  difficulty: 1 | 2 | 3;
  why: string;                 // explanation of the right answer
  traps: (string | null)[];    // per option: the misconception a wrong pick reveals
};

export type Scene = Record<string, unknown> & { type: string; say: string };
