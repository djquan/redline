import * as THREE from 'three';
import { release } from './assets';
import { pedalBlock } from './between-floors';
import { closeup, printedFace } from './closeup';
import { closeUp, e, frame, reachWith, turn, type Performer } from './performance';
import type { Beast } from './beasts';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';
import { swatch } from './wardrobe';

const bogies = [-3.58, 3.58];
const wheelCenters = bogies.flatMap(x => [x - 0.53, x + 0.53]);
const rollerCenters = bogies.flatMap(x => [x - 1, x + 1]);

function spin(row: THREE.InstancedMesh, centers: number[], pose: THREE.Matrix4) {
  for (let i = 0; i < centers.length; i++) row.setMatrixAt(i, pose.setPosition(centers[i]!, 0, 0));
  row.instanceMatrix.needsUpdate = true;
}

/** A cutaway driving school car on a rolling road. The pupils can work the
 * pedals, but there is no track at either end of the machine. */
export function schoolCar(car = 0, returning = false) {
  const g = new THREE.Group();
  const enamel = mat(car === 1 ? '#9a3328' : '#17665b'), glass = mat('#173142'), red = mat('#b34123'), paper = mat('#f8d995');
  const iron = mat('#272532'), gold = mat('#e5a82e'), rubber = mat('#1a1720'), alloy = mat('#9a9688');
  const lamp = glow('#ffcb64', 1.35), sky = glow('#ffedbd', 0.83);
  if (!car) {
    const roller = new THREE.Group(), wheel = new THREE.Group();
    cyl(roller, 0.48, 0.48, 1.38, 0, -0.69, 0, red, 12).rotation.x = Math.PI / 2;
    cyl(roller, 0.14, 0.14, 0.14, 0, -0.07, 0.7, iron, 10).rotation.x = Math.PI / 2;
    box(roller, 0.21, 0.12, 0.03, 0.29, -0.06, 0.7, paper);
    cyl(wheel, 0.73, 0.73, 0.83, 0, -0.415, 0, iron, 14).rotation.x = Math.PI / 2;
    cyl(wheel, 0.38, 0.38, 0.94, 0, -0.47, 0, alloy, 12).rotation.x = Math.PI / 2;
    box(wheel, 1.27, 0.1, 0.08, 0, -0.05, 0.45, gold);
    for (const [part, name, centers, y] of [
      [roller, 'tram-roller', rollerCenters, 0.48], [wheel, 'tram-wheel', wheelCenters, 1.59],
    ] as const) {
      const mesh = batchSolids(part, [red, paper, iron, alloy, gold]).children.find(o => o instanceof THREE.Mesh)!;
      const row = new THREE.InstancedMesh(mesh.geometry, mesh.material, centers.length);
      row.name = name;
      row.position.set(0, y, 1.54);
      row.castShadow = row.receiveShadow = true;
      row.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      spin(row, centers, new THREE.Matrix4());
      g.add(row);
    }
  }
  for (const z of [-1.54, 1.54]) {
    box(g, 11.9, 0.13, 0.23, 0, 0.02, z, iron);
    if (car || z < 0) for (const x of wheelCenters) {
      cyl(g, 0.73, 0.73, 0.51, x, 0.92, z, iron, 12).rotation.x = Math.PI / 2;
      cyl(g, 0.38, 0.38, 0.61, x, 0.87, z, alloy, 12).rotation.x = Math.PI / 2;
    }
    if (!car) for (const x of bogies) box(g, 2.84, 0.28, 0.36, x, 0.14, z * 1.33, gold);
  }
  box(g, 10.96, 0.48, 4.32, 0, 1.57, 0, iron);
  box(g, 10.87, 1.88, 4.31, 0, 2, 0, enamel);
  box(g, 10.91, 0.12, 4.35, 0, 2.37, 0, gold);
  box(g, 10.89, 2.12, 4.33, 0, 3.66, 0, paper);
  box(g, 11.27, 0.32, 4.56, 0, 5.75, 0, enamel);
  box(g, 10.86, 0.29, 4.19, 0, 6.04, 0, alloy);
  for (const x of [-3.38, 0.2, 3.38]) {
    box(g, 2.28, 0.31, 2.44, x, 6.31, 0, iron);
    for (let i = -3; i <= 3; i++) box(g, 0.16, 0.08, 2.18, x + i * 0.31, 6.62, 0, alloy);
  }
  for (const x of [-4.28, -2.25, -0.22, 1.81, 4.17]) {
    box(g, 1.76, 1.37, 0.09, x, 3.91, 2.17, rubber);
    box(g, 1.63, 1.23, 0.09, x, 3.98, 2.22, x === 4.17 ? glass : sky);
    box(g, 1.69, 0.09, 0.08, x, 4.75, 2.28, enamel);
  }
  for (const x of [-2.25, -0.22]) {
    if (car) {
      box(g, 1.9, 1.8, 0.1, x, 2.03, 2.2, paper);
      box(g, 1.47, 1.34, 0.1, x, 2.22, 2.26, enamel);
    } else {
      box(g, 2.04, 2.95, 0.08, x, 1.94, 2.4, glass);
      box(g, 1.82, 0.08, 0.09, x, 2.14, 2.47, gold);
      const slide = new THREE.Group();
      slide.name = x < -1 ? 'tram-left' : 'tram-right';
      g.add(slide);
      box(slide, 1.97, 2.95, 0.11, x, 1.94, 2.52, paper);
      box(slide, 1.66, 1.18, 0.09, x, 2.11, 2.59, enamel);
      box(slide, 1.58, 1.1, 0.09, x, 3.53, 2.59, glass);
      box(slide, 0.09, 1.54, 0.12, x + (x < -1 ? 0.79 : -0.79), 2.49, 2.69, gold);
      batchSolids(slide, [paper, enamel, glass, gold]);
    }
  }
  box(g, 3.9, 0.14, 0.63, -1.235, 1.79, 2.36, gold);
  box(g, 3.9, 0.14, 0.63, -1.235, 1.32, 2.65, iron);
  for (const side of [-1, 1]) {
    box(g, 0.15, 1.55, 1.78, 5.46, 3.83, side, glass);
    const lens = cyl(g, 0.33, 0.33, 0.13, 5.56, 2.72, 1.37 * side, lamp);
    lens.rotation.z = Math.PI / 2;
    box(g, 0.61, 0.38, 0.73, 5.63, 1.69, side * 1.24, iron);
  }
  if (car) {
    g.name = 'motor-' + car;
    box(g, 1.48, 0.28, 0.5, -5.42, 1.57, 0, iron);
    box(g, 1.42, 0.24, 0.42, 5.42, 1.57, 0, iron);
    box(g, 0.44, 0.36, 0.82, 5.82, 1.52, 0, alloy);
    for (const x of [-3.47, 1.11]) {
      box(g, 0.09, 2.29, 0.09, x, 2.21, 2.38, gold);
      for (const y of [2.26, 4.46]) box(g, 0.09, 0.1, 0.28, x, y, 2.26, gold);
    }
    for (const x of [-4.18, 2.89]) box(g, 0.11, 1.28, 0.11, x, 6.55, 0, iron).rotation.z = 0.68;
    box(g, 7.32, 0.14, 0.24, -1.06, 7.64, 0, iron);
    box(g, 3.47, 0.82, 0.12, 3.43, 5.97, 2.1, sign([{ text: 'CAR  ' + car, size: 94 }], 3.47, 0.82, '#282138'));
  }
  box(g, 4.2, 0.81, 0.07, -1.22, 4.91, 2.37, sign([{ text: 'DRIVING SCHOOL', size: 63 }], 4.2, 0.81, '#952812'));
  box(g, 2.97, 0.91, 0.07, 3.41, 2.6, 2.2, sign([{ text: car && !returning ? 'LOW FELL' : 'FIRST STATION', size: car && !returning ? 98 : 84 }], 2.97, 0.91, '#164337'));
  if (car > 0 && !returning) {
    const reverse = box(g, 2.98, 0.92, 0.07, 3.41, 2.6, 2.25, sign([{ text: 'FIRST STATION', size: 84 }], 2.98, 0.92, '#164337'));
    reverse.name = 'home-board';
    reverse.visible = false;
  }
  return batchSolids(g, [enamel, glass, red, paper, iron, gold, rubber, alloy]);
}

