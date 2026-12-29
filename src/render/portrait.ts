import * as THREE from 'three';
import type { Stamp, Stamps } from '../rules/stamps';
import { usesRig, type Look } from '../rules/look';
import { release } from './assets';
import { showTrace } from './findTraces';
import { inkFind } from './ink';
import { looseFind } from './worn';
import { Actor, shutEyes, type Wardrobe } from './actor';

export type Shot = 'bust' | 'sleeping' | 'full' | { finds: readonly string[]; stamps?: Stamps; back: boolean };

let studio: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | undefined;
function open() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#3a2a22', 1.5));
  const lamp = new THREE.DirectionalLight('#ffe2bd', 3); lamp.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight('#7f9dff', 2.2); rim.position.set(-4, 3, -3); scene.add(lamp, rim);
  return (studio = { renderer, scene, camera: new THREE.PerspectiveCamera(26, 1, 0.1, 50) });
}

/** A single still on demand, in the same studio as the character sheet.
 * Align the face that actually takes the ink before turning the item over. */
export function findPortrait(id: string, stamp: Stamp | undefined, back: boolean) {
  const item = looseFind(id, back);
  if (!item) return;
  const { renderer, scene } = open();
  try {
    if (back) showTrace(item, id);
    const mark = inkFind(item, id, stamp)!;
    if (!back || id !== 'vest') item.quaternion.copy(mark.quaternion).invert();
    const z = new THREE.Vector3(0, 0, 1);
    if (id === 'maul' || id === 'umbrella') item.rotateOnWorldAxis(z, -1.01);
    item.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), back ? Math.PI + 0.41 : -0.28);
    item.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), 0.19);
    item.rotateOnWorldAxis(z, back ? -0.14 : 0.08);
    const box = new THREE.Box3().setFromObject(item, true), size = box.getSize(new THREE.Vector3());
    item.position.sub(box.getCenter(new THREE.Vector3()));
    const h = Math.max(size.y, size.x / 1.5) * 0.56;
    const lens = new THREE.OrthographicCamera(-1.5 * h, 1.5 * h, h, -h, 0.01, 20);
    lens.position.z = 8;
    scene.add(item);
    renderer.setSize(660, 440, false);
    renderer.render(scene, lens);
    return renderer.domElement.toDataURL('image/webp', 0.93);
  } finally {
    item.removeFromParent();
    release(item);
  }
}

const MAX_PORTRAITS = 96;
const done = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

/** A picture of someone, head and shoulders or head to toe, as a data URL. Shots are cached and taken one at a time. */
export function portrait(look: Look, gear: Wardrobe = {}, shot: Shot = 'bust'): Promise<string> {
  const id = JSON.stringify([look, gear, shot]);
  let p = done.get(id);
  if (p) {
    done.delete(id);
    done.set(id, p);
  } else {
    p = queue.then(async () => {
      const { renderer, scene, camera } = open(), actor = await Actor.create(look, gear);
      const reopen = shot === 'sleeping' ? shutEyes(actor) : undefined;
      try {
        const outfit = typeof shot === 'object' ? shot : undefined;
        if (outfit) actor.dress(outfit.finds, outfit.stamps);
        scene.add(actor.root);
        actor.face(outfit?.back ? -0.38 : 0.45, outfit?.back ? -1 : 1, true);
        actor.tick(0.4, !!outfit);
        const full = shot === 'full' || !!outfit;
        renderer.setSize(full ? 460 : 192, full ? 560 : 192, false);
        if (full || !usesRig(look.body)) {
          renderer.render(scene, frameOutfit(actor, full ? 460 / 560 : 1));
        } else {
          const [height, distance] = headshot(look);
          const y = height * look.scale;
          camera.position.set(0, y + 0.25, distance * Math.max(0.6, look.scale));
          camera.lookAt(0, y, 0);
          renderer.render(scene, camera);
        }
        return renderer.domElement.toDataURL('image/webp', 0.9);
      } finally { reopen?.(); actor.dispose(); }
    });
    queue = p.catch(() => { if (done.get(id) === p) done.delete(id); });
    if (done.size >= MAX_PORTRAITS) done.delete(done.keys().next().value!);
    done.set(id, p);
  }
  return p;
}

