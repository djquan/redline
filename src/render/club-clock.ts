import * as THREE from 'three';
import { release } from './assets';
import { frame, handOver, type Performance, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The hour between courses occupies the gap between twelve and one. */
export function clubClock() {
  const post = new THREE.Group(), dial = new THREE.Group();
  const wine = mat('#651c32'), gold = mat('#e4a444'), ink = mat('#21172c'), ivory = glow('#ffeabe', 0.72);
  post.name = 'club-clock';
  cyl(post, 0.42, 0.64, 0.81, 0, 0, 0, wine);
  cyl(post, 0.18, 0.28, 4.2, 0, 0.81, 0, wine);
  for (const y of [0.74, 0.91, 3.8, 4]) cyl(post, 0.35, 0.35, 0.11, 0, y, 0, gold);
  post.add(dial);
  dial.position.y = 5.45;
  dial.rotation.set(-0.35, Math.PI / 4, 0, 'YXZ');
  const disc = (r: number, z: number, color: THREE.Material) =>
    cyl(dial, r, r, 0.1, 0, -0.05, z, color, 48).rotateX(Math.PI / 2);
  disc(1.47, 0, wine); disc(1.39, 0.09, gold); disc(1.32, 0.16, ink); disc(1.26, 0.23, ivory);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(dial, 0.06, 0.17, 0.045, Math.sin(a) * 1.11, Math.cos(a) * 1.11 - 0.085, 0.3, ink).rotation.z = -a;
  }
  const extra = new THREE.Group();
  extra.position.set(0.29, 1.065, 0.312);
  dial.add(extra);
  for (const sign of [-1, 1]) box(extra, 0.026, 0.164, 0.032, -0.072, -0.082, 0, wine).rotation.z = sign * 0.5;
  for (const x of [0.011, 0.066, 0.121]) box(extra, 0.024, 0.149, 0.032, x, -0.0745, 0, wine);
  const hour = new THREE.Group(), minute = new THREE.Group(), key = new THREE.Group();
  hour.name = 'thirteenth-hour';
  minute.name = 'club-minute';
  key.name = 'annuity-key';
  key.visible = false;
  dial.add(hour, minute, key);
  hour.position.z = 0.36;
  minute.position.z = 0.43;
  box(hour, 0.11, 0.88, 0.06, 0, -0.13, 0, wine);
  box(minute, 0.046, 1.12, 0.05, 0, -0.17, 0, ink);
  disc(0.099, 0.5, gold);
  key.position.set(0.6, 0.45, 0.36);
  disc(0.15, 0.3, gold).position.set(0.6, 0.45, 0.3);
  disc(0.063, 0.33, ink).position.set(0.6, 0.49, 0.33);
  box(dial, 0.076, 0.092, 0.05, 0.6, 0.37, 0.347, ink);
  box(key, 0.068, 0.068, 0.43, 0, -0.034, 0.21, gold);
  addBow(key, gold, 0.43);
  return batchSolids(post, [gold, wine, ink]);
}

export function windHour(at: THREE.Vector3, set: THREE.Object3D, turn: boolean): Performance | undefined {
  const clock = set.getObjectByName('club-clock');
  if (!clock) return;
  const hour = clock.getObjectByName('thirteenth-hour')!, minute = clock.getObjectByName('club-minute')!;
  const key = clock.getObjectByName('annuity-key')!;
  hour.getWorldPosition(at);
  key.visible = turn;
  let time = 0;
  return {
    featured: clock, framing: frame(3.65, 3.45),
    tick(dt, still) {
      time = still ? 3 : time + dt;
      const progress = turn ? THREE.MathUtils.smoothstep(time, 0.48, 2.3) : 0;
      key.rotation.z = -Math.PI * THREE.MathUtils.smoothstep(time, 0, 0.78);
      hour.rotation.z = progress ? -Math.PI * progress / 12 : 0;
      minute.rotation.z = -2 * Math.PI * progress;
    },
    dispose() {
      key.visible = false;
      if (turn) { hour.rotation.z = -Math.PI / 12; minute.rotation.z = 0; }
    },
  };
}

function addBow(key: THREE.Group, gold: THREE.Material, z: number) {
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.034, 7, 16), gold);
    loop.position.set(side * 0.114, 0, z);
    key.add(loop);
  }
}

export function lastMinute(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, hero: string, set: THREE.Object3D) {
  const joe = cast.get('extra-joe')?.actor, you = cast.get(hero)?.actor;
  if (!joe || !you) return;
  const gift = new THREE.Group(), key = new THREE.Group();
  gift.name = 'last-minute';
  gift.add(key);
  key.rotation.z = 0.46;
  key.position.set(0.044, -0.092, 0.044);
  const gold = glow('#feb736', 0.47);
  addBow(key, gold, 0);
  cyl(key, 0.045, 0.039, 0.46, 0, -0.46, 0, gold);
  cyl(key, 0.07, 0.07, 0.05, 0, -0.15, 0, gold);
  for (const y of [-0.44, -0.35]) box(key, 0.11, 0.047, 0.06, 0.073, y, 0, gold).name = 'key-tooth';
  return handOver(at, cast, set, joe, you, gift, 20, 14);
}

/** The last turn sends a spark down the live cable. */
export function twentyMiles(at: THREE.Vector3, set: THREE.Object3D): Performance | undefined {
  const cord = set.getObjectByName('live-cord');
  if (!(cord instanceof THREE.Mesh) || !(cord.geometry instanceof THREE.TubeGeometry)) return;
  const path = cord.geometry.parameters.path;
  const fitting = new THREE.Group(), key = new THREE.Group();
  const gold = glow('#ffc149', 0.56), enamel = mat('#23172b');
  const plate = cyl(fitting, 0.22, 0.22, 0.19, 0, -0.095, 0, enamel, 12);
  plate.rotation.x = Math.PI / 2;
  box(key, 0.068, 0.068, 0.49, 0, -0.034, 0.25, gold);
  addBow(key, gold, 0.49);
  key.name = 'telephone-key';
  fitting.add(key);
  fitting.position.set(13, 0.9, 7.21);
  fitting.rotation.y = Math.PI / 4;
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), glow('#f7f1c8', 1.5));
  spark.name = 'last-spark';
  spark.add(new THREE.PointLight('#ffdb80', 3, 2));
  set.add(fitting, spark);
  const phone = at.set(13, 1.55, 7.4).clone();
  const { smoothstep } = THREE.MathUtils;
  let time = 0;
  return {
    framing: frame(5.6, 5.2),
    tick(dt, still) {
      time = still ? 1.47 : time + dt;
      key.rotation.z = -Math.PI * smoothstep(time, 0.15, 1);
      spark.visible = time >= 1 && time < 5.8;
      if (!spark.visible) return;
      path.getPointAt(smoothstep(time, 1, 5.1), spark.position);
      if (still) at.copy(phone);
      else {
        // Lead the moving light by the camera's easing time.
        path.getPointAt(smoothstep(time + 0.14, 1, 5.1), at);
        at.lerp(phone, 1 - smoothstep(time, 1, 1.6));
      }
    },
    dispose() {
      fitting.removeFromParent(); spark.removeFromParent();
      release(fitting); release(spark);
    },
  };
}