/** The four red test rollers drive the wheel rims at the same surface
 * speed. The doors can only part once the wheels have come to rest. */
export function rollingRoad(car: THREE.Object3D) {
  const wheels = car.getObjectByName('tram-wheel') as THREE.InstancedMesh;
  const rollers = car.getObjectByName('tram-roller') as THREE.InstancedMesh;
  const pose = new THREE.Matrix4();
  const left = car.getObjectByName('tram-left')!, right = car.getObjectByName('tram-right')!;
  let speed = 1, travel = 0;
  return {
    brake(progress: number) {
      speed = Math.max(0, 1 - progress * 2);
      left.position.x = -1.94 * Math.max(0, (progress - 0.5) * 2);
      right.position.x = -left.position.x;
    },
    tick(dt: number) {
      if (!speed) return;
      travel += dt * speed * 5.4;
      spin(wheels, wheelCenters, pose.makeRotationZ(-travel / 0.73));
      spin(rollers, rollerCenters, pose.makeRotationZ(travel / 0.48));
    },
  };
}

/** The two ways to identify the humming case before it reaches Union Market. */
export function caseMail(tag: boolean) {
  const group = new THREE.Group();
  const paper = printedFace(tag ? 'claim-37' : 'postman-letter', new THREE.PlaneGeometry(3.76, 2.08), 940, 520, g => {
    const ink = '#203d56', red = '#ad3930';
    g.fillStyle = tag ? '#f4d591' : '#fff1cf';
    g.fillRect(0, 0, 940, 520);
    g.fillStyle = g.strokeStyle = ink;
    g.lineWidth = 7;
    g.strokeRect(24, 24, 892, 472);
    if (tag) {
      g.font = 'bold 57px Overpass, sans-serif';
      g.fillText('BAGGAGE CLAIM', 70, 116);
      g.fillRect(70, 143, 488, 7);
      g.font = 'bold 230px Alegreya, serif';
      g.fillText('37', 182, 355);
      g.font = 'bold 51px Overpass, sans-serif';
      g.fillText('UNION MARKET', 94, 446);
      g.setLineDash([14, 13]); g.beginPath(); g.moveTo(612, 0); g.lineTo(612, 520); g.stroke();
      g.translate(762, 260); g.rotate(-Math.PI / 2);
      g.fillStyle = red; g.font = 'bold 57px Overpass, sans-serif'; g.textAlign = 'center';
      g.fillText('KEEP IN SHADE', 0, 18, 399);
      return;
    }
    g.fillStyle = red; g.fillRect(719, 53, 161, 149);
    g.fillStyle = '#ffe7a6'; g.font = 'bold 72px Alegreya, serif'; g.fillText('5¢', 764, 149);
    g.strokeStyle = '#273c55a1'; g.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(535, 83 + i * 25);
      g.stroke(new Path2D('M0 0 Q60 -21 120 0 T240 0 T360 0')); g.restore();
    }
    g.fillStyle = ink; g.font = 'italic bold 103px Alegreya, serif';
    g.fillText('To the postman', 85, 275);
    g.font = 'italic 75px Alegreya, serif'; g.fillText('Union Market', 171, 370);
    g.fillStyle = red; g.font = 'bold 42px Overpass, sans-serif'; g.fillText('RE · CASE 37', 609, 453);
  });
  group.add(paper);
  return closeup(group, true, (_, lift) => {
    group.position.y = -0.8 * (1 - lift);
    group.rotation.z = tag ? 0.05 : -0.035;
  });
}

