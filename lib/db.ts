// Tiny JSON key-value store. Upstash Redis (REST) in production, a local JSON file in dev.
import { promises as fs } from "fs";
import path from "path";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
// ponytail: on Vercel without Redis this lands in /tmp, per instance and wiped on cold start. Fine for a smoke test only.
const FILE = process.env.VERCEL ? "/tmp/sam-db.json" : path.join(process.cwd(), ".data", "db.json");

async function redis(cmd: (string | number)[]) {
  const r = await fetch(URL_!, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd), cache: "no-store" });
  if (!r.ok) throw new Error(`kv ${r.status} ${await r.text()}`);
  return (await r.json()).result;
}

// ponytail: whole-file read/write; fine for a dev box, Redis covers prod.
let chain = Promise.resolve();
async function file<T>(fn: (d: Record<string, string>) => T): Promise<T> {
  const run = chain.then(async () => {
    let d: Record<string, string> = {};
    try { d = JSON.parse(await fs.readFile(FILE, "utf8")); } catch {}
    const out = fn(d);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(d));
    return out;
  });
  chain = run.then(() => {}, () => {});
  return run;
}

export async function get<T>(key: string): Promise<T | null> {
  const raw = URL_ ? await redis(["GET", key]) : await file(d => d[key] ?? null);
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function set(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  if (URL_) await redis(["SET", key, raw]); else await file(d => { d[key] = raw; });
}

export async function addToSet(key: string, member: string) {
  if (URL_) await redis(["SADD", key, member]);
  else await file(d => { const s = new Set<string>(JSON.parse(d[key] ?? "[]")); s.add(member); d[key] = JSON.stringify([...s]); });
}

export async function members(key: string): Promise<string[]> {
  if (URL_) return (await redis(["SMEMBERS", key])) ?? [];
  return file(d => JSON.parse(d[key] ?? "[]"));
}

/** Read-modify-write. ponytail: last write wins; one student edits their own record, so races are rare. */
export async function update<T>(key: string, fn: (v: T) => T | void): Promise<T> {
  const v = await get<T>(key);
  if (!v) throw new Error(`missing ${key}`);
  const out = (fn(v) ?? v) as T;
  await set(key, out);
  return out;
}

export const id = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