/** Aim above eye level for tall headgear. Wide ears need room on both
 * sides without lifting the face out of the centre of the initiative ring. */
function headshot(look: Look): [height: number, distance: number] {
  if (look.headgear && look.features.includes('scholar-hat')) return [2.05, 5.45];
  if (look.headgear && look.body === 'Mage') return [1.79, 5.16];
  if (look.features.includes('war-crown')) return [1.78, 4.94];
  if (look.features.includes('goblin-ears')) return [1.62, 5.14];
  return [1.62, 4.1];
}

/** Keep the hem, hat and held weapons in frame. A hidden cape or helmet
 * shouldn't shrink its wearer. Measure only when taking a new picture. */
function frameOutfit(actor: Actor, aspect: number) {
  const camera = new THREE.OrthographicCamera();
  camera.position.set(0, 1.25, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  actor.root.updateMatrixWorld(true);
  const bounds = new THREE.Box3(), local = new THREE.Matrix4(), point = new THREE.Vector3();
  actor.root.traverseVisible(part => {
    if (!(part instanceof THREE.Mesh)) return;
    local.multiplyMatrices(camera.matrixWorldInverse, part.matrixWorld);
    // Include the pose of the skinned mesh, down to the tips of the boots.
    const count = part.geometry.getAttribute('position').count;
    for (let i = 0; i < count; i++) {
      bounds.expandByPoint(part.getVertexPosition(i, point).applyMatrix4(local));
    }
  });
  const size = bounds.getSize(point);
  const height = Math.max(size.y, size.x / aspect) * 0.55;
  const center = bounds.getCenter(point);
  camera.left = center.x - height * aspect;
  camera.right = center.x + height * aspect;
  camera.top = center.y + height;
  camera.bottom = center.y - height;
  camera.updateProjectionMatrix();
  return camera;
}

/** June's camera. Load everyone before touching the shared studio. A
 * character-sheet portrait can be taken while the others are loading. */
export async function groupPortrait(looks: readonly Look[], print: CanvasRenderingContext2D, rows = false) {
  const cast: Actor[] = [];
  try {
    for (const look of looks) cast.push(await Actor.create(look));
    const { renderer, scene } = open();
    const tallest = Math.max(...looks.map(l => (l.headgear && l.body === 'Mage' ? 3.04 : 2.42) * l.scale));
    const span = rows ? 9.24 : Math.max(2.45, tallest + 0.62, cast.length * 1.07 + 0.39);
    const lens = new THREE.OrthographicCamera(-span / 2, span / 2, 0.78 * span, 0, 0.1, 20);
    lens.position.set(0, Math.max(0.13, tallest + 0.25 - span * 0.78), 8);
    cast.forEach((actor, i) => {
      if (rows) {
        // Eleven at the back, ten on the step, then five on either side of a space.
        const tier = i < 11 ? 2 : i < 21 ? 1 : 0;
        const place = i < 11 ? i - 5 : i < 21 ? i - 15.5 : i < 26 ? i - 26 : i - 25;
        actor.root.position.set(place * 0.82, 0.42 + tier * 1.53, -tier * 1.21);
        actor.face(place === -1 && !tier ? 1.72 : 0, 12, true);
        print.fillStyle = '#49282659';
        print.beginPath();
        print.ellipse(500 + place * 88.75, 747 - tier * 165.6, 42, 11, 0, 0, 2 * Math.PI);
        print.fill();
      } else {
        const step = i - (cast.length - 1) / 2;
        actor.root.position.set(step * 1.04 + (cast.length === 1 ? -0.4 : 0), 0, -Math.abs(step) * 0.28);
        actor.face(i === 0 ? 0.47 : -0.16, 6, true);
      }
      if (actor.look.features.includes('pockets')) actor.gesture('wait');
      if (actor.look.features.includes('lute')) actor.playLute(true);
      actor.tick(0.22 + i * 0.29);
      scene.add(actor.root);
    });
    renderer.setSize(1000, 780, false);
    renderer.render(scene, lens);
    print.drawImage(renderer.domElement, 0, 0);
  } finally {
    for (const actor of cast) actor.dispose();
  }
}
