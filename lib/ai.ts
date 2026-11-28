// One door to the model. Anthropic API when ANTHROPIC_API_KEY is set (Vercel), else the local
// `claude -p` CLI so dev works on Udit's subscription without a key (slow first token, 5-31 s measured).
import Anthropic from "@anthropic-ai/sdk";
import { spawn } from "child_process";
import os from "os";

export const FAST = "claude-haiku-5-5";
export const SMART = "claude-sonnet-5-5";

type Msg = { role: "user" | "assistant"; content: string };
// think: "off" for latency-critical student routes (Haiku 5.5 thinks by default: ~8 s of silence measured on prod).
type Opts = { system: string; messages: Msg[]; model?: string; maxTokens?: number; think?: "off" | "low" | "default" };

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

export async function* streamText({ system, messages, model = FAST, maxTokens = 4000, think = model === FAST ? "off" : "default" }: Opts): AsyncGenerator<string> {
  if (client) {
    const tune = think === "off" ? { thinking: { type: "disabled" as const }, output_config: { effort: "low" as const } }
      : think === "low" ? { output_config: { effort: "low" as const } } : {};
    const s = client.messages.stream({ model, max_tokens: maxTokens, system, messages, ...tune });
    for await (const ev of s) if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
    return;
  }
  yield* cli(system, messages, model);
}

async function* cli(system: string, messages: Msg[], model: string): AsyncGenerator<string> {
  const prompt = messages.length === 1 ? messages[0].content
    : messages.map(m => `${m.role === "user" ? "STUDENT" : "YOU"}: ${m.content}`).join("\n\n") + "\n\nReply as YOU to the last STUDENT message.";
  const alias = model.includes("sonnet") ? "sonnet" : model.includes("opus") ? "opus" : "haiku";
  const p = spawn("claude", ["-p", "--system-prompt", system, "--tools", "", "--setting-sources", "", "--strict-mcp-config",
    "--no-session-persistence", "--model", alias, "--output-format", "stream-json", "--verbose", "--include-partial-messages", prompt],
    { cwd: os.tmpdir(), stdio: ["ignore", "pipe", "pipe"] });
  let buf = "";
  try {
    for await (const chunk of p.stdout) {
      buf += chunk; let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        try {
          const j = JSON.parse(line);
          if (j.type === "stream_event" && j.event?.type === "content_block_delta" && j.event.delta?.text) yield j.event.delta.text;
          if (j.type === "result" && j.is_error) throw new Error(String(j.result));
        } catch (e) { if (e instanceof Error && !(e instanceof SyntaxError)) throw e; }
      }
    }
  } finally { p.kill(); }
}

export async function text(o: Opts) { let s = ""; for await (const t of streamText(o)) s += t; return s; }

/** Ask for JSON, get JSON. Tolerates code fences and prose around the object. */
export async function json<T>(o: Opts): Promise<T> {
  const raw = await text(o);
  const start = raw.search(/[[{]/), end = Math.max(raw.lastIndexOf("}"), raw.lastIndexOf("]"));
  if (start < 0 || end < start) throw new Error("model returned no JSON: " + raw.slice(0, 200));
  return JSON.parse(raw.slice(start, end + 1)) as T;
}

/** Stream a model's text straight to the browser. */
export function streamResponse(gen: AsyncGenerator<string>, onDone?: (full: string) => Promise<void> | void) {
  const enc = new TextEncoder(); let full = "";
  return new Response(new ReadableStream({
    async start(c) {
      try { for await (const t of gen) { full += t; c.enqueue(enc.encode(t)); } await onDone?.(full); }
      catch (e) { c.enqueue(enc.encode(`\n[sam error] ${e instanceof Error ? e.message : e}`)); }
      c.close();
    },
  }), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
