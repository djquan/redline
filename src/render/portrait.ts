import * as THREE from 'three';
import type { Look } from '../rules/look';
import { Actor, type Wardrobe } from './actor';

export type Shot = 'bust' | 'full';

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
      try {
        scene.add(actor.root); actor.face(0.45, 1, true); actor.tick(0.4);
        const full = shot === 'full', s = look.scale, ball = ['wolf', 'rat', 'ooze', 'imp'].includes(look.body) ? new THREE.Box3().setFromObject(actor.root).getBoundingSphere(new THREE.Sphere()) : null, y = full ? 1.2 * s + 0.08 : ball ? ball.center.y : 1.62 * s;
        renderer.setSize(full ? 460 : 192, full ? 560 : 192, false);
        camera.aspect = full ? 460 / 560 : 1; camera.updateProjectionMatrix();
        camera.position.set(0, y + 0.25, full ? 7.4 : ball ? ball.radius * 2.9 : 4.1 * Math.max(0.6, s)); camera.lookAt(0, y, 0);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/webp', 0.9);
      } finally { actor.dispose(); }
    });
    queue = p.catch(() => { if (done.get(id) === p) done.delete(id); });
    if (done.size >= MAX_PORTRAITS) done.delete(done.keys().next().value!);
    done.set(id, p);
  }
  return p;
}
