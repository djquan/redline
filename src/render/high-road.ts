import * as THREE from 'three';
import type { Actor } from './actor';
import { reachWith } from './performance';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

export function highRoad() {
  const g = new THREE.Group();
  g.name = 'high-road';
  const brick = mat('#743f3b'), dark = mat('#302c3c'), rim = mat('#a36a4c'), iron = mat('#2c3443');
  const glass = glow('#f4ac62', 0.63), white = mat('#d8d0b4'), red = mat('#b5402d');
  for (const x of [9, 35]) {
    box(g, 14, 22, 24, x, -22.04, 14, brick);
    box(g, 14.24, 0.48, 24.24, x, -0.51, 14, rim);
    for (const y of [-3.7, -7.6, -11.5, -15.4]) {
      box(g, 14.12, 0.17, 24.12, x, y - 0.16, 14, dark);
      for (let i = 0; i < 7; i++) {
        box(g, 0.12, 1.93, 1.58, x + 7, y, 4 + i * 3.31, i % 3 ? glass : dark);
        if (i < 5) box(g, 1.44, 1.93, 0.12, x - 5.62 + i * 2.8, y, 26, i % 2 ? glass : dark);
      }
    }
    for (const z of [2.07, 25.93]) {
      box(g, 14, 0.29, 0.24, x, -0.08, z, iron);
      for (let i = 0; i < 7; i++) box(g, 1, 0.07, 0.27, x - 6 + i * 2, 0.21, z, white);
    }
  }
  for (const z of [6.79, 9.21]) {
    box(g, 40, 0.07, 0.16, 22, 0.02, z, iron);
    box(g, 40, 0.04, 0.12, 22, 0.09, z, rim);
  }
  for (const z of [12, 19.91, 6.1, 9.89]) box(g, 12, 0.54, 0.2, 22, -0.57, z, iron);
  for (const z of [12.18, 19.82]) {
    for (const x of [16, 19, 22, 25, 28]) box(g, 0.1, 0.97, 0.1, x, 0, z, red);
    box(g, 12.2, 0.1, 0.1, 22, 0.9, z, white);
  }
  for (let i = 0; i < 7; i++) box(g, 0.26, 0.26, 8, 16 + 2 * i, -0.36, 16, iron);
  for (const [x, z, h] of [[4, -10, 6], [18, -11, 2], [30, -10, 9], [41, -7, 3], [-9, 5, 2], [-11, 19, 7], [52, 21, -6], [16, 39, -9]] as const) {
    box(g, 9, 27 + h, 10, x, -27, z, dark);
    box(g, 9.4, 0.4, 10.4, x, h, z, iron);
    box(g, 2.4, 1.18, 2.4, x - 1.8, h + 0.32, z, rim);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if ((i + j + 1) % 3) box(g, 1.2, 1.94, 0.1, x - 3.05 + i * 2, h - j * 3.3 - 2.81, z + 5, glass);
      if ((2 * i + j) % 3) box(g, 0.1, 1.94, 1.2, x + 4.5, h - j * 3.3 - 2.81, z - 3.25 + i * 2.15, glass);
    }
  }
  box(g, 100, 0.14, 96, 22, -23.4, 14, iron);
  return batchSolids(g, [brick, dark, rim, iron, white, red]);
}

