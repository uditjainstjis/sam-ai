"use client";
// Spaced-repetition flashcards: tap to flip, "Again" brings it back this session, "Got it" spaces it out.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button, api } from "@/components/ui";
import type { Card, Concept } from "@/lib/types";
import { QText, Thinking } from "./kit";

const dueNow = (c: Card) => c.due <= Date.now();
const until = (t: number) => { const m = Math.max(1, Math.round((t - Date.now()) / 60e3)); return m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`; };

export function Flashcards({ sid, concept, initial, active }: { sid: string; concept: Concept; initial: Card[]; active: boolean }) {
  const [deck, setDeck] = useState(initial);
  const [queue, setQueue] = useState<string[]>(() => initial.filter(dueNow).sort((a, b) => a.due - b.due).map(c => c.id));
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(0);

  async function make() {
    setLoading(true); setErr("");
    try { const cards = await api<Card[]>("cards", { studentId: sid, conceptId: concept.id }); setDeck(cards); setQueue(cards.map(c => c.id)); setFlipped(false); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setLoading(false);
  }
  // Only generate when this concept has no deck yet: regenerating would wipe review history.
  const auto = useRef(false);
  useEffect(() => { if (active && !deck.length && !auto.current) { auto.current = true; make(); } }, [active]);

  const card = deck.find(c => c.id === queue[0]);
  const due = deck.filter(dueNow).length;

  function grade(correct: boolean) {
    const c = card!;
    setFlipped(false);
    setDone(d => d + 1);
    setQueue(q => (correct ? q.slice(1) : [...q.slice(1), c.id]));
    api<Card>("card-review", { studentId: sid, cardId: c.id, correct })
      .then(u => setDeck(d => d.map(x => (x.id === u.id ? u : x))))
      .catch(e => setErr(e instanceof Error ? e.message : String(e)));
  }

  if (loading) return <Thinking lines={[`Turning ${concept.name} into flashcards…`, "One idea per card…", "Almost ready…"]} />;
  if (err && !deck.length) return (
    <div className="card p-6 text-center"><p className="text-sm text-coral">{err}</p><Button className="mt-4" onClick={make}>Try again</Button></div>
  );
  if (!deck.length) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <span className="rounded-full border border-line bg-ink-2 px-2.5 py-0.5 text-xs"><span className="font-semibold tabular-nums text-chalk">{due}</span> <span className="text-mute">due</span></span>
        <span className="text-xs text-faint">{deck.length} cards{done ? ` · ${done} reviewed` : ""}</span>
      </div>

      {card ? (
        <>
          <div className="[perspective:1200px]">
            <AnimatePresence mode="wait">
              <motion.div key={card.id + queue.length} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
                <motion.button type="button" onClick={() => setFlipped(f => !f)} aria-label={flipped ? "Show question" : "Show answer"}
                  animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformStyle: "preserve-3d" }} className="focus-ring relative block min-h-64 w-full rounded-[22px] text-left">
                  <Face>
                    <p className="text-[11px] uppercase tracking-wider text-faint">Question</p>
                    <QText text={card.front} className="mt-3 text-xl leading-snug" />
                    <p className="mt-auto pt-6 text-xs text-faint">Tap to flip</p>
                  </Face>
                  <Face back>
                    <p className="text-[11px] uppercase tracking-wider text-lime/80">Answer</p>
                    <QText text={card.back} className="mt-3 text-lg leading-snug" />
                  </Face>
                </motion.button>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className={`grid grid-cols-2 gap-2 transition-opacity duration-200 ${flipped ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={!flipped}>
            <Button variant="ghost" size="lg" onClick={() => grade(false)} tabIndex={flipped ? 0 : -1}>Again</Button>
            <Button size="lg" onClick={() => grade(true)} tabIndex={flipped ? 0 : -1}>Got it</Button>
          </div>
        </>
      ) : (
        <div className="card p-7 text-center">
          <p className="font-serif text-3xl italic">All caught up.</p>
          <p className="mt-2 text-sm text-mute">
            {deck.length ? `Next card is back in ${until(Math.min(...deck.map(c => c.due)))}. Spacing it out is what makes it stick.` : ""}
          </p>
          <Button variant="ghost" className="mt-5" onClick={() => { setQueue(deck.map(c => c.id)); setDone(0); }}>Run through all {deck.length} anyway</Button>
        </div>
      )}
      {err && <p className="text-xs text-coral">{err}</p>}
    </div>
  );
}

function Face({ back, children }: { back?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: back ? "rotateY(180deg)" : undefined }}
      className={`${back ? "absolute inset-0 border-lime/30 bg-[linear-gradient(160deg,rgba(200,242,90,.08),transparent_60%),var(--color-ink-1)]" : "relative border-line bg-[linear-gradient(160deg,rgba(161,150,255,.08),transparent_60%),var(--color-ink-1)]"} flex min-h-64 flex-col overflow-auto rounded-[22px] border p-6 shadow-[0_20px_50px_-25px_rgba(0,0,0,.9)]`}>
      {children}
    </div>
  );
}