/** One trip to the staff room. Clancy only wants the paper. */
export function pocketFares() {
  const group = new THREE.Group();
  const fares = printedFace('pocket-fares', new THREE.PlaneGeometry(3.85, 2.12), 1155, 636, g => {
    for (const used of [true, false]) {
      g.save();
      g.translate(347, used ? 166 : 466);
      g.rotate(used ? -0.076 : 0.034);
      g.fillStyle = used ? '#dba65d' : '#ffd04b';
      g.fillRect(-320, -127, 640, 254);
      g.fillStyle = g.strokeStyle = '#813324';
      g.lineWidth = 7;
      g.strokeRect(-300, -109, 600, 218);
      for (const x of [-207, 207]) g.fillRect(x - 7, -109, 14, 218);
      g.textAlign = 'center';
      g.font = 'bold 48px Overpass, sans-serif';
      g.fillText('FIRST STATION', 0, -38, 353);
      g.fillRect(-174, -19, 348, 6);
      g.font = 'bold 78px Alegreya, serif';
      g.fillText('ONE RIDE', 0, 64, 350);
      g.globalCompositeOperation = 'destination-out';
      for (let y = -126; y <= 126; y += 36) for (const x of [-320, 320]) {
        g.beginPath(); g.arc(x, y, 10, 0, 2 * Math.PI); g.fill();
      }
      if (used) for (const [x, y] of [[-255, -47], [-250, 43], [250, 11]] as const) {
        g.beginPath(); g.arc(x, y, 33, 0, 2 * Math.PI); g.fill();
      }
      g.restore();
    }
    g.translate(909, 318); g.rotate(0.133);
    g.fillStyle = '#f7ebce'; g.fillRect(-189, -225, 378, 450);
    g.fillStyle = '#d7bd93'; g.fillRect(-180, -221, 8, 442);
    g.strokeStyle = '#cfa778'; g.lineWidth = 6;
    g.stroke(new Path2D('M-189 -225 L-14 -34 L189 -225 M-189 225 L0 65 L189 225'));
    g.fillStyle = '#a95626'; g.beginPath(); g.arc(0, 9, 159, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e9a950'; g.beginPath(); g.arc(0, 0, 159, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#c47937'; g.lineWidth = 12;
    g.beginPath(); g.arc(0, 0, 131, 0, Math.PI * 2); g.stroke();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if (i * i + j * j > 5) continue;
      g.fillStyle = '#ffd683'; g.beginPath(); g.arc(i * 46, j * 46 + 5, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#9d4c1c'; g.beginPath(); g.arc(i * 46, j * 46, 9, 0, Math.PI * 2); g.fill();
    }
  });
  fares.material.alphaTest = 0.5;
  group.add(fares);
  return closeup(group, false, () => {});
}

export function punchTicket(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const dog = cast.get('foe-0')?.actor;
  const ticket = dog?.root.getObjectByName('fetch-ticket');
  if (!dog || !ticket) return;
  const reset = dog.takeMark(23, 8.23, 0.14, {});
  const rest = ticket.position.clone(), visible = ticket.visible;
  const hole = cyl(ticket, 0.078, 0.078, 0.01, 0.42, 0.05, 0, mat('#381e25'));
  const dot = cyl(set, 0.078, 0.078, 0.012, 0, 0, 0, glow('#ffce35', 0.77));
  dot.name = 'ticket-punch';
  dot.visible = hole.visible = false;
  const drop = new THREE.Vector3();
  ticket.visible = true;
  at.set(23, 0.85, 8.76);
  let elapsed = 0;
  return closeUp(cast, [dog], {
    framing: frame(4.6, 3.65),
    tick(dt, still) {
      elapsed = still ? 1 : elapsed + dt;
      const catchTicket = THREE.MathUtils.smoothstep(elapsed, 0, 0.55);
      ticket.position.z = rest.z + 1.25 * (1 - catchTicket);
      ticket.position.y = rest.y + 0.55 * (1 - catchTicket);
      if (catchTicket === 1 && !dot.visible) {
        dot.visible = hole.visible = true;
        set.worldToLocal(hole.getWorldPosition(drop));
      }
      if (dot.visible) {
        const fall = Math.min(1, (elapsed - 0.55) / 0.4);
        dot.position.set(drop.x + 0.17 * fall, THREE.MathUtils.lerp(drop.y, 0.027, fall * fall), drop.z + 0.38 * fall);
        dot.rotation.x = Math.PI * 2 * fall;
      }
    },
    dispose() {
      for (const scrap of [hole, dot]) { scrap.removeFromParent(); release(scrap); }
      ticket.position.copy(rest);
      ticket.visible = visible;
      reset();
    },
  });
}

function dogLead() {
  const { cord, panel, finish } = swatch('clancy-lead');
  const blue = '#2f89cb', brass = '#ffba3b';
  cord(blue, 0.061, [[-0.46, -0.35, 0], [-0.47, -0.15, 0], [-0.41, 0, 0],
    [0.39, 0, 0], [0.52, -0.13, 0.04], [0.55, -0.29, 0.04]]);
  cord(blue, 0.053, [[0.55, -0.25, 0.04], [0.34, -0.56, 0.18], [0.55, -0.8, 0.06],
    [0.76, -0.56, -0.04], [0.55, -0.25, 0.04]]);
  panel(brass, 0.17, 0.1, 0.14, 0.55, -0.24, 0.04);
  panel(brass, 0.14, 0.18, 0.14, -0.46, -0.36, 0);
  cord(brass, 0.033, [[-0.46, -0.41, 0], [-0.59, -0.61, 0], [-0.47, -0.72, 0], [-0.37, -0.65, 0], [-0.46, -0.41, 0]]);
  return finish();
}

export function clancy(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, returning: boolean) {
  const sylvie = cast.get('extra-sylvie')?.actor, dog = cast.get('foe-0')?.actor;
  const jaw = dog?.root.getObjectByName('fetch-ticket')?.parent, head = jaw?.parent;
  if (!sylvie || !dog || !jaw || !head) return;
  const legs = head.parent!.children.filter(part => part !== head && part.name === 'punch-joint');
  const wait = sylvie.takeMark(21.01, 9.86, 1.38, { 'head.quaternion': e(-0.19, 0.16) });
  const run = dog.takeMark(22.64, 8.31, -0.39, {});
  const stroke = reachWith(sylvie, 'r', new THREE.Vector3(-0.1, -1, 0.79));
  const lead = returning ? dogLead() : undefined;
  if (lead) {
    lead.position.set(0, -0.24, 1.07);
    jaw.add(lead);
  }
  const nose = new THREE.Vector3(), hand = new THREE.Vector3();
  const { smoothstep } = THREE.MathUtils;
  at.set(22.04, 1.12, 9.13);
  let time = 0;
  return closeUp(cast, [sylvie, dog], {
    framing: frame(5.22, 3.93), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : Math.min(time + dt, 2);
      const approach = 1 - smoothstep(time, 0, returning ? 0.81 : 0.48);
      const stride = Math.min(1, approach * 6) * Math.sin(time * 19);
      const jump = Math.sin(Math.PI * smoothstep(time, 0.06, 0.55)) * (returning ? 0 : 0.25);
      dog.root.position.set(22.64 + approach * (returning ? 2.59 : 0.81), 0.067 * Math.abs(stride) + jump, 8.31 - approach * 0.81);
      legs.forEach((leg, i) => { leg.rotation.x = (i === 1 || i === 2 ? 1 : -1) * stride * 0.7; });
      const lift = smoothstep(time, 0.35, 0.85);
      head.rotation.set(-0.26 * lift, -0.12 * lift, (returning ? 0.09 : -0.18) * lift);
      if (lead) lead.rotation.z = -head.rotation.z + 0.18 * stride;
      const pat = returning ? 0 : Math.sin(11 * time) * (1 - smoothstep(time, 1.42, 2)) * 0.09;
      head.localToWorld(nose.set(0.13, 0.16 + pat, 1.09));
      stroke(hand.set(21.42, 0.86, 9.84).lerp(nose, smoothstep(time, returning ? 0.57 : 0.12, returning ? 1.21 : 0.65)));
    },
    dispose() {
      if (lead) { lead.removeFromParent(); release(lead); }
      head.rotation.set(0, 0, 0);
      wait(); run();
    },
  });
}

