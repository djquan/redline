import * as THREE from 'three';
import type { Stamps } from '../rules/stamps';
import type { Look } from '../rules/look';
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
        if (full || ['wolf', 'rat', 'ooze', 'imp'].includes(look.body)) {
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
