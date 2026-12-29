import * as THREE from 'three';
import { closeUp, frame, type Performer } from './performance';

/** Read from the near side. The platform attendant writes from right to left. */
export function emInInk() {
  const word = new THREE.Group();
  word.name = 'em-backwards';
  word.position.set(-0.53, 2.91, 0.052);
  word.rotation.z = -0.078;
  const paths = [
    [[0.17, 0.58], [0.96, 0.55], [0.98, -0.54], [0.12, -0.55]],
    [[0.98, 0.03], [0.33, 0.05]],
    [[-0.07, -0.52], [-0.13, 0.56], [-0.58, -0.11], [-1.09, 0.62], [-1.07, -0.56]],
    [[1.13, -0.81], [-0.26, -0.73], [-1.25, -0.74]],
  ];
  const outline = new THREE.MeshBasicMaterial({ color: '#27203c' });
  const paint = new THREE.MeshBasicMaterial({ color: '#ffda6b' });
  for (const path of paths) {
    const line = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x!, y!, 0)), false, 'catmullrom', 0.11);
    for (const pen of [outline, paint]) {
      const stroke = new THREE.Mesh(new THREE.TubeGeometry(line, 48, pen === paint ? 0.057 : 0.088, 6), pen);
      stroke.position.z = pen === paint ? 0.079 : 0;
      word.add(stroke);
    }
  }
  word.visible = false;
  return word;
}

export function writeEm(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const word = set.getObjectByName('em-backwards'), em = cast.get('extra-em')?.actor;
  if (!word || !em) return;
  word.getWorldPosition(at);
  at.x += 0.82;
  at.y -= 0.62;
  const leave = em.takeMark(22.86, 8.24, -0.27, {});
  const reveal = (elapsed: number) => word.children.forEach((part, i) => {
    if (!(part instanceof THREE.Mesh)) return;
    const fraction = THREE.MathUtils.clamp(elapsed * 3 - Math.floor(i / 2), 0, 1);
    part.geometry.setDrawRange(0, 36 * Math.floor(48 * fraction));
  });
  let elapsed = 0;
  return closeUp(cast, [em], {
    framing: frame(6.04, 4.45),
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      reveal(elapsed);
    },
    dispose() { reveal(2); leave(); },
  });
}
