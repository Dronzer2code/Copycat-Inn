import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const LINE = /^\s*(?:export\s+)?(PRESAGE_API_KEY|PRESAGE_KEY)\s*=\s*(.*?)\s*$/;

function parse(text: string): string | null {
  for (const line of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = LINE.exec(line);
    const value = match?.[2]?.replace(/^(["'])(.*)\1$/, '$2').trim();
    if (value) return value;
  }
  return null;
}

/** PRESAGE_API_KEY, then .env, then .env.txt. The result goes into the SDK constructor and nowhere else. */
export function readKey(root: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const fromEnv = env['PRESAGE_API_KEY']?.trim();
  if (fromEnv) return fromEnv;
  for (const name of ['.env', '.env.txt']) {
    try {
      const key = parse(readFileSync(join(root, name), 'utf8'));
      if (key) return key;
    } catch {
      // A missing file just means the next place is tried.
    }
  }
  return null;
}

/** SDK error text can quote its own configuration, so anything that could be a credential is removed. */
export function redact(text: string, key: string | null): string {
  let out = text;
  if (key) {
    for (const form of [key, encodeURIComponent(key), Buffer.from(key).toString('base64')]) {
      out = out.replaceAll(form, '[redacted]');
    }
  }
  return out.replace(/[A-Za-z0-9_\-+/=]{24,}/g, '[redacted]').slice(0, 300);
}
