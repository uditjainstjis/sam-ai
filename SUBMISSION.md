# Sam: the tutor your teacher can see

**Live:** https://sam-ai.vercel.app · **Track:** Learning, teaching & assessment

## One line
Students already learn with AI, but their teachers can't see any of it. Sam is an AI tutor that teaches every student their own way toward the teacher's goals, and shows the teacher exactly what each student has learnt.

## Problem statement
In a typical Indian college or school classroom, one teacher handles 60–120 students. The same lecture and the same notes reach a student who is racing ahead, one who is quietly lost, and one who learns best in Hinglish with a cricket example. Students fill the gap themselves with ChatGPT or NotebookLM. Those tools help them in the moment, but they know nothing about the course or what the teacher is aiming for. And the teacher gets **zero visibility**: who actually understood recursion, who just watched a video, who has been stuck on the same misconception for a week. The teacher finds out at the end-semester exam, when it's too late.

So the gap isn't a lack of content. **Learning has become personal, but assessment and teacher insight haven't.** AI tutoring today is a private conversation between a student and a chatbot. The teacher, the person accountable for the outcome, is left out of the loop.

**Who we built for:**
- **The teacher:** Prof. Rao teaches CS102 Data Structures to first-year B.Tech students. Half the class failed recursion last year. She needs to know who is stuck and why, *before* the exam, and to act on it without writing 60 different worksheets.
- **The learner:** Aarav, a first-year student, understands best through cricket examples in Hinglish. He rushes quizzes and keeps writing recursive functions with no base case. A generic video doesn't reach him, and his teacher can't tell he is stuck.

## Our solution
Sam bridges **Teacher ↔ AI ↔ Student** instead of leaving AI as a private chat.

1. **Teacher → Sam:** the teacher pastes a course outline. Sam turns it into a map of concepts, objectives and prerequisites that the teacher can edit. The teacher then tells Sam *how* to teach ("make them trace recursion by hand; exams are pen-and-paper") and sets the pass bar.
2. **Sam → Student:** every student gets their own path toward the teacher's aim, never the same material copy-pasted:
   - **Personalised explainer videos,** written and narrated for that student (language, learning style, interests) and generated live. The first scene plays in about 1.5–2 seconds, while the rest is still being written. There is no rendering step.
   - **Adaptive practice:** every wrong answer reveals a specific misconception, and difficulty adjusts to the student's mastery.
   - **Ask Sam,** a tutor chat, plus a voice call (Indian languages via Sarvam AI), and spaced-repetition flashcards.
   - **Memory:** Sam remembers *how* each student learns and adapts the next lesson.
3. **Student → Teacher:** the teacher sees learning, not activity:
   - **Proof of learning:** a held-out pre-check before each concept and a post-check after mastery. These questions are never used for practice, so the gain (e.g. *28% → 84%*) is real learning, not familiarity with the questions.
   - A live mastery heatmap, a pass / on-track / needs-help / at-risk status per student, and "where the class is stuck", grouped by misconception.
   - An AI remark per student: what they have learnt, where exactly they are stuck, how they learn best, and one action for the teacher.
   - **Teacher intervention:** one click pushes a targeted video or practice set to one student or the whole class ("explain O(n) vs O(1) with a cricket over"). It appears on the student's phone instantly, adapted to that student's style.

## Why it's different
- **The teacher stays in charge.** The AI works toward the teacher's syllabus, aims and teaching instructions, not its own idea of the subject.
- **Measured learning, not engagement.** Mastery only moves on evidence (answers), never on time spent or videos watched, and the held-out pre/post checks make the gain verifiable.
- **Built for Indian classrooms:** English, Hinglish and Hindi, local examples, phone-first, and from Class 6 to university.

## Built
Live and working end to end at sam-ai.vercel.app. **Stack:** Next.js, Claude (Haiku 5.5 for fast student-facing generation; Sonnet 5.5 for course structuring and teacher remarks), Sarvam AI (speech), Upstash Redis, Vercel.
