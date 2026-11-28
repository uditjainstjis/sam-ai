"use client";
// Chat with Sam about this concept. Streaming markdown; Sam writes a memory note when you leave after chatting.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Mark, api, apiStream } from "@/components/ui";
import type { Concept, LearnerProfile } from "@/lib/types";
import { CallSam } from "./CallSam";
import { Markdown } from "./kit";

type Msg = { role: "user" | "assistant"; content: string };

const starters = (c: Concept) => [
  `Explain ${c.name} like I'm totally new to it`,
  `Where is ${c.name} used in real life?`,
  `What mistakes do people make with ${c.name}?`,
  ...(c.objectives[0] ? [`Help me: ${c.objectives[0].replace(/^(the )?student (can|will)\s*/i, "").replace(/\.$/, "")}`] : []),
];

export function AskSam({ sid, concept, language, active }: { sid: string; concept: Concept; language?: LearnerProfile["language"]; active: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const remembered = useRef(0), latest = useRef(msgs), end = useRef<HTMLDivElement>(null);
  latest.current = msgs;

  // Leaving the tab (or the page) after a chat: let Sam remember what helped. Fire and forget.
  useEffect(() => {
    const flush = () => {
      const m = latest.current;
      if (m.length <= remembered.current) return;
      remembered.current = m.length;
      const log = `Chat with Sam about "${concept.name}":\n` + m.map(x => `${x.role === "user" ? "Student" : "Sam"}: ${x.content.slice(0, 400)}`).join("\n");
      api("memory", { studentId: sid, log }).catch(() => {});
    };
    if (!active) flush();
    return flush;
  }, [active, sid, concept.name]);

  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  async function send(q: string) {
    q = q.trim(); if (!q || busy) return;
    const history: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs([...history, { role: "assistant", content: "" }]); setText(""); setBusy(true); setErr("");
    let out = "";
    try {
      for await (const c of apiStream("tutor", { studentId: sid, conceptId: concept.id, messages: history })) {
        out += c;
        const cut = out.indexOf("[sam error]");
        if (cut >= 0) throw new Error(out.slice(cut + 11).trim() || "Sam hit a snag");
        setMsgs([...history, { role: "assistant", content: out }]);
      }
      if (!out.trim()) throw new Error("Sam went quiet. Try again?");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setMsgs(out.trim() && !out.includes("[sam error]") ? [...history, { role: "assistant", content: out }] : history);
    }
    setBusy(false);
  }

  return (
    <div className="flex min-h-[60dvh] flex-col">
      <div className="flex-1 space-y-4 pb-4">
        <CallSam studentId={sid} conceptId={concept.id} conceptName={concept.name} language={language} title="Talk it through out loud" sub={`Call Sam about ${concept.name}`} />
        {!msgs.length && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-5 sm:p-6">
            <div className="flex items-center gap-3"><Mark size={32} /><div><p className="font-medium">Ask Sam anything</p><p className="text-sm text-mute">About {concept.name}, in your own words. No question is too basic.</p></div></div>
            <div className="mt-5 grid gap-2">
              {starters(concept).map(s => (
                <button key={s} onClick={() => send(s)} className="focus-ring rounded-xl border border-line bg-ink-1 px-4 py-3 text-left text-sm text-chalk/90 transition-colors hover:border-violet/50 hover:bg-violet/[.06]">{s}</button>
              ))}
            </div>
          </motion.div>
        )}
        <AnimatePresence initial={false}>
          {msgs.map((m, k) => (
            <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}
              className={m.role === "user" ? "flex justify-end" : "flex items-start gap-2.5"}>
              {m.role === "user" ? (
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-ink-3 px-4 py-2.5 text-[15px]">{m.content}</p>
              ) : (
                <>
                  <Mark size={28} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-md border border-violet/20 bg-violet/[.06] px-4 py-2.5 text-[15px] leading-relaxed">
                    {m.content ? <Markdown text={m.content} /> : (
                      <span className="flex gap-1 py-2" aria-label="Sam is typing">
                        {[0, 1, 2].map(d => <motion.span key={d} className="size-1.5 rounded-full bg-violet" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }} />)}
                      </span>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {err && <p className="text-center text-sm text-coral">{err}</p>}
        <div ref={end} />
      </div>
      <form onSubmit={e => { e.preventDefault(); send(text); }}
        className="sticky bottom-3 flex items-end gap-2 rounded-2xl border border-line bg-ink-1/95 p-2 shadow-[0_10px_30px_-10px_rgba(0,0,0,.8)] backdrop-blur">
        <textarea value={text} onChange={e => setText(e.target.value)} rows={1} placeholder={`Ask about ${concept.name}…`} aria-label="Your question"
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
          className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-base text-chalk outline-none placeholder:text-faint sm:text-[15px]" />
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send"
          className="focus-ring grid size-11 shrink-0 place-items-center rounded-xl bg-violet text-ink-0 transition-opacity disabled:opacity-40">
          <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </form>
    </div>
  );
}
