// Sarvam AI speech: saaras:v4 STT (Indic + code-mix) and bulbul:v4-flash TTS. Key stays on the server.
const BASE = "https://api.sarvam.ai";
const key = () => {
  const k = process.env.SARVAM_API_KEY?.trim().replace(/^["']|["']$/g, "");  // pasted keys often carry a newline or quotes
  if (!k) throw new Error("Voice needs SARVAM_API_KEY on the server");
  return k;
};

export type Lang = "English" | "Hinglish" | "Hindi";

// ponytail: one voice per language; persona ids from docs.sarvam.ai voices page. Swap here to change Sam's voice.
const VOICE: Record<Lang, { speaker: string; language_code: string }> = {
  English: { speaker: "simran_en_edtech", language_code: "en-IN" },
  Hinglish: { speaker: "simran_enhi_companion", language_code: "hi-IN" },
  Hindi: { speaker: "ishita_hi_edtech", language_code: "hi-IN" },
};

export const voiceEnabled = () => !!process.env.SARVAM_API_KEY;

export async function stt(file: Blob, lang: Lang) {
  // Sarvam matches the MIME exactly: Chrome's "audio/webm;codecs=opus" is rejected, "audio/webm" is fine.
  const type = (file.type || "audio/webm").split(";")[0].trim();
  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("mpeg") ? "mp3" : type.includes("wav") ? "wav" : "webm";
  const fd = new FormData();
  fd.append("file", new Blob([await file.arrayBuffer()], { type }), `speech.${ext}`);
  fd.append("model", "saaras:v4");
  fd.append("mode", lang === "Hinglish" ? "codemix" : "transcribe");
  const r = await fetch(`${BASE}/speech-to-text`, { method: "POST", headers: { "api-subscription-key": key() }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Sarvam STT ${r.status}: ${j.error?.message ?? j.detail ?? "failed"}`);
  return { transcript: String(j.transcript ?? "").trim(), language: j.language_code as string | null };
}

/** mp3 bytes for one utterance (<= 2500 chars). */
export async function tts(text: string, lang: Lang, pace = 1.05) {
  const v = VOICE[lang] ?? VOICE.English;
  const r = await fetch(`${BASE}/text-to-speech`, {
    method: "POST",
    headers: { "api-subscription-key": key(), "content-type": "application/json" },
    body: JSON.stringify({ text: text.slice(0, 2400), model: "bulbul:v4-flash", output_audio_codec: "mp3", pace, ...v }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.audios?.[0]) throw new Error(`Sarvam TTS ${r.status}: ${j.error?.message ?? j.detail ?? "no audio"}`);
  return Buffer.from(j.audios[0], "base64");
}