export function switchboard() {
  const g = new THREE.Group();
  const wood = mat('#6c3424'), brass = mat('#cb934e'), cloth = mat('#183836'), wire = mat('#30172b');
  const lamps = [glow('#ffad53', 0.86), glow('#f45a38', 1.18), mat('#4a3837')];
  box(g, 15.9, 4.34, 1.2, 0, 0, -0.23, wood);
  for (let i = 0; i < 5; i++) {
    const x = 3.13 * (i - 2);
    box(g, 2.97, 3.42, 0.16, x, 0.51, 0.43, cloth);
    box(g, 1.31, 0.23, 0.11, x, 3.45, 0.54, brass);
    for (let k = 0; k < 25; k++) {
      const dx = x - 1 + (k % 5) * 0.5, y = 1.3 + Math.floor(k / 5) * 0.46;
      cyl(g, 0.113, 0.12, 0.16, dx, y, 0.56, lamps[(k + i) % 4 === 0 ? 0 : k === 7 ? 1 : 2]!, 8).rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 3; j++) {
      const dx = x + j - 1, h = 1.36 + 0.46 * ((i + j) % 5);
      const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(dx, h, 0.62), new THREE.Vector3(dx + 0.17, h - 0.25, 1),
        new THREE.Vector3(dx + 0.2, 0.74, 0.96), new THREE.Vector3(dx + 0.5, 1.35, 0.62)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(cable, 12, 0.042, 5), j === 1 ? brass : wire));
    }
  }
  box(g, 16.3, 0.21, 1.65, 0, 4.33, -0.18, brass);
  box(g, 6, 1, 0.28, 0, 4.49, 0, sign([{ text: 'LONG DISTANCE', size: 53 }], 6, 1, '#2d2331'));
  return batchSolids(g, [wood, brass, cloth, wire, lamps[2]!]);
}

/** A ballast wagon. The solid rails are the places to put your shoulder.
 * The wheels and hand brake turn independently of the load. */
export function ballastWagon() {
  const g = new THREE.Group();
  g.name = 'ballast-wagon';
  const iron = mat('#31354a'), edge = mat('#727f93'), brass = mat('#d49643'), paint = mat('#af3a31');
  const green = mat('#39c685'), stripe = mat('#ffdb95'), timber = mat('#875337');
  box(g, 3.67, 0.22, 1.69, 0, 0.52, 0, iron);
  for (let i = 0; i < 9; i++) box(g, 0.373, 0.08, 1.52, (i - 4) * 0.39, 0.74, 0, timber);
  for (const side of [-1, 1]) {
    box(g, 3.72, 0.23, 0.09, 0, 0.56, side * 0.87, paint);
    box(g, 3.72, 0.05, 0.1, 0, 0.77, side * 0.87, stripe);
    for (const x of [-1.24, 1.24]) {
      const wheel = new THREE.Group();
      wheel.name = 'bogie-wheel';
      wheel.position.set(x, 0.34, side * 0.72);
      g.add(wheel);
      cyl(wheel, 0.34, 0.34, 0.16, 0, -0.08, 0, iron, 16).rotation.x = Math.PI / 2;
      cyl(wheel, 0.23, 0.23, 0.19, 0, -0.095, 0, edge, 12).rotation.x = Math.PI / 2;
      cyl(wheel, 0.11, 0.11, 0.23, 0, -0.115, 0, brass, 8).rotation.x = Math.PI / 2;
      box(wheel, 0.08, 0.37, 0.05, 0, -0.185, side * 0.09, iron);
      batchSolids(wheel, [iron, edge, brass]);
    }
    for (const z of [-0.64, 0.64]) box(g, 0.115, 0.7, 0.115, side * 1.78, 0.73, z, paint);
    box(g, 0.16, 0.15, 1.64, side * 1.78, 1.37, 0, brass);
    box(g, 0.18, 0.17, 1.2, side * 1.78, 1.36, 0, green);
  }
  const extra = new THREE.Group();
  extra.name = 'extra-ballast';
  g.add(extra);
  for (let n = 0; n < 4; n++) {
    box(n < 2 ? g : extra, 1.44, 0.142, 1.4, -0.88, 0.82 + n * 0.158, 0, n % 2 ? iron : edge);
  }
  for (const x of [-1.3, -0.46]) box(g, 0.147, 0.69, 1.47, x, 0.82, 0, brass);
  cyl(g, 0.072, 0.1, 1.08, 1.41, 0.82, 0, iron);
  const brake = new THREE.Group();
  brake.name = 'brake-wheel';
  brake.position.set(1.41, 1.94, 0);
  g.add(brake);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.075, 6, 18), paint);
  rim.rotation.x = Math.PI / 2;
  brake.add(rim);
  for (let n = 0; n < 3; n++) box(brake, 0.85, 0.06, 0.06, 0, -0.02, 0, stripe).rotation.y = n * Math.PI / 3;
  cyl(brake, 0.12, 0.12, 0.12, 0, -0.04, 0, brass);
  cyl(brake, 0.07, 0.055, 0.18, 0.44, 0, 0, brass);
  batchSolids(brake, [stripe, brass]);
  return batchSolids(g, [iron, edge, brass, stripe, paint, timber, green]);
}