/** She tries the blocks on, shows the maker, then holds them up by the straps. */
export function fitting(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D,
  beat: 'stamp' | 'fit' | 'keep') {
  const child = cast.get('extra-driver')?.actor, mother = cast.get('extra-sylvie')?.actor;
  if (!child || !mother) return;
  const smith = cast.get('brannoch')?.actor;
  const carry = beat === 'keep';
  const left = mother.takeMark(19.26, 9.44, 1.7, { 'head.quaternion': e(0.02, 0.15) });
  const center = child.takeMark(20.94, 8.91, carry ? 0.16 : 0.6, {
    'head.quaternion': e(carry ? -0.44 : -0.21, beat === 'fit' ? 0.76 : -0.07),
  });
  const right = smith?.takeMark(21.94, 6.96, -0.16, { 'head.quaternion': e(0.21, -0.24) });
  const pair = (['l', 'r'] as const).map((side, i) => {
    const wood = swatch('pedal-block');
    pedalBlock(wood, 0);
    const block = wood.finish();
    if (carry) set.add(block);
    else {
      block.scale.setScalar(1.31);
      block.rotation.x = -2.374;
      block.position.set(0, -0.43, 0.1).applyEuler(block.rotation);
      child.root.getObjectByName('foot' + side)!.add(block);
    }
    const s = i === 0 ? -1 : 1;
    const thigh = turn(child, 'upperleg' + side, e(2.89, 0, 0.07 * s), e(1.46, 0, 0.12 * s));
    const calf = turn(child, 'lowerleg' + side, e(0.27), e(1.72));
    const arm = turn(child, 'upperarm' + side, e(2.55, 0, 0.51 * s), e(2.08, 0, 0.95 * s));
    return { block, thigh, calf, arm };
  });
  const raise = reachWith(child, 'r', new THREE.Vector3(-1, -1, 0.4)), hand = new THREE.Vector3();
  at.set(smith ? 20.54 : 20.06, 1.04, 8.69);
  let elapsed = 0;
  return closeUp(cast, smith ? [mother, child, smith] : [mother, child], {
    framing: frame(smith ? 5.75 : 4.2, 3.84), nameSide: 'above',
    tick(dt, still) {
      elapsed = still ? 2 : Math.min(2, elapsed + dt);
      if (carry) {
        raise(hand.set(20.49, 0.79 + 0.54 * THREE.MathUtils.smoothstep(elapsed, 0.04, 0.67), 9.43));
        child.grip('main')!.getWorldPosition(hand);
        pair.forEach(({ block }, i) => {
          const offset = i ? 0.123 : -0.123;
          block.position.set(hand.x + offset, hand.y - 0.37, hand.z - offset);
          block.rotation.y = Math.PI / 4;
        });
        return;
      }
      child.root.position.y = 0.27;
      const steps = beat === 'fit' ? 0 : elapsed < 0.84 ? elapsed / 0.42 : Math.min(6, 2 + (elapsed - 0.84) / 0.18);
      const phase = Math.sin(steps * Math.PI);
      pair.forEach(({ thigh, calf, arm }, i) => {
        const lift = Math.max(0, phase * (i ? -1 : 1));
        thigh(lift); calf(lift); arm(beat === 'fit' ? 0 : 1 - lift);
      });
    },
    dispose() {
      for (const { block } of pair) { block.removeFromParent(); release(block); }
      left(); center(); right?.();
    },
  });
}

