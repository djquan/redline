import * as THREE from 'three';
import type { Insets } from './stage';

export interface Closeup {
  group: THREE.Group;
  tick(camera: THREE.OrthographicCamera, w: number, h: number, inset: Insets, dt: number, still: boolean): void;
  restore?(): void;
}

/** Compose a model in front of the scene, keeping normal depth testing and the location's lighting. */
export function closeup(subject: THREE.Group, animate: boolean, pose: (seconds: number, lift: number, dt: number, still: boolean) => void): Closeup {
  const group = new THREE.Group();
  group.name = 'story-closeup';
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
    color: '#100e18', transparent: true, depthWrite: false, toneMapped: false,
  }));
  veil.renderOrder = 5;
  veil.position.z = -4;
  group.add(veil, subject);
  group.traverse(o => { o.castShadow = o.receiveShadow = false; });
  let elapsed = animate ? 0 : 1;
  return {
    group,
    tick(camera: THREE.OrthographicCamera, w: number, h: number, inset: Insets, dt: number, still: boolean) {
      if (!w || !h) return;
      elapsed = still ? 1 : Math.min(1, elapsed + dt);
      const lift = 1 - (1 - Math.min(1, elapsed / 0.42)) ** 3;
      pose(elapsed, lift, dt, still);
      veil.material.opacity = 0.6 * lift;

      // A wide page can reach under the story buttons even when a face
      // at the centre of the same shot would clear them.
      const top = Math.max(inset.top, inset.controls ?? 0);
      const unit = (camera.top - camera.bottom) / h;
      const size = Math.max(1, Math.min((w - inset.left - inset.right) / 4.25, (h - top - inset.bottom) / 3.52, 160));
      group.scale.setScalar(unit * size);
      group.quaternion.copy(camera.quaternion);
      group.position.set(
        (camera.left + camera.right + (inset.left - inset.right) * unit) / 2,
        (camera.top + camera.bottom + (inset.bottom - top) * unit) / 2, -20,
      ).applyMatrix4(camera.matrixWorld);
      veil.scale.set(2 * w / size, 2 * h / size, 1);
    },
  };
}

export function printedFace(name: string, geometry: THREE.BufferGeometry, width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas');
  sheet.width = width; sheet.height = height;
  draw(sheet.getContext('2d')!);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  side.name = name;
  return side;
}

export function showPrint(paper: HTMLCanvasElement, name: string, width: number) {
  const slip = new THREE.Group();
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, width * paper.height / paper.width), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  face.name = name;
  slip.add(face);
  const view = closeup(slip, true, (_, lift) => {
    slip.position.y = -1.2 * (1 - lift);
    slip.rotation.set(0.6 * (1 - lift), 0, -0.024);
  });
  return { view, page: undefined };
}
