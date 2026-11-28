"use client";
import { motion } from "motion/react";
import type { QuizQuestion } from "@/lib/types";
import { CheckIcon, QText, inline } from "./kit";

/** Model output is JSON we don't control: make options strings and the answer an index before anything renders. */
export const normalize = (qs: QuizQuestion[]): QuizQuestion[] => qs.map(q => ({ ...q, q: String(q.q ?? ""), options: (q.options ?? []).map(String), answer: Number(q.answer) }));

const looksLikeCode = (s: string) => s.includes("\n") || /^[\w.[\]()]+\(.*\)$|^[[{(].*[\]})]$|^-?\d+(\.\d+)?$|^(True|False|None)$/.test(s.trim());

/** One multiple-choice question. `reveal` shows right/wrong colouring once picked (practice); off for held-out checks. */
export function Question({ q, picked, onPick, reveal }: { q: QuizQuestion; picked: number | null; onPick: (k: number) => void; reveal: boolean }) {
  const done = picked !== null;
  return (
    <div className="min-w-0">
      <QText text={q.q} className="text-[17px] leading-relaxed text-chalk sm:text-lg" />
      <div className="mt-5 grid gap-2.5">
        {q.options.map((o, k) => {
          const right = reveal && done && k === q.answer, wrong = reveal && done && k === picked && k !== q.answer, chosen = !reveal && picked === k;
          const tone = right ? "border-lime/60 bg-lime/10" : wrong ? "border-coral/60 bg-coral/10" : chosen ? "border-violet/60 bg-violet/10" : done ? "border-line opacity-55" : "border-line hover:border-faint hover:bg-ink-3 active:scale-[.99]";
          const text = o.replace(/^`([^`]+)`$/, "$1");
          return (
            <motion.button key={k} type="button" disabled={done} onClick={() => onPick(k)}
              initial={{ opacity: 0, y: 8 }} animate={wrong ? { opacity: 1, y: 0, x: [0, -6, 6, -3, 0] } : { opacity: 1, y: 0 }}
              transition={{ duration: wrong ? 0.35 : 0.25, delay: done ? 0 : k * 0.04 }}
              className={`focus-ring flex min-h-14 w-full min-w-0 items-start gap-3 rounded-xl border bg-ink-1 px-3.5 py-3 text-left transition-colors ${tone}`}>
              <span className={`mt-px grid size-6 shrink-0 place-items-center rounded-lg text-xs font-semibold ${right ? "bg-lime text-ink-0" : wrong ? "bg-coral text-ink-0" : chosen ? "bg-violet text-ink-0" : "bg-ink-3 text-mute"}`}>
                {right ? <CheckIcon size={13} /> : "ABCD"[k]}
              </span>
              <span className={`prose-sam min-w-0 flex-1 break-words text-[15px] leading-snug ${looksLikeCode(text) ? "whitespace-pre-wrap font-mono text-[13.5px]" : ""}`}>
                {looksLikeCode(text) ? text : inline(text)}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
