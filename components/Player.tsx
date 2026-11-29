"use client";
// Sam's explainer: the model streams one scene per line; the browser draws + narrates scene 1 while the rest is still being written.
import { useEffect, useRef, useState } from "react";

type Scene = Record<string, any> & { type: string; say?: string };
type Props = {
  start: () => AsyncGenerator<string>;  // called on Play (a user gesture, so speech is allowed)
  language?: string;
  title?: string;
  onDone?: (scenes: Scene[]) => void;
};

const W = 1280, H = 720, CAP = 600;
const C = { bg: "#0b0c10", ink: "#f2f0ea", dim: "#8a8fa3", acc: "#c8f25a", acc2: "#6cc8ff", vio: "#a196ff", ok: "#c8f25a", box: "#161925", line: "#2a3044", code: "#0e1016" };
const cl = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const at = (i: number, n: number, t: number) => ease((t - 0.08 - i * (0.7 / Math.max(n, 1))) / 0.18);

export default function Player({ start, language = "English", title, onDone }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null), svgf = useRef<HTMLIFrameElement>(null);
  const st = useRef({ scenes: [] as Scene[], idx: -1, t0: 0, est: 3, spoke: true, genDone: true, waiting: false, muted: false, tGen: 0, tFirst: 0, run: 0, finished: false, audio: null as HTMLAudioElement | null, sarvam: false });
  const [phase, setPhase] = useState<"idle" | "playing" | "done" | "error">("idle");
  const [muted, setMuted] = useState(false);
  const [err, setErr] = useState("");
  const [metric, setMetric] = useState("");

  useEffect(() => {
    const ctx = cv.current!.getContext("2d")!;
    let raf = 0;
    // Canvas can't read CSS variables (an invalid ctx.font is silently ignored -> 10px). Resolve the real families once.
    const cs = getComputedStyle(document.body);
    const SANS = `${cs.getPropertyValue("--font-geist").trim() || "system-ui"},system-ui,-apple-system,'Segoe UI','Noto Sans Devanagari',sans-serif`;
    const MONO = `${cs.getPropertyValue("--font-geist-mono").trim() || "ui-monospace"},ui-monospace,Menlo,monospace`;
    const font = (px: number, w = 600, mono = false) => { ctx.font = `${w} ${Math.round(px)}px ${mono ? MONO : SANS}`; };
    const wrap = (text: unknown, maxW: number) => {
      const out: string[] = []; let line = "";
      for (const w of String(text ?? "").split(/\s+/)) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
      if (line) out.push(line); return out;
    };
    const fit = (text: unknown, x: number, y: number, maxW: number, px: number, maxLines: number, color: string, align: CanvasTextAlign = "center", w = 600) => {
      let lines: string[]; do { font(px, w); lines = wrap(text, maxW); px -= 2; } while (lines.length > maxLines && px > 14);
      ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = "middle";
      const lh = (px + 2) * 1.2, y0 = y - (lines.length - 1) * lh / 2;
      lines.forEach((l, i) => ctx.fillText(l, x, y0 + i * lh));
    };
    const rr = (x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string) => {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
    };
    const arrow = (x1: number, y1: number, x2: number, y2: number, p: number, color = C.acc) => {
      if (p <= 0) return; const x = x1 + (x2 - x1) * p, y = y1 + (y2 - y1) * p, a = Math.atan2(y2 - y1, x2 - x1);
      ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 16 * Math.cos(a - .45), y - 16 * Math.sin(a - .45)); ctx.lineTo(x - 16 * Math.cos(a + .45), y - 16 * Math.sin(a + .45)); ctx.fill();
    };
    const heading = (s: Scene, t: number) => { if (!s.heading) return 90; ctx.globalAlpha = ease(t / 0.15); fit(s.heading, W / 2, 70, W - 160, 46, 1, C.acc); ctx.globalAlpha = 1; return 130; };
    const D: Record<string, (s: Scene, t: number) => void> = {
      title(s, t) {
        const p = ease(t / 0.3); ctx.globalAlpha = p; fit(s.text, W / 2, 250 - 20 * (1 - p), W - 160, 92, 2, C.ink, "center", 700);
        ctx.fillStyle = C.acc; const g = ease((t - .15) / .3); ctx.fillRect(W / 2 - 160 * g, 330, 320 * g, 6);
        ctx.globalAlpha = ease((t - .25) / .3); fit(s.sub, W / 2, 400, W - 240, 38, 2, C.dim, "center", 500); ctx.globalAlpha = 1;
      },
      bullets(s, t) {
        const top = heading(s, t), items: string[] = s.items || [], n = items.length, lh = Math.min(100, (CAP - top - 20) / Math.max(n, 1));
        items.forEach((it, i) => { const p = at(i, n, t), y = top + 40 + i * lh; ctx.globalAlpha = p;
          ctx.fillStyle = C.acc2; ctx.beginPath(); ctx.arc(200 - 40 * (1 - p), y, 12, 0, 7); ctx.fill();
          fit(it, 240 - 40 * (1 - p), y, W - 360, 40, 2, C.ink, "left", 500); ctx.globalAlpha = 1; });
      },
      flow(s, t) {
        const top = heading(s, t), items: string[] = s.steps || [], n = items.length, gap = 60;
        const bw = Math.min(260, (W - 120 - gap * (n - 1)) / Math.max(n, 1)), x0 = (W - (bw * n + gap * (n - 1))) / 2, cy = (top + CAP) / 2, bh = 150;
        items.forEach((it, i) => { const p = at(i, n, t), x = x0 + i * (bw + gap);
          ctx.globalAlpha = p; rr(x, cy - bh / 2 + 30 * (1 - p), bw, bh, 18, C.box, C.line); fit(it, x + bw / 2, cy + 30 * (1 - p), bw - 24, 30, 3, C.ink); ctx.globalAlpha = 1;
          if (i < n - 1) arrow(x + bw + 8, cy, x + bw + gap - 8, cy, ease((at(i + 1, n, t) - 0.2) / 0.6)); });
      },
      cycle(s, t) {
        const top = heading(s, t), stp: string[] = s.steps || [], n = stp.length, cx = W / 2, cy = (top + CAP) / 2 + 10, R = Math.min(190, (CAP - top) / 2 - 40);
        const pos = (i: number) => [cx + R * Math.cos(-Math.PI / 2 + i * 2 * Math.PI / n), cy + R * Math.sin(-Math.PI / 2 + i * 2 * Math.PI / n)];
        stp.forEach((_, i) => { const [x1, y1] = pos(i), [x2, y2] = pos((i + 1) % n), k = 0.32; arrow(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, x1 + (x2 - x1) * (1 - k), y1 + (y2 - y1) * (1 - k), ease((at(i, n, t) - .3) / .7), C.acc2); });
        stp.forEach((it, i) => { const [x, y] = pos(i), p = at(i, n, t); ctx.globalAlpha = p; rr(x - 120, y - 42, 240, 84, 42, C.box, C.acc); fit(it, x, y, 210, 28, 2, C.ink); ctx.globalAlpha = 1; });
      },
      equation(s, t) {
        const e = String(s.expr || ""), chars = [...e], shown = chars.slice(0, Math.ceil(chars.length * ease(t / 0.35))).join("");
        font(64, 700); const fw = ctx.measureText(e).width; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        const sc = Math.min(1, (W - 120) / Math.max(fw, 1)); ctx.save(); ctx.translate(W / 2 - fw * sc / 2, 180); ctx.scale(sc, sc); ctx.fillStyle = C.ink; ctx.fillText(shown, 0, 0); ctx.restore();
        const parts: { term: string; meaning: string }[] = s.parts || [], n = parts.length, bw = Math.min(260, (W - 120 - 24 * (n - 1)) / Math.max(n, 1)), x0 = (W - (bw * n + 24 * (n - 1))) / 2;
        parts.forEach((pt, i) => { const p = ease((t - 0.35 - i * 0.12) / 0.2), x = x0 + i * (bw + 24); ctx.globalAlpha = p;
          rr(x, 300 + 20 * (1 - p), bw, 200, 18, C.box, C.line); fit(pt.term, x + bw / 2, 360, bw - 20, 44, 1, C.acc, "center", 700); fit(pt.meaning, x + bw / 2, 440, bw - 24, 28, 2, C.ink, "center", 500); ctx.globalAlpha = 1; });
      },
      code(s, t) {
        const top = heading(s, t), lines = String(s.code || "").split("\n").slice(0, 12), hl: number[] = s.highlight || [];
        const lh = Math.min(42, (CAP - top - 40) / Math.max(lines.length, 1)), x = 170, y0 = top + 20, w = W - 340;
        rr(x - 30, y0 - 10, w + 60, lines.length * lh + 30, 18, C.code, C.line);
        lines.forEach((ln, i) => { const p = at(i, lines.length, t), y = y0 + 10 + i * lh + lh / 2, on = hl.includes(i + 1) && t > 0.55;
          ctx.globalAlpha = p; if (on) { ctx.fillStyle = "rgba(200,242,90,.12)"; ctx.fillRect(x - 20, y - lh / 2, w + 40, lh); }
          font(Math.min(28, lh * 0.66), 500, true); ctx.textAlign = "left"; ctx.textBaseline = "middle";
          ctx.fillStyle = C.dim; ctx.fillText(String(i + 1).padStart(2, " "), x - 10, y); ctx.fillStyle = on ? C.acc : C.ink; ctx.fillText(ln, x + 40, y); ctx.globalAlpha = 1; });
      },
      compare(s, t) {
        const top = heading(s, t), cw = (W - 200) / 2;
        ([[s.left, 80, C.acc2], [s.right, 120 + cw, C.acc]] as const).forEach(([side, x, col], k) => { if (!side) return;
          const p = ease((t - .05 - k * .25) / .2); ctx.globalAlpha = p; rr(x, top, cw, CAP - top - 20, 20, C.box, col);
          fit(side.title, x + cw / 2, top + 50, cw - 40, 42, 1, col, "center", 700);
          (side.items || []).forEach((it: string, i: number) => { ctx.globalAlpha = p * ease((t - .1 - k * .25 - i * .1) / .2); fit("• " + it, x + 30, top + 130 + i * 90, cw - 60, 30, 2, C.ink, "left", 500); });
          ctx.globalAlpha = 1; });
      },
      stat(s, t) {
        const v = String(s.value ?? ""), m = v.match(/^([^\d-]*)(-?[\d.,]+)(.*)$/), p = ease(t / 0.45);
        let txt = v; if (m) { const num = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length; txt = m[1] + (num * p).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + m[3]; }
        fit(txt, W / 2, 250, W - 160, 180, 1, C.acc, "center", 800);
        ctx.globalAlpha = ease((t - .3) / .3); fit(s.label, W / 2, 430, W - 260, 40, 2, C.ink, "center", 500); ctx.globalAlpha = 1;
      },
      quiz(s, t) {
        fit(s.q, W / 2, 110, W - 200, 44, 2, C.ink, "center", 700);
        const reveal = t > 0.62, opts: string[] = s.options || [];
        opts.forEach((o, i) => { const p = at(i, opts.length, t * 0.6), y = 230 + i * 110, ok = reveal && i === s.answer; ctx.globalAlpha = p * (reveal && !ok ? 0.45 : 1);
          rr(240, y, W - 480, 88, 16, ok ? "#1f2b12" : C.box, ok ? C.ok : C.line); fit(String.fromCharCode(65 + i) + ".  " + o, 280, y + 44, W - 560, 34, 1, ok ? C.ok : C.ink, "left", 600); ctx.globalAlpha = 1; });
      },
      svg() {},
    };
    const captions = (s: Scene, t: number) => {
      ctx.fillStyle = "#07080b"; ctx.fillRect(0, CAP, W, H - CAP);
      const words = String(s.say || "").split(/\s+/), k = Math.floor(words.length * cl(t * 1.05)); font(30, 500);
      const lines = wrap(s.say, W - 120).slice(0, 2); let wi = 0; ctx.textBaseline = "middle"; ctx.textAlign = "left";
      lines.forEach((l, li) => { let x = (W - ctx.measureText(l).width) / 2; const y = CAP + 40 + li * 40 + (lines.length === 1 ? 20 : 0);
        for (const w of l.split(" ")) { ctx.fillStyle = wi++ < k ? C.ink : "#4a5068"; ctx.fillText(w + " ", x, y); x += ctx.measureText(w + " ").width; } });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const S = st.current, s = S.scenes[S.idx];
      ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
      // faint grid, the "chalkboard"
      ctx.strokeStyle = "rgba(255,255,255,.025)"; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CAP); ctx.stroke(); }
      for (let y = 0; y < CAP; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      if (s && !S.waiting) {
        const el = (now - S.t0) / 1000, t = el / S.est;
        try { (D[s.type] || D.bullets)(s.type in D ? s : { ...s, items: [s.say] }, t); } catch { fit("…", W / 2, 300, 900, 30, 1, C.dim); }
        captions(s, t);
        ctx.fillStyle = C.acc; ctx.fillRect(0, H - 5, W * (S.idx + cl(t)) / Math.max(S.scenes.length, 1), 5);
        if ((S.spoke && el > S.est * 0.85) || el > S.est * 1.8 + 1) next();
      } else if (S.waiting) {
        const tt = (now - S.tGen) / 1000;
        for (let i = 0; i < 3; i++) { ctx.fillStyle = C.acc; ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(tt * 3 - i * 0.6)); ctx.beginPath(); ctx.arc(W / 2 - 30 + i * 30, H / 2 - 40, 9, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        fit(S.scenes.length ? "Sam is writing the next scene…" : "Sam is planning your explainer…", W / 2, H / 2 + 20, 900, 36, 1, C.dim, "center", 500);
      } else {
        fit(S.finished ? "That's the idea. Ready to try it?" : title ?? "Your personal explainer", W / 2, H / 2 - 20, 1000, 54, 2, C.ink, "center", 700);
      }
    };
    raf = requestAnimationFrame(frame);
    fetch("/api/voice").then(r => r.json()).then(j => { st.current.sarvam = !!j.enabled; }).catch(() => {});
    return () => { cancelAnimationFrame(raf); hush(); st.current.run++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function voice() {
    const vs = speechSynthesis.getVoices(), want = language === "English" ? ["en-IN", "en-GB", "en-US", "en"] : ["hi-IN", "en-IN", "en"];
    for (const w of want) { const v = vs.find(v => v.lang.replace("_", "-").startsWith(w)); if (v) return v; }
  }
  function hush() { try { speechSynthesis.cancel(); } catch {} st.current.audio?.pause(); st.current.audio = null; }
  function webSpeech(s: Scene) {
    const S = st.current; if (!("speechSynthesis" in window)) { S.spoke = true; return; }
    const u = new SpeechSynthesisUtterance(s.say), v = voice();
    if (v) { u.voice = v; u.lang = v.lang; } u.rate = 1.04;
    u.onend = u.onerror = () => { S.spoke = true; };
    speechSynthesis.speak(u);
  }
  function begin() {
    const S = st.current, s = S.scenes[S.idx], my = S.idx;
    hush();
    S.est = Math.max(2.5, String(s.say || "").split(/\s+/).length / 2.6); S.t0 = performance.now(); S.spoke = S.muted;
    const f = svgf.current!;
    if (s.type === "svg" && s.svg) { f.srcdoc = `<style>html,body{margin:0;height:100%;background:#0b0c10}svg{width:100%;height:100%}</style>${s.svg}`; f.style.display = "block"; }
    else f.style.display = "none";
    if (S.muted || !s.say) return;
    if (!s._clip) return webSpeech(s);
    // Sarvam voice, prefetched when the scene arrived; browser voice if it failed.
    (s._clip as Promise<string | null>).then(url => {
      if (S.idx !== my || S.muted) return;
      if (!url) return webSpeech(s);
      const a = new Audio(url); S.audio = a;
      a.onloadedmetadata = () => { if (isFinite(a.duration)) S.est = Math.max(S.est, a.duration + 0.4); };
      a.onended = a.onerror = () => { S.spoke = true; };
      // Sarvam clips arrive 2-4 s after the scene: restart the scene clock when the voice starts, so visuals and captions stay in sync.
      a.onplay = () => { if (S.idx === my) S.t0 = performance.now(); };
      a.play().catch(() => webSpeech(s));
    });
  }
  function next() {
    const S = st.current; S.idx++;
    if (S.idx < S.scenes.length) begin();
    else if (!S.genDone) S.waiting = true;
    else finish();
  }
  function finish() {
    const S = st.current; S.idx = S.scenes.length; S.finished = true; svgf.current!.style.display = "none";
    setPhase("done");
    onDone?.(S.scenes);
  }
  function add(s: Scene) {
    const S = st.current; if (!s?.type) return;
    if (S.sarvam && s.say) s._clip = fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: s.say, language }) })
      .then(async r => (r.ok ? URL.createObjectURL(await r.blob()) : null)).catch(() => null);
    S.scenes.push(s);
    if (S.scenes.length === 1) { S.tFirst = performance.now() - S.tGen; setMetric(`first scene in ${(S.tFirst / 1000).toFixed(1)}s`); }
    if (S.waiting) { S.waiting = false; begin(); }
  }
  async function play() {
    const S = st.current, my = ++S.run;
    hush();
    Object.assign(S, { scenes: [], idx: 0, waiting: true, genDone: false, tGen: performance.now(), tFirst: 0, finished: false });
    setPhase("playing"); setErr(""); setMetric("");
    let buf = "";
    const take = (line: string) => { line = line.trim().replace(/^```\w*|```$/g, "").replace(/,$/, ""); if (!line.startsWith("{")) return; try { add(JSON.parse(line)); } catch { /* skip a malformed line */ } };
    try {
      for await (const c of start()) {
        if (my !== S.run) return;
        if (c.includes("[sam error]")) throw new Error(c.split("[sam error]")[1]);
        buf += c; let i; while ((i = buf.indexOf("\n")) >= 0) { take(buf.slice(0, i)); buf = buf.slice(i + 1); }
      }
      take(buf);
    } catch (e) { if (my === S.run) { setErr(e instanceof Error ? e.message : String(e)); if (!S.scenes.length) setPhase("error"); } }
    if (my !== S.run) return;
    S.genDone = true;
    setMetric(m => `${m}${m ? " · " : ""}${S.scenes.length} scenes written in ${((performance.now() - S.tGen) / 1000).toFixed(1)}s`);
    if (S.waiting) { S.waiting = false; if (S.scenes.length) finish(); else setPhase("error"); }
  }
  function replay() { const S = st.current; hush(); S.finished = false; S.idx = -1; S.waiting = false; setPhase("playing"); next(); }
  // On phones the 16:9 canvas is tiny; full screen + landscape makes the scene readable.
  async function fullscreen() {
    try { await box.current?.requestFullscreen(); await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.("landscape"); } catch { /* iOS Safari: no element fullscreen; stays inline */ }
  }
  function toggleMute() { const S = st.current; S.muted = !S.muted; setMuted(S.muted); if (S.muted) { hush(); S.spoke = true; } }

  return (
    <div className="space-y-2">
      <div ref={box} className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-ink-0 shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)] [&:fullscreen]:rounded-none [&:fullscreen]:border-0">
        <canvas ref={cv} width={W} height={H} className="block size-full" />
        <iframe ref={svgf} sandbox="" title="diagram" className="absolute left-0 top-0 hidden h-[83.3%] w-full border-0" />
        {(phase === "idle" || phase === "error") && (
          <button onClick={play} className="focus-ring group absolute inset-0 grid place-items-center bg-black/45 backdrop-blur-[2px]">
            <span className="flex items-center gap-3 rounded-full bg-lime px-6 py-3 text-[15px] font-semibold text-ink-0 shadow-[0_10px_40px_-10px_rgba(200,242,90,.7)] transition-transform group-hover:scale-105">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 1.8v12.4L14 8z" fill="currentColor" /></svg>
              {phase === "error" ? "Try again" : "Play my explainer"}
            </span>
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span className="font-mono">{err ? <span className="text-coral">{err}</span> : metric || "Made for you on the spot · no render wait"}</span>
        <span className="flex gap-1">
          {phase === "done" && <button className="focus-ring rounded-md px-2 py-1 hover:bg-ink-2 hover:text-chalk" onClick={replay}>Replay</button>}
          {phase !== "idle" && <button className="focus-ring rounded-md px-2 py-1 hover:bg-ink-2 hover:text-chalk" onClick={play}>Regenerate</button>}
          <button className="focus-ring rounded-md px-2 py-1 hover:bg-ink-2 hover:text-chalk" onClick={fullscreen}>Full screen</button>
          <button className="focus-ring rounded-md px-2 py-1 hover:bg-ink-2 hover:text-chalk" onClick={toggleMute}>{muted ? "Voice off" : "Voice on"}</button>
        </span>
      </div>
    </div>
  );
}
