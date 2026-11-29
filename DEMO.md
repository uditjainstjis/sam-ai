# Sam: 3-minute demo script

**The problem (15 s):** "Students already learn with ChatGPT and NotebookLM. Teachers have no idea what they actually learnt. Sam is the tutor the teacher can see."

**1. Teacher: course in (40 s)**, on the laptop, at /teacher → New course
- Paste the CS102 DSA outline ("Use sample CS outline"). Sam turns it into 5 modules and 12 concepts with objectives and prerequisites.
- Edit one concept live. Under "Teach Sam how to teach", show the motivation: *"Half this class failed recursion last year. Make them trace by hand…"*
- Publish. The 6-letter join code appears.

**2. Student: adapted path (60 s)**, on a phone, at /join → code → name
- Onboarding: Hinglish, examples, quick, interests "cricket". Same course, different student.
- Home: the course map (locked, ready and mastered nodes) and "Up next".
- Open *Base case*. Run the 4-question pre-check. Then **Explain**: a personalised narrated video starts in seconds, uses cricket, and is in Hinglish. (Before claiming we beat NotebookLM on speed, time it against Sam on the deployed key; that comparison isn't measured yet.)
- **Practice**: get one wrong on purpose → "Sam noticed: missing base case". Mastery bar moves.
- **Ask Sam → Call Sam** (Sarvam round-trip verified on prod 2026-11-29; each reply sentence takes ~2-4 s to voice): talk through the doubt out loud, in Hinglish.

**3. Teacher: what was learnt (50 s)**, back on the laptop, on the class dashboard
- The new student appears live in the heatmap, next to the demo class (Meera passed, Aarav needs help, Kabir at risk).
- "Where the class is stuck" lists the misconceptions. Click **Push a video on this**, and it appears on the student's phone ("From your teacher").
- Open Aarav: the AI remark explains what he learnt, where he's stuck, how he learns best, and one action to take.
- Close on the method: held-out pre → post checks per concept. The +54 tile is SEEDED demo data, so say so; don't present it as a classroom result.

**Why we win (15 s):** teacher control + per-student adaptation + measurable learning. Our explainer has no render step; it plays while being written.

Fallback if Wi-Fi dies: the dashboard's demo class is seeded (no AI needed); the explainer still plays from cache when you hit Replay.
