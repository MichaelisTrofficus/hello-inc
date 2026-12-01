// Bring-your-own-key support.
// A visitor may paste their own Anthropic key to get real LLM dialogue. The key
// must never sit in plaintext in Inngest event payloads (they are stored and shown
// in the dashboard), so /api/task seals it with AES-256-GCM using a server secret
// and only the ciphertext travels through events. It is opened in memory, inside
// the step that makes the LLM call, and is never returned from a step or logged.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const KEY_RE = /^sk-ant-[A-Za-z0-9_-]{20,300}$/;

const secret = () => {
  const s = process.env.KEY_ENCRYPTION_SECRET;
  return s ? createHash("sha256").update(s).digest() : null;
};

export const byokEnabled = () => secret() !== null;
export const looksLikeAnthropicKey = (k: unknown): k is string => typeof k === "string" && KEY_RE.test(k);

export function seal(plain: string): string {
  const key = secret();
  if (!key) throw new Error("KEY_ENCRYPTION_SECRET is not set");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64url");
}

export function open(sealed: string): string | null {
  const key = secret();
  if (!key) return null;
  try {
    const buf = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
