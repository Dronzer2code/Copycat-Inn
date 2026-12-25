/** Loads and validates the GLB files. A failure always names the file. */
import { Mesh, type Object3D } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { AssetError, MODELS, SPECS, type ModelName } from './assetContract.ts';

export type ModelSource = (name: ModelName, onProgress: (fraction: number) => void) => Promise<Object3D>;

/** GLTFLoader renames nodes that share a name with their mesh; put the authored node names back. */
function restoreNodeNames(gltf: GLTF): void {
  const json = gltf.parser.json as { nodes?: { name?: string }[] };
  gltf.scene.traverse((o) => {
    const ref = gltf.parser.associations.get(o) as { nodes?: number } | undefined;
    if (ref?.nodes === undefined) return;
    const name = json.nodes?.[ref.nodes]?.name;
    if (name) o.name = name;
  });
}

async function fetchBytes(url: string, onProgress: (f: number) => void): Promise<ArrayBuffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`the server answered ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body || !total) return res.arrayBuffer();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
    onProgress(Math.min(1, size / total));
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.byteLength;
  }
  return bytes.buffer;
}

export function createFileSource(baseUrl: string): ModelSource {
  const loader = new GLTFLoader();
  return async (name, onProgress) => {
    const file = `models/${name}.glb`;
    try {
      const bytes = await fetchBytes(baseUrl + file, onProgress);
      // A dev server answers a missing file with an HTML page and status 200.
      if (bytes.byteLength < 20 || new DataView(bytes).getUint32(0, true) !== 0x46546c67) {
        throw new Error('the file is missing or is not a GLB');
      }
      const gltf = await loader.parseAsync(bytes, baseUrl + 'models/');
      restoreNodeNames(gltf);
      return gltf.scene;
    } catch (cause) {
      throw new AssetError(file, cause instanceof Error ? cause.message : String(cause));
    }
  };
}

export function validateModel(name: ModelName, scene: Object3D): void {
  const names = new Set<string>();
  const morphs = new Set<string>();
  scene.traverse((o) => {
    names.add(o.name);
    if (o instanceof Mesh && o.morphTargetDictionary) {
      for (const key of Object.keys(o.morphTargetDictionary)) morphs.add(key);
    }
  });
  const spec = SPECS[name];
  const missing = [
    ...spec.nodes.filter((n) => !names.has(n)).map((n) => `node ${n}`),
    ...spec.morphs.filter((m) => !morphs.has(m)).map((m) => `morph ${m}`),
  ];
  if (missing.length) throw new AssetError(`models/${name}.glb`, `missing ${missing.join(', ')}`);
}

export async function loadModels(
  source: ModelSource,
  onProgress: (fraction: number) => void,
): Promise<Record<ModelName, Object3D>> {
  const done = new Float32Array(MODELS.length);
  const report = (i: number, f: number): void => {
    done[i] = f;
    let sum = 0;
    for (const d of done) sum += d;
    onProgress(sum / MODELS.length);
  };
  const scenes = await Promise.all(
    MODELS.map(async (name, i) => {
      const scene = await source(name, (f) => report(i, f * 0.95));
      validateModel(name, scene);
      report(i, 1);
      return [name, scene] as const;
    }),
  );
  return Object.fromEntries(scenes) as Record<ModelName, Object3D>;
}