/** Keep feet out of the running rail. The chevrons mark the next catch. */
export function trolleyTrack(pushes: number, ready: boolean) {
  const group = new THREE.Group();
  const rail = mat('#bcc3c2'), stop = mat('#433433'), arrow = glow(ready ? '#76ebff' : '#bc8340', 0.72);
  group.name = 'running-rail';
  for (let span = pushes; span < 4; span++) {
    for (const side of [-1, 1]) {
      box(group, 4, 0.055, 0.1, span * 4, 0.04, side * 0.72, rail);
      box(group, 0.24, 0.18, 0.22, span * 4 + 1.7, 0.08, side * 0.79, stop);
      if (span > pushes) {
        for (const x of [-0.92, 0.92]) box(group, 0.73, 0.04, 0.15, span * 4 + x, 0.09, side * 0.24,
          span === pushes + 1 ? arrow : rail).rotation.y = side * 0.74;
      } else {
        box(group, 3.92, 0.05, 0.1, 4 * span, 0.1, side * 0.93, arrow);
        box(group, 0.1, 0.05, 1.91, 4 * span + 1.91 * side, 0.1, 0, arrow);
      }
    }
  }
  return batchSolids(group, [rail, stop]);
}

/** Four lever frames flank the test track. The counterweight and painted
 * grip turn on the same pivot, below the archers' line of sight. */
export function brakeStand() {
  const g = new THREE.Group(), arm = new THREE.Group();
  const iron = mat('#303a49'), red = mat('#a23921'), rim = mat('#c8954b'), green = mat('#3bc489');
  const ivory = mat('#f5db9e'), amber = glow('#ff9037', 1.12), safe = glow('#54efb3', 1.31);
  g.name = 'brake-stand';
  box(g, 1.52, 0.16, 1.31, 0, 0.02, 0, iron);
  box(g, 1.24, 0.68, 1.08, 0, 0.15, 0, red);
  for (const z of [-0.53, 0.53]) {
    box(g, 1.34, 0.14, 0.08, 0, 0.55, z, rim);
    box(g, 1.33, 0.21, 0.13, 0, 0.81, z, iron);
    for (const x of [-0.48, 0, 0.48]) {
      cyl(g, 0.067, 0.067, 0.18, x, 0.81, z, ivory, 7).rotation.x = Math.PI / 2;
    }
  }
  arm.name = 'brake-arm';
  arm.position.set(0, 0.79, 0);
  arm.rotation.z = -0.61;
  g.add(arm);
  box(arm, 0.18, 1.52, 0.18, 0, -0.31, 0, rim);
  box(arm, 0.29, 0.27, 0.86, 0, -0.45, 0, iron);
  cyl(arm, 0.152, 0.152, 1.07, 0, 0.65, 0, green, 10).rotation.x = Math.PI / 2;
  for (const z of [-0.53, 0.53]) cyl(arm, 0.16, 0.16, 0.09, 0, 1.14, z, iron, 9).rotation.x = Math.PI / 2;
  batchSolids(arm, [iron, rim, green]);
  for (const [i, lens] of [amber, safe].entries()) {
    const lamp = box(g, 0.66, 0.23, 0.1, 0, 0.25, 0.56, lens);
    lamp.name = i ? 'brake-set' : 'brake-open';
    lamp.visible = !i;
  }
  return batchSolids(g, [iron, red, rim, ivory]);
}

