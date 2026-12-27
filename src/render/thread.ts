import * as THREE from 'three';
import type { Actor } from './actor';
import type { Effects } from './fx';

/** The same strand hangs between the two hands at camp and pulls taut in a fight. */
export function redThread(a: Actor, b: Actor) {
  const segments = 12;
  const wool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, segments, 1),
    new THREE.MeshBasicMaterial({ color: '#fc3448', side: THREE.DoubleSide }));
  wool.name = 'between-wrists';
  wool.frustumCulled = false;
  const points = wool.geometry.getAttribute('position');
  const left = a.root.getObjectByName('handr')!, right = b.root.getObjectByName('handr')!;
  const start = new THREE.Vector3(), end = new THREE.Vector3(), p = new THREE.Vector3();
  function along(at: THREE.Vector3, u: number, sag: number) {
    at.lerpVectors(start, end, u);
    at.y -= 4 * sag * u * (1 - u);
  }
  return {
    wool, along,
    tick(sag = 0.27, width = 0.022) {
      left.getWorldPosition(start);
      right.getWorldPosition(end);
      for (let i = 0; i <= segments; i++) {
        along(p, i / segments, sag);
        points.setXYZ(i, p.x, p.y + width, p.z);
        points.setXYZ(i + segments + 1, p.x, p.y - width, p.z);
      }
      points.needsUpdate = true;
    },
  };
}

export function catchThread(fx: Effects, guard: Actor, friend: Actor, still: boolean) {
  const group = new THREE.Group(), { wool, tick, along } = redThread(guard, friend);
  group.name = 'knots-catch';
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: '#fff3ac' }));
  group.add(wool, spark);
  for (const mesh of [wool, spark]) {
    mesh.material.transparent = true;
    mesh.material.depthWrite = mesh.material.depthTest = false;
    mesh.material.toneMapped = false;
  }
  const pull = (k: number) => {
    const t = still ? 1 : THREE.MathUtils.smoothstep(k, 0, 0.68);
    const sag = (1 - t) * 0.35;
    tick(sag, 0.048);
    along(spark.position, t, sag);
    spark.scale.setScalar(still ? 1 : 0.65 + Math.sin(t * Math.PI) * 0.7);
    wool.material.opacity = spark.material.opacity = 1 - THREE.MathUtils.smoothstep(k, 0.7, 1);
  };
  pull(0);
  fx.track(group, 0.66, pull);
}
