import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { download } from './download';
import type { BodyModel, Look } from '../rules/look';

const loader = new GLTFLoader();
const cache = new Map<string, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>>();

function load(path: string) {
  let p = cache.get(path);
  if (!p) {
    p = download(() => loader.loadAsync(`${import.meta.env.BASE_URL}models/${path}.glb`)).catch(error => {
      cache.delete(path);
      throw error;
    });
    cache.set(path, p);
  }
  return p;
}

// Model clones share buffers and materials. A single actor may leave while others still use them.
const cachedMeshes = new WeakSet<THREE.Object3D>();
export function release(root: THREE.Object3D, keepModels = false) {
  root.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose();
    if (o instanceof THREE.InstancedMesh) o.dispose();
    if (keepModels && cachedMeshes.has(o)) return;
    if (o instanceof THREE.DirectionalLight) o.shadow.dispose();
    if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points || o instanceof THREE.Sprite)) return;
    if (!(o instanceof THREE.Sprite)) o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) { for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose(); m.dispose(); }
  });
}

export async function loadModel(path: string): Promise<THREE.Group> {
  const { scene } = await load(path);
  const copy = scene.clone(true);
  copy.traverse((o) => { if (o instanceof THREE.Mesh) { cachedMeshes.add(o); o.castShadow = o.receiveShadow = true; } });
  return copy;
}

let clips: Map<string, THREE.AnimationClip> | undefined;
export async function loadClips() {
  if (!clips) clips = new Map((await load('anims')).animations.map(a => [a.name, a]));
  return clips;
}

const COLS = 8, ROWS = 4;
type Slot = 'skin' | 'hair' | 'cloth' | 'accent';
/** Which cells of each body's gradient atlas carry a color the player can pick. */
const ATLAS: Partial<Record<BodyModel, [col: number, row: number, slot: Slot][]>> = {
  Knight: [[0, 1, 'cloth'], [2, 2, 'accent']], Barbarian: [[0, 1, 'cloth'], [1, 1, 'accent']], Mage: [[0, 1, 'cloth'], [1, 1, 'cloth'], [7, 1, 'cloth'], [2, 1, 'accent'], [1, 2, 'accent']],
  Rogue: [[0, 1, 'cloth'], [1, 1, 'cloth'], [1, 2, 'accent']], Rogue_Hooded: [[0, 1, 'cloth'], [1, 1, 'cloth'], [1, 2, 'accent']],
};

function recolor(source: THREE.Texture, look: Look): THREE.Texture {
  const cells = ATLAS[look.body as BodyModel];
  if (!cells) return source;
  const image = source.image as ImageBitmap;
  const canvas = document.createElement('canvas');
  canvas.width = image.width; canvas.height = image.height;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  const w = image.width / COLS, h = image.height / ROWS;
  for (const [col, row, slot] of [[0, 0, 'skin'], [1, 0, 'hair'], ...cells] as [number, number, Slot][]) {
    const px = g.getImageData(col * w, row * h, w, h), d = px.data;
    const lum = (i: number) => 0.3 * d[i]! + 0.59 * d[i + 1]! + 0.11 * d[i + 2]!;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += lum(i);
    const mean = sum / (d.length / 4) || 1, c = new THREE.Color(look[slot]).convertLinearToSRGB();
    for (let i = 0; i < d.length; i += 4) { const k = Math.min(1.7, Math.max(0.45, lum(i) / mean)); d[i] = c.r * 255 * k; d[i + 1] = c.g * 255 * k; d[i + 2] = c.b * 255 * k; }
    g.putImageData(px, col * w, row * h);
  }
  const out = new THREE.CanvasTexture(canvas);
  out.flipY = source.flipY; out.colorSpace = source.colorSpace; out.wrapS = source.wrapS; out.wrapT = source.wrapT;
  return out;
}

/** Oldest first. Trying on colors in the creator makes a new one every time, so only the recent ones stay. */
const skins = new Map<string, THREE.MeshStandardMaterial>();
const MOST_SKINS = 60;

/** A posable copy of a body in someone's colors, bare-handed and bare-headed. */
export async function loadBody(look: Look): Promise<THREE.Group> {
  const { scene } = await load(`bodies/${look.body}`);
  const body = clone(scene) as THREE.Group;
  const key = [look.body, look.skin, look.hair, look.cloth, look.accent].join();
  body.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    cachedMeshes.add(o);
    const base = o.material as THREE.MeshStandardMaterial;
    const id = `${key}|${base.name}`;
    let m = skins.get(id);
    if (!m) { m = base.clone(); if (base.map && base.name.toLowerCase() !== 'glow') m.map = recolor(base.map, look); m.roughness = 0.82; m.metalness = 0; skins.set(id, m); if (skins.size > MOST_SKINS) { const [oldest, gone] = [...skins][0]!; if (gone.map !== base.map) gone.map?.dispose(); gone.dispose(); skins.delete(oldest); } }
    o.material = m;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
  });
  return body;
}