/** Each manual drive has two grips half a cycle apart. */
export function brakeDrive(set: THREE.Group, at: THREE.Vector3, name: 'west-crank' | 'fourth-crank') {
  const mount = new THREE.Group(), wheel = new THREE.Group();
  const steel = mat('#37444e'), brass = mat('#e9ad53'), green = mat('#45dda1');
  mount.position.copy(at);
  mount.visible = false;
  set.add(mount);
  wheel.name = name;
  wheel.position.set(0.44, 0.93, 0);
  mount.add(wheel);
  const bar = box(mount, 0.94, 0.14, 0.19, 0.93, 0.65, 0, steel);
  box(mount, 0.12, 0.37, 0.13, 0.44, 0.6, 0, brass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.035, 6, 18), brass);
  wheel.add(rim);
  box(wheel, 0.076, 0.43, 0.076, 0, -0.215, 0, steel);
  box(wheel, 0.43, 0.047, 0.06, 0, -0.023, 0, steel);
  const pins = [1, -1].map(side => {
    const pin = new THREE.Group();
    pin.name = side > 0 ? 'crank-main' : 'crank-off';
    pin.position.set(0, 0.15 * side, 0.33 * side);
    wheel.add(pin);
    cyl(pin, 0.035, 0.035, 0.44, 0, -0.22, -0.14 * side, steel, 8).rotation.x = Math.PI / 2;
    cyl(pin, 0.066, 0.066, 0.25, 0, -0.125, 0, green, 8).rotation.x = Math.PI / 2;
    return pin;
  });
  let operator: Actor | undefined, grip: (() => void) | undefined;
  const hidden = new Set<THREE.Object3D>();
  function releaseGear() {
    for (const item of hidden) item.visible = true;
    hidden.clear();
  }
  const point = new THREE.Vector3();
  return {
    take(actor: Actor) {
      if (!actor.grip('main') || !actor.grip('off')) return;
      operator = actor;
      const scale = actor.look.scale;
      mount.scale.setScalar(scale);
      // Telescope the shaft from the hub to the full-size brake housing.
      const end = 1.65 / scale;
      bar.scale.x = (end - 0.44) / 0.94;
      bar.position.x = (end + 0.44) / 2;
      const right = reachWith(actor, 'r', new THREE.Vector3(0, -1, 1));
      const left = reachWith(actor, 'l', new THREE.Vector3(0, -1, -1));
      grip = () => {
        for (const hand of [actor.grip('main'), actor.grip('off')]) {
          for (const item of hand?.children ?? []) if (item.userData.gear && item.visible) {
            item.visible = false;
            hidden.add(item);
          }
        }
        actor.face(at.x + 2, at.z, true);
        right(pins[0]!.getWorldPosition(point));
        left(pins[1]!.getWorldPosition(point));
      };
    },
    leave(actor: Actor) {
      if (actor !== operator) return;
      releaseGear();
      operator = undefined;
      grip = undefined;
      mount.visible = false;
    },
    get turns() { return wheel.rotation.z / (2 * Math.PI); },
    wind(turns: number) { wheel.rotation.z = turns * 2 * Math.PI; },
    tick() {
      if (!operator) return;
      mount.visible = operator.root.visible && operator.root.position.distanceToSquared(at) < 0.1;
      if (mount.visible && operator.standing && this.turns < 4) grip?.();
      else releaseGear();
    },
  };
}

const axles = [-6.92, -5.08, 5.08, 6.92];

export function rollCoachWheels(wheels: THREE.InstancedMesh, pose: THREE.Matrix4) {
  for (const [i, x] of axles.entries()) wheels.setMatrixAt(i, pose.setPosition(x, 0.68, 1.5));
  wheels.instanceMatrix.needsUpdate = true;
}