export function matchingHands(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const older = cast.get('extra-sylvie')?.actor, younger = cast.get('extra-driver')?.actor;
  if (!older || !younger) return;
  const pair = [older, younger].map((actor, i) => {
    const { x, z } = actor.root.position, scale = actor.look.scale;
    const yaw = i ? 0.06 : 1.45;
    const reset = actor.takeMark(x, z, yaw, { 'head.quaternion': e(i ? -0.27 : -0.12, i ? -0.2 : 0.26) });
    const left = reachWith(actor, 'l', new THREE.Vector3(1, -1, -1));
    const right = reachWith(actor, 'r', new THREE.Vector3(-1, -1, 1));
    const hand = actor.grip('off')!, target = new THREE.Vector3();
    return {
      reset,
      rub(time: number, still: boolean) {
        const lift = THREE.MathUtils.smoothstep(time, 0, 0.55);
        const forward = (0.35 + 0.34 * lift) * scale;
        left(target.set(x + Math.sin(yaw) * forward, (0.64 + 0.52 * lift) * scale, z + Math.cos(yaw) * forward));
        hand.getWorldPosition(target);
        target.y += 0.09 * scale;
        target.x += (still ? 0 : Math.sin(time * 9) * 0.085) * scale;
        right(target);
      },
    };
  });
  at.set(20.24, 1.05, 8.32);
  let elapsed = 0;
  return closeUp(cast, [older, younger], {
    framing: frame(5.04, 3.53),
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      pair[1]!.rub(elapsed, still);
      pair[0]!.rub(Math.max(0, elapsed - 0.51), still);
    },
    dispose() { for (const player of pair) player.reset(); },
  });
}

