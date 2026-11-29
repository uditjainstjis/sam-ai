# Sam: pitch script (two presenters, demo excluded)

## PART 1: THE PROBLEM (Presenter 1, about 1 min 45 s)

**[Slide 1: Cover]**
"Hi, we're team DisRUptes. Quick question first: how many of you used ChatGPT to study this year?
Almost everyone. And here's the thing: **your teacher saw none of it.**
That's what we built Sam for. Sam is the tutor your teacher can *see*."

**[Slide 2: The problem]**
"Meet two people.
**Prof. Rao** teaches Data Structures to first-year B.Tech students. Half her class failed recursion last year. When did she find out who was stuck? At the end-sem exam, when it was too late to help.
**Aarav** is in her class. He understands things best in Hinglish, with cricket examples. He keeps writing recursive functions with no base case. So he asks ChatGPT. But ChatGPT doesn't know his syllabus, doesn't know what his teacher is aiming for, and it never tells anyone that Aarav is stuck.
So the gap isn't content. There's more content than ever. **Learning became personal, and the teacher got left out of the loop.**"

**[Slide 3: Evidence]**
"This isn't our hunch; it's measured.
**95%** of students now use AI, and 94% use it on graded work. Two years ago that was 66%.
**87%** of educators fear it's weakening critical thinking.
In India, only **45.8%** of rural Class 8 students can do a simple division. Gaps pile up quietly, year after year.
And **27%** of Indian students now pay for private coaching on top of school, because the classroom alone isn't reaching them."

**[Slide 4: The cost]**
"Here's what that costs today.
Teachers work around **50 hours a week**, and about 13 of those are work technology could take over. Yet no teacher can personalise for 60 students by hand.
Families pay around **₹2,400 a year** per child for coaching, and more than double that in Delhi.
And if you want a personalised AI video today? NotebookLM can take **over 30 minutes** to make one, and it's the same video for every student.
**Every week a learning gap stays invisible is a week of teaching wasted.**
Let me hand over to [Presenter 2] to show you what we built."

---
*(DEMO HERE)*
---

## PART 2: THE SOLUTION (Presenter 2, about 2 min)

**[Slide 5: Sam, built around the teacher]**
"Most AI tutors talk to the student. **Sam also reports to the teacher.**
On the left is what Prof. Rao sees: who passed, who's on track, who's at risk, and exactly which concept each student is stuck on.
On the right is what Aarav sees: an explainer video made just for him, in Hinglish, with cricket. It started playing in under two seconds."

**[Slide 6: One loop]**
"It works as one loop with three steps.
**One, Teacher to Sam.** The teacher pastes the course outline. Sam turns it into a map of concepts and objectives the teacher can edit. Then the teacher tells Sam *how* to teach: 'make them trace recursion by hand; never hand out full solutions.' Sam follows that.
**Two, Sam to Student.** Every student gets their own path: personalised narrated videos, practice that hunts their exact misconception, a tutor they can chat with or *call* in Hinglish, and flashcards. Sam remembers how each student learns.
**Three, Student back to Teacher.** And this is the part nobody else does: the teacher sees what was actually learnt, gets an AI remark on every student, and can send a video or practice set to one student, or the whole class, in one click."

**[Slide 7: Before and after]**
"So what changes in the classroom?
A personalised video: from 30-plus minutes and the same for everyone, to **under 2 seconds**, made for that student. That's the median of 10 live runs on our deployment.
Knowing who's stuck: from the end-sem exam to **live**, per concept and per mistake.
Helping one struggling student: from writing a worksheet by hand to **one click**.
And proving learning: not attendance, not videos watched. **Held-out checks before and after every concept**, with questions the student never practised on. Watching a video isn't learning. Answering is."

**[Slide 8: Business model]**
"How do we make money? A course license for college departments, paid per student, per semester. An engineering department buys Sam for its first-year programming course. Faculty set the goals, and students practise on their phones. We start with one section, measure faculty time saved and how many students solve a fresh problem on their own, and expand from there."

**[Slide 9: How it's built]**
"Under the hood: Claude Sonnet structures the course and writes the teacher's remarks. Claude Haiku generates everything the student sees, fast. Sarvam AI gives us Indian-language voice.
And our explainer engine doesn't render video at all. The AI writes the lesson scene by scene, and the student's own phone draws and narrates each scene as it arrives. That's why it's instant, and that's why it's cheap."

**[Slide 10: Close]**
"An AI teacher that gives everyone the same lesson is a recorded lecture with a face.
**Sam teaches every student their own way, and finally lets the teacher see what's happening.**
Upload a course. Watch every student find their way.
It's live right now. Scan the QR and try it. Thank you."

---

## If asked (either presenter)
- **"What if students just use ChatGPT to finish the work?"** "Sam never shows 'completed'; it shows mastery. Mastery only moves on fresh questions Sam generates, and learning is proven by held-out checks. And since Sam *is* the AI they use, the teacher sees the process, not just the result. For high-stakes grading, teachers still run a supervised check."
- **"Real results?"** "The product measures learning gain per student with held-out checks. The demo class uses sample data; a pilot with one real class is our next step."
- **"Cost?"** "Student-side runs on the cheapest Claude tier, with no video rendering. The browser draws the lesson."