/** A passing coach, seen through the front windows from the brake crew's roof. */
export function highCoach(atMarket = false) {
  const car = new THREE.Group(), hands = new THREE.Group();
  const burgundy = mat('#9c3035'), iron = mat('#2f303c'), roof = mat('#4c5362'), cream = mat('#f0ce8c');
  const aureole = glow('#ffbd60', 1.12), shadow = mat('#53323a'), palm = mat('#804438'), cuff = mat('#33646a');
  hands.name = 'hands-at-glass';
  car.add(hands);
  box(car, 16.96, 0.42, 3.48, 0, 0.87, 0, iron);
  box(car, 16.64, 3.47, 3.24, 0, 1.26, 0, burgundy);
  box(car, 16.74, 0.15, 3.35, 0, 1.84, 0, cream);
  box(car, 16.66, 2.14, 3.31, 0, 2.35, 0, cream);
  box(car, 16.98, 0.22, 3.63, 0, 4.66, 0, iron);
  box(car, 16.81, 0.29, 3.43, 0, 4.87, 0, roof);
  box(car, 17.52, 2.69, 2.36, 0, 1.41, 0, iron);
  for (const x of [-6, 6]) {
    box(car, 3.3, 0.45, 2.94, x, 0.58, 0, iron);
    box(car, 2.61, 0.35, 1.73, x, 5.1, 0, iron);
    for (let vent = -2; vent <= 2; vent++) box(car, 0.12, 0.11, 1.46, x + vent * 0.44, 5.44, 0, roof);
  }
  const hub = new THREE.Group();
  cyl(hub, 0.59, 0.59, 0.35, 0, -0.175, 0, iron, 12).rotation.x = Math.PI / 2;
  cyl(hub, 0.22, 0.22, 0.39, 0, -0.195, 0, cream, 10).rotation.x = Math.PI / 2;
  box(hub, 0.88, 0.08, 0.08, 0, -0.04, 0.2, roof);
  const wheel = batchSolids(hub, [cream, iron, roof]).children.find(o => o instanceof THREE.Mesh)!;
  const wheels = new THREE.InstancedMesh(wheel.geometry, wheel.material, axles.length);
  wheels.name = 'roof-bogies';
  wheels.castShadow = wheels.receiveShadow = true;
  if (!atMarket) wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rollCoachWheels(wheels, new THREE.Matrix4());
  car.add(wheels);
  for (let i = 0; i < 7; i++) {
    if (atMarket && i === 3) continue;
    const x = 2.31 * (i - 3), h = 3.14 + (i * 4 % 5) * 0.12;
    box(car, 2.19, 1.86, 0.09, x, 2.5, 1.68, iron);
    box(car, 2.03, 1.65, 0.06, x, 2.6, 1.74, aureole);
    if (atMarket) continue;
    cyl(car, 0.39, 0.38, 0.12, x, h - 0.06, 1.78, shadow, 10).rotation.x = Math.PI / 2;
    box(car, 0.63, h - 2.68, 0.09, x, 2.59, 1.79, shadow);
    for (const side of [-1, 1]) {
      const cx = x + side * 0.65, y = h - 0.02 + 0.1 * side * (i % 2 ? 1 : -1);
      box(hands, 0.23, y - 2.67, 0.09, cx, 2.59, 1.85, cuff);
      box(hands, 0.33, 0.34, 0.09, cx, y - 0.19, 1.88, palm);
      for (let j = 0; j < 4; j++) {
        const t = 0.09 * (j - 1.5);
        box(hands, 0.068, 0.28 - Math.abs(t) * 0.69, 0.07, cx + t, y + 0.1, 1.89, palm).rotation.z = -t * 1.9;
      }
      box(hands, 0.1, 0.23, 0.07, cx - 0.2 * side, y - 0.08, 1.89, palm).rotation.z = side * 0.79;
    }
  }
  batchSolids(hands, [palm, cuff]);
  return batchSolids(car, [burgundy, iron, roof, cream, shadow]);
}