export function transferSlip() {
  const g = new THREE.Group(), yellow = glow('#ffcd38', 0.83), ink = mat('#8b342a');
  g.name = 'fetch-ticket';
  box(g, 1.06, 0.045, 0.56, 0, 0, 0, yellow);
  for (const x of [-0.31, 0.31]) box(g, 0.05, 0.07, 0.55, x, -0.01, 0, ink);
  for (const z of [-0.1, 0.07]) box(g, 0.37, 0.07, 0.08, 0, -0.01, z, ink);
  return batchSolids(g, [ink]);
}

export function tools() {
  const g = new THREE.Group(), red = mat('#b13924'), steel = mat('#b5ae9f'), rubber = mat('#302639');
  for (const x of [-1.28, 1.28]) for (const z of [-0.53, 0.53]) {
    cyl(g, 0.22, 0.22, 0.19, x, 0.13, z, rubber, 9).rotation.x = Math.PI / 2;
  }
  box(g, 3.28, 1.17, 1.55, 0, 0.37, 0, red);
  box(g, 3.42, 0.12, 1.62, 0, 1.54, 0, steel);
  for (let i = 0; i < 3; i++) {
    box(g, 3.05, 0.06, 0.09, 0, 0.62 + i * 0.33, 0.79, rubber);
    box(g, 1.35, 0.065, 0.12, 0, 0.68 + i * 0.33, 0.8, steel);
  }
  box(g, 1.3, 0.1, 0.21, 0.47, 1.67, -0.15, rubber).rotation.y = 0.4;
  box(g, 0.39, 0.28, 0.69, -0.17, 1.66, 0.11, steel).rotation.y = 0.4;
  cyl(g, 0.21, 0.19, 0.55, -1.2, 1.66, -0.31, red);
  return batchSolids(g, [red, steel, rubber]);
}

