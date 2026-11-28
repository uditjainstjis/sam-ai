"use client";
// "Call Sam" trigger: opens the full-screen voice call, for one concept or (without one) for anything.
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import VoiceCall from "@/components/voice/VoiceCall";
import type { LearnerProfile } from "@/lib/types";

export function CallSam({ studentId, conceptId, conceptName, language, title, sub }: {
  studentId: string; conceptId?: string; conceptName?: string; language?: LearnerProfile["language"]; title: string; sub: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="focus-ring group flex w-full items-center gap-3.5 rounded-2xl border border-violet/30 bg-violet/[.07] p-3.5 text-left transition-colors hover:border-violet/60 hover:bg-violet/[.12]">
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-violet text-ink-0 shadow-[0_8px_24px_-8px_rgba(161,150,255,.8)]">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            {[[4, 7, 13], [8, 4, 16], [12, 6, 14], [16, 8, 12]].map(([x, y1, y2], i) => (
              <motion.line key={i} x1={x} x2={x} y1={y1} y2={y2} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                animate={{ scaleY: [1, 0.55, 1] }} style={{ originY: "50%" }} transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.14, ease: "easeInOut" }} />
            ))}
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{title}</span>
          <span className="block truncate text-sm text-mute">{sub}</span>
        </span>
        <span className="rounded-full bg-violet/15 px-3 py-1 text-xs font-medium text-violet transition-colors group-hover:bg-violet group-hover:text-ink-0">Call</span>
      </button>
      <AnimatePresence>
        {open && <VoiceCall studentId={studentId} conceptId={conceptId} conceptName={conceptName} language={language} onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  );
}
