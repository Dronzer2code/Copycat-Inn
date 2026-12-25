/** Stores the owner's signal check. The file is rebuilt from known fields, so nothing else can be written through it. */
import { mkdir, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { cleanReport } from '../src/signals/check/report.ts';
import { text } from './static.ts';

const MAX_BYTES = 16_384;

async function readBody(req: IncomingMessage): Promise<string | null> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.byteLength;
    if (size > MAX_BYTES) return null;
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

export async function saveCheck(dir: string, sdkVersion: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return text(res, 415, 'JSON only');
  const body = await readBody(req);
  if (body === null) {
    res.setHeader('Connection', 'close');
    return text(res, 413, 'Too large');
  }
  let report;
  try {
    report = cleanReport(JSON.parse(body));
  } catch {
    report = null;
  }
  if (!report) return text(res, 400, 'Not a signal check report');
  const savedAt = new Date().toISOString();
  const name = `signals-check-${savedAt.replace(/\D/g, '').slice(0, 17)}.json`;
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), `${JSON.stringify({ savedAt, sdkVersion, ...report }, null, 2)}\n`, { flag: 'wx' });
  res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ file: `qa/${name}` }));
}