/** A ticket punch with four jointed arms. Opposite feet lift together. */
export function punchDog(tint: string): Beast {
  const root = new THREE.Group(), frame = new THREE.Group(), head = new THREE.Group(), jaw = new THREE.Group();
  root.name = 'ticket-hound';
  root.add(frame);
  const shell = mat(tint), iron = mat('#273141'), brass = mat('#e2aa45'), white = mat('#e8dfc7');
  const eye = glow('#ff4f1e', 1.5);
  box(frame, 1.22, 0.73, 1.63, 0, 0.69, -0.18, shell);
  box(frame, 1.26, 0.11, 1.67, 0, 1.17, -0.18, brass);
  for (let i = 0; i < 4; i++) box(frame, 0.75, 0.09, 0.12, 0, 1.39, -0.79 + i * 0.23, iron);
  const legs: THREE.Group[] = [];
  for (const x of [-0.62, 0.62]) for (const z of [-0.69, 0.46]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.89, z);
    frame.add(leg);
    legs.push(leg);
    cyl(leg, 0.24, 0.24, 0.22, 0, -0.11, 0, brass, 9).rotation.z = Math.PI / 2;
    box(leg, 0.28, 0.61, 0.28, 0, -0.53, -0.14, iron).rotation.x = 0.46;
    box(leg, 0.22, 0.37, 0.23, 0, -0.77, -0.19, white);
    box(leg, 0.38, 0.17, 0.55, 0, -0.89, -0.09, iron);
  }
  frame.add(head);
  head.position.set(0, 1.17, 0.61);
  box(head, 1.09, 0.74, 0.94, 0, 0, 0, shell);
  for (const side of [-1, 1]) {
    box(head, 0.29, 0.46, 0.2, side * 0.36, 0.62, -0.2, brass).rotation.x = -0.36;
    box(head, 0.26, 0.14, 0.1, side * 0.3, 0.36, 0.47, eye);
    cyl(head, 0.059, 0.059, 0.31, side * 0.21, -0.29, 0.98, white);
  }
  box(head, 0.86, 0.24, 0.77, 0, -0.04, 0.77, iron);
  head.add(jaw);
  box(jaw, 0.77, 0.14, 0.88, 0, -0.54, 0.74, brass);
  for (const part of [...legs, head, jaw, frame]) {
    part.name = 'punch-joint';
    batchSolids(part, [shell, brass, iron, white]);
  }
  const slip = transferSlip();
  slip.position.set(0, -0.32, 1.34);
  slip.rotation.y = 0.3;
  slip.visible = false;
  jaw.add(slip);
  return { root, reach: 1.59, tick(time, mood, since) {
    const down = mood === 'dead' || mood === 'prone', phase = time * 13;
    const stride = mood === 'walk' ? 1 : 0;
    const bite = mood === 'attack' ? Math.sin(Math.min(1, since / 0.48) * Math.PI) : 0;
    const fold = down ? Math.min(1, since * 3.6) : 0;
    for (const [i, leg] of legs.entries()) {
      const step = stride * (i === 1 || i === 2 ? 1 : -1);
      leg.rotation.x = step * Math.sin(phase) * 0.66 + fold * 1.2;
      leg.position.y = 0.89 + Math.max(0, step * Math.cos(phase)) * 0.17;
    }
    frame.position.y = Math.abs(stride * Math.cos(phase)) * 0.05 - fold * 0.58 + bite * 0.24;
    frame.rotation.x = bite * 0.3;
    frame.rotation.z = mood === 'hurt' ? Math.sin(since * 26) * Math.max(0, 0.35 - since) : 0;
    head.rotation.y = mood === 'idle' ? 0.28 * Math.sin(time * 1.9) : 0;
    jaw.rotation.x = (mood === 'idle' ? 0.06 * Math.sin(time * 3) : 0) - bite * 0.26;
    eye.emissiveIntensity = down ? 0 : 1.32 + bite;
  } };
}

