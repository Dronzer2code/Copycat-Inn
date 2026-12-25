/** Serves the built page. Nothing outside `root` can be reached, whatever the URL or symlinks say. */
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, sep } from 'node:path';

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream', '.ktx2': 'image/ktx2', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4',
};

/** Path segments for a request, or null when the path is not one a browser would ask this page for. */
export function safeSegments(rawPath: string): string[] | null {
  let path: string;
  try {
    path = decodeURIComponent(rawPath);
  } catch {
    return null;
  }
  // Backslash, colon and NUL are path syntax on Windows; a leading dot covers "..", .env and friends.
  if (!path.startsWith('/') || /[\\:\0]/.test(path)) return null;
  const segments = path.split('/').filter(Boolean);
  return segments.some((s) => s.startsWith('.') || /[. ]$/.test(s)) ? null : segments;
}

export function text(res: ServerResponse, status: number, body: string): void {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

export async function serveStatic(root: string, rawPath: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const segments = safeSegments(rawPath);
  if (!segments) return text(res, 404, 'Not found');
  const type = MIME[extname(segments.at(-1) ?? 'index.html').toLowerCase()];
  if (!type) return text(res, 404, 'Not found');
  let file: string;
  let size: number;
  try {
    const base = await realpath(root);
    file = await realpath(segments.length ? join(base, ...segments) : join(base, 'index.html'));
    if (!file.startsWith(base + sep)) return text(res, 404, 'Not found');
    const info = await stat(file);
    if (!info.isFile()) return text(res, 404, 'Not found');
    size = info.size;
  } catch {
    if (segments.length === 0) return text(res, 503, 'The page is not built yet. Run: npm run build');
    return text(res, 404, 'Not found');
  }
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': size,
    // Vite puts a content hash in every name under /assets/.
    'Cache-Control': segments[0] === 'assets' ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
}
