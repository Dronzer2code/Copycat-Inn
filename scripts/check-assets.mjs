// Validates public/models against docs/ART_DIRECTION.md: names, morphs, budgets, file sizes.
// Usage: node scripts/check-assets.mjs            exits 1 when anything is wrong or missing
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MODELS, SPECS } from '../src/render/assetContract.ts';

const dir = fileURLToPath(new URL('../public/models/', import.meta.url));
let failures = 0;
let totalBytes = 0;

function readGlb(bytes) {
  if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error('the file is truncated');
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
}

for (const name of MODELS) {
  const spec = SPECS[name];
  const path = `${dir}${name}.glb`;
  const problems = [];
  let summary = '';
  if (!existsSync(path)) {
    problems.push('the file is missing');
  } else {
    try {
      const bytes = readFileSync(path);
      totalBytes += bytes.length;
      const j = readGlb(bytes);
      const nodes = j.nodes ?? [];
      const names = new Set(nodes.map((n) => n.name));
      const morphs = new Set((j.meshes ?? []).flatMap((m) => m.extras?.targetNames ?? []));
      const trianglesOf = (m) => m.primitives.reduce(
        (sum, p) => sum + (p.indices === undefined ? j.accessors[p.attributes.POSITION].count : j.accessors[p.indices].count) / 3, 0);
      const triangles = nodes.reduce((sum, n) => sum + (n.mesh === undefined ? 0 : trianglesOf(j.meshes[n.mesh])), 0);
      const materials = (j.materials ?? []).length;
      for (const n of spec.nodes) if (!names.has(n)) problems.push(`missing node ${n}`);
      for (const m of spec.morphs) if (!morphs.has(m)) problems.push(`missing morph ${m}`);
      if (triangles > spec.maxTriangles) problems.push(`${triangles} triangles, limit ${spec.maxTriangles}`);
      if (bytes.length > spec.maxBytes) problems.push(`${bytes.length} bytes, limit ${spec.maxBytes}`);
      if (spec.maxMaterials && materials > spec.maxMaterials) problems.push(`${materials} materials, limit ${spec.maxMaterials}`);
      if (spec.maxStaticPrimitives) {
        const still = nodes.filter((n) => n.mesh !== undefined && !spec.moving.includes(n.name))
          .reduce((sum, n) => sum + j.meshes[n.mesh].primitives.length, 0);
        if (still > spec.maxStaticPrimitives) problems.push(`${still} static primitives, limit ${spec.maxStaticPrimitives}`);
      }
      for (const ext of j.extensionsRequired ?? []) if (/draco|meshopt/i.test(ext)) problems.push(`uses ${ext}`);
      if ((j.buffers ?? []).some((b) => b.uri) || (j.images ?? []).some((i) => i.uri)) problems.push('refers to external files');
      summary = `${Math.round(triangles)} tris, ${(bytes.length / 1024).toFixed(0)} KB, ${materials} materials`;
    } catch (e) {
      problems.push(e.message);
    }
  }
  failures += problems.length;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${`${name}.glb`.padEnd(12)} ${summary}`);
  for (const p of problems) console.log(`       - ${p}`);
}
const limit = 8 * 1024 * 1024;
if (totalBytes > limit) {
  failures++;
  console.log(`FAIL total size ${(totalBytes / 1048576).toFixed(2)} MB, limit 8 MB`);
} else console.log(`total ${(totalBytes / 1048576).toFixed(2)} MB of 8 MB`);
process.exit(failures ? 1 : 0);