/** One return wire from each car. The thirtieth can be switched in after a failed brake test. */
export function checkBoard() {
  const g = new THREE.Group(), frame = mat('#25303a'), enamel = mat('#185249'), trim = mat('#c28839');
  const lamp = glow('#34f585', 0.83);
  const bank = new THREE.Group();
  bank.name = 'brake-bank';
  for (const x of [-2.98, 2.98]) {
    box(g, 0.46, 1.92, 0.54, x, 0, 0, frame);
    box(g, 1.05, 0.18, 1.03, x, 0, 0, trim);
    box(g, 0.58, 0.3, 0.6, x, 0.49, 0, trim);
  }
  box(g, 7.73, 3.32, 0.73, 0, 1.35, 0, frame);
  box(g, 7.9, 0.21, 1.13, 0, 4.68, 0, enamel);
  box(g, 7.46, 3.08, 0.12, 0, 1.46, 0.39, trim);
  box(g, 7.26, 2.95, 0.12, 0, 1.53, 0.46, enamel);
  box(g, 6.98, 0.83, 0.09, 0, 3.56, 0.55, sign([{ text: 'LOW FELL     /     BRAKE TEST', size: 39 }], 6.98, 0.83, '#142729'));
  const home = box(g, 7, 0.86, 0.09, 0, 3.55, 0.63, sign([{ text: 'FIRST STATION    /    RELIEF', size: 39 }], 7, 0.86, '#142729'));
  home.name = 'home-board';
  home.visible = false;
  for (let i = 0; i < 30; i++) {
    const x = (i % 10 - 4.5) * 0.692, y = 3.22 - Math.floor(i / 10) * 0.59;
    cyl(g, 0.26, 0.26, 0.12, x, y, 0.62, frame, 10).rotation.x = Math.PI / 2;
    const bulb = cyl(i === 29 ? g : bank, 0.17, 0.19, 0.09, x, y, 0.74, lamp, 10);
    bulb.rotation.x = Math.PI / 2;
    if (i === 29) { bulb.name = 'last-brake'; bulb.visible = false; }
  }
  g.add(batchSolids(bank));
  return batchSolids(g, [frame, enamel, trim]);
}
