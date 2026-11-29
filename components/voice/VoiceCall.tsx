"use client";
// "Call Sam": hands-free voice tutoring. Mic -> silence detection -> Sarvam STT -> Claude (voice mode, streamed)
// -> sentence-by-sentence Sarvam TTS -> playback. Speaking over Sam interrupts him.
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { api, apiStream } from "@/components/ui";

type Phase = "connecting" | "listening" | "hearing" | "thinking" | "speaking" | "error";
type Turn = { role: "user" | "assistant"; content: string };
type Clip = { url: string; text: string };
type Props = { studentId: string; conceptId?: string; conceptName?: string; language?: "English" | "Hinglish" | "Hindi"; onClose: () => void };

const SILENCE_MS = 950, MAX_UTTER_MS = 25_000, SPEAK_RMS = 0.035, BARGE_RMS = 0.09, BARGE_MS = 280;

export default function VoiceCall({ studentId, conceptId, conceptName, language = "English", onClose }: Props) {
  const [phase, setPhase] = useState<Phase>("connecting");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [live, setLive] = useState("");          // Sam's sentence being spoken
  const [err, setErr] = useState("");
  const [level, setLevel] = useState(0);
  const R = useRef({
    phase: "connecting" as Phase, stream: null as MediaStream | null, ctx: null as AudioContext | null, an: null as AnalyserNode | null,
    rec: null as MediaRecorder | null, chunks: [] as Blob[], heard: false, lastVoice: 0, startedAt: 0, loud: 0,
    turns: [] as Turn[], audio: null as HTMLAudioElement | null, queue: [] as Promise<Clip | null>[], speaking: false, streaming: false, gen: 0, closed: false,
  });
  const set = (p: Phase) => { R.current.phase = p; setPhase(p); };

  useEffect(() => {
    const S = R.current;
    (async () => {
      try {
        if (!(await api<{ enabled: boolean }>("voice")).enabled) throw new Error("Voice calls need the Sarvam key on the server. Ask your teacher, or use the chat for now.");
        S.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        S.ctx = new AudioContext(); S.an = S.ctx.createAnalyser(); S.an.fftSize = 1024;
        S.ctx.createMediaStreamSource(S.stream).connect(S.an);
        greet();
        loop();
      } catch (e) { setErr(e instanceof Error ? e.message : "Microphone unavailable"); set("error"); }
    })();
    return () => { S.closed = true; S.gen++; S.rec?.state === "recording" && S.rec.stop(); S.audio?.pause(); S.stream?.getTracks().forEach(t => t.stop()); S.ctx?.close(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function rms() {
    const an = R.current.an!; const buf = new Float32Array(an.fftSize); an.getFloatTimeDomainData(buf);
    let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length);
  }

  function loop() {
    const S = R.current; if (S.closed) return;
    requestAnimationFrame(loop);
    const v = rms(), now = performance.now(); setLevel(v);
    if (S.phase === "listening" || S.phase === "hearing") {
      if (v > SPEAK_RMS) { S.lastVoice = now; if (!S.heard) { S.heard = true; set("hearing"); } }
      if (S.heard && (now - S.lastVoice > SILENCE_MS || now - S.startedAt > MAX_UTTER_MS)) stopListening();
    } else if (S.phase === "speaking") {
      S.loud = v > BARGE_RMS ? S.loud || now : 0;              // barge-in: sustained loud input while Sam talks
      if (S.loud && now - S.loud > BARGE_MS) { interrupt(); startListening(); }
    }
  }

  function startListening() {
    const S = R.current; if (S.closed || !S.stream) return;
    S.chunks = []; S.heard = false; S.startedAt = S.lastVoice = performance.now();
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
    S.rec = new MediaRecorder(S.stream, mime ? { mimeType: mime } : undefined);
    S.rec.ondataavailable = e => e.data.size && S.chunks.push(e.data);
    S.rec.onstop = () => { if (S.heard && !S.closed) void respond(new Blob(S.chunks, { type: S.rec?.mimeType || "audio/webm" })); };
    S.rec.start(250); set("listening");
  }
  function stopListening() { const S = R.current; set("thinking"); if (S.rec?.state === "recording") S.rec.stop(); }

  function interrupt() { const S = R.current; S.gen++; S.queue = []; S.audio?.pause(); S.audio = null; S.speaking = false; setLive(""); }

  async function greet() {
    const hello = language === "English" ? `Hi! I'm Sam. ${conceptName ? `Let's talk about ${conceptName}. ` : ""}What's confusing you?`
      : language === "Hindi" ? `नमस्ते! मैं सैम हूँ। ${conceptName ? `चलो ${conceptName} पर बात करते हैं। ` : ""}क्या समझ नहीं आ रहा?`
      : `Hi! Main Sam hoon. ${conceptName ? `Chalo ${conceptName} pe baat karte hain. ` : ""}Kya confusing lag raha hai?`;
    push({ role: "assistant", content: hello });
    const g = ++R.current.gen; set("speaking"); enqueue(hello, g); drain(g);
  }

  function push(t: Turn) { R.current.turns = [...R.current.turns, t]; setTurns(R.current.turns); }

  async function respond(blob: Blob) {
    const S = R.current, g = ++S.gen;
    try {
      const fd = new FormData(); fd.append("file", blob, "speech.webm"); fd.append("language", language);
      const r = await fetch("/api/stt", { method: "POST", body: fd }); const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (!j.transcript) return startListening();
      push({ role: "user", content: j.transcript });
      let full = "", buf = "";
      set("thinking"); S.streaming = true;
      for await (const c of apiStream("tutor", { studentId, conceptId, messages: S.turns, voice: true })) {
        if (g !== S.gen) return;
        if (c.includes("[sam error]")) throw new Error(c.split("[sam error]")[1]);
        full += c; buf += c;
        let m; while ((m = buf.match(/^([\s\S]*?[.!?।])(\s+)/)) && m[1].trim().length > 1) {
          enqueue(m[1].trim(), g); buf = buf.slice(m[0].length);
          if (!S.speaking) { set("speaking"); drain(g); }
        }
      }
      if (buf.trim()) enqueue(buf.trim(), g);
      S.streaming = false;
      push({ role: "assistant", content: full.trim() });
      if (!S.speaking) { set("speaking"); drain(g); }
    } catch (e) {
      S.streaming = false;
      if (g !== S.gen) return;
      setErr(e instanceof Error ? e.message : String(e)); setTimeout(() => setErr(""), 4000); startListening();
    }
  }

  // TTS requests start immediately (in parallel); playback stays in order.
  function enqueue(text: string, g: number) {
    const S = R.current; if (g !== S.gen) return;
    S.queue.push(fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, language }) })
      .then(async r => (r.ok ? { url: URL.createObjectURL(await r.blob()), text } : null)).catch(() => null));
  }
  async function drain(g: number) {
    const S = R.current; if (S.speaking) return; S.speaking = true;
    while (g === S.gen && S.queue.length) {
      const clip = await S.queue.shift()!; if (g !== S.gen) break; if (!clip) continue;
      const { url, text } = clip; setLive(text);
      await new Promise<void>(res => { const a = new Audio(url); S.audio = a; a.onended = a.onerror = () => res(); a.play().catch(() => res()); });
      URL.revokeObjectURL(url);
    }
    if (g !== S.gen) return;
    S.speaking = false; setLive("");
    // the reply may still be streaming in; only listen once nothing more is coming
    if (!S.streaming) setTimeout(() => { if (g === S.gen && !S.speaking && !S.queue.length) startListening(); }, 150);
  }

  async function end() {
    const S = R.current; interrupt(); S.closed = true;
    const log = S.turns.map(t => `${t.role === "user" ? "Student" : "Sam"}: ${t.content}`).join("\n");
    if (S.turns.some(t => t.role === "user")) api("memory", { studentId, log: `VOICE CALL${conceptName ? ` about ${conceptName}` : ""}:\n${log}` }).catch(() => {});
    onClose();
  }

  const label = { connecting: "Connecting…", listening: "Listening…", hearing: "Go on, I'm listening", thinking: "Thinking…", speaking: "Sam is speaking · talk to interrupt", error: "Can't start the call" }[phase];
  const tone = phase === "speaking" ? "var(--color-violet)" : phase === "thinking" ? "var(--color-sky)" : "var(--color-lime)";
  const scale = 1 + Math.min(0.35, level * (phase === "speaking" ? 2 : 5));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-ink-0/95 backdrop-blur-xl" role="dialog" aria-label="Voice call with Sam">
      <div className="flex items-center justify-between px-5 py-4 text-sm text-mute">
        <span>Call with Sam{conceptName ? ` · ${conceptName}` : ""}</span>
        <span className="font-mono text-xs">{language}</span>
      </div>
      <div className="grid flex-1 place-items-center px-6">
        <div className="flex flex-col items-center gap-8">
          <div className="relative grid size-56 place-items-center">
            <motion.div className="absolute inset-0 rounded-full" animate={{ scale, opacity: phase === "thinking" ? [0.35, 0.7, 0.35] : 0.55 }}
              transition={phase === "thinking" ? { repeat: Infinity, duration: 1.4 } : { type: "spring", stiffness: 300, damping: 20 }}
              style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${tone} 40%, transparent), transparent)` }} />
            <div className="relative grid size-28 place-items-center rounded-full border border-white/10 bg-ink-1 shadow-[0_0_80px_-10px_rgba(161,150,255,.5)]">
              <img src="/sam-mark.png" alt="" className="size-14 rounded-[22%]" />
            </div>
          </div>
          <p className="text-center text-lg font-medium" style={{ color: tone }}>{label}</p>
          <div className="min-h-[4.5rem] max-w-md text-center text-[15px] leading-relaxed text-chalk/90">
            <AnimatePresence mode="wait">
              {err ? <motion.p key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-coral">{err}</motion.p>
                : live ? <motion.p key={live} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{live}</motion.p>
                : turns.at(-1)?.role === "user" ? <motion.p key="u" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-mute">&ldquo;{turns.at(-1)!.content}&rdquo;</motion.p> : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3 pb-10">
        {phase === "speaking" && <button onClick={() => { interrupt(); startListening(); }} className="focus-ring h-14 rounded-full border border-line bg-ink-2 px-6 text-sm font-medium hover:bg-ink-3">Let me talk</button>}
        <button onClick={end} className="focus-ring h-14 rounded-full bg-coral px-8 text-sm font-semibold text-ink-0 hover:brightness-110">End call</button>
      </div>
    </motion.div>
  );
}
