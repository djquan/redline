import * as THREE from 'three';
import type { Effects } from './fx';
import { CAMERA_OFFSET } from './projection';

/** The same seven perforations as the brass drum. The last four make the bowl. */
export const LITTLE_BEAR = [
  [-1.41, 0.52], [-0.89, 0.48], [-0.41, 0.32], [0.01, 0.02], [0.32, -0.48], [1.31, -0.17], [1.1, 0.39],
] as const;

export function starShow(fx: Effects, at: THREE.Vector3, still: boolean) {
  const sky = new THREE.Group();
  sky.name = 'little-bear';
  sky.position.copy(at);
  sky.lookAt(at.clone().add(CAMERA_OFFSET));
  const strokes: number[] = [], stars: number[] = [];
  for (const [i, [x, y]] of LITTLE_BEAR.entries()) {
    const [a, b] = LITTLE_BEAR[i === 6 ? 3 : i + 1]!;
    strokes.push(x, y, 0, a, b, 0);
    const r = i === 0 ? 0.32 : 0.21;
    for (let j = 0; j < 8; j++) {
      stars.push(x, y, 0);
      for (const end of [j, j + 1]) {
        const angle = end * Math.PI / 4, length = end % 2 ? r * 0.32 : r;
        stars.push(x + Math.cos(angle) * length, y + Math.sin(angle) * length, 0);
      }
    }
  }
  const geometry = (v: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const paint = { transparent: true, toneMapped: false, depthWrite: false };
  const thread = new THREE.LineBasicMaterial({ ...paint, color: '#abdcff' });
  const light = new THREE.MeshBasicMaterial({ ...paint, color: '#fff3a2' });
  sky.add(new THREE.LineSegments(geometry(strokes), thread), new THREE.Mesh(geometry(stars), light));
  const tick = (u: number) => {
    const rise = still ? 1 : Math.min(1, u * 3);
    sky.position.y = at.y + 1.45 + rise * 0.85;
    sky.scale.setScalar(0.64 + rise * 0.56);
    light.opacity = Math.min(1, 5 * (1 - u));
    thread.opacity = light.opacity * 0.9;
  };
  tick(0);
  fx.track(sky, still ? 0.61 : 0.98, tick);
}
