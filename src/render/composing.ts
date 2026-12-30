import * as THREE from 'three';
import { release } from './assets';
import { closeUp, frame, type Performer } from './performance';
import { swatch } from './wardrobe';
import { batchSolids, box, cyl, glow, mat, sign } from './solids';

/** A flatbed press with a driven platen, ink rollers and a red stop flag. */
export function letterpress() {
  const g = new THREE.Group(), wheel = new THREE.Group(), platen = new THREE.Group(), stopped = new THREE.Group();
  const enamel = mat('#23605b'), dark = mat('#172637'), brass = mat('#d3a14f'), trim = mat('#64a492');
  const page = mat('#f4e5c1'), blue = mat('#5aaddf'), ink = mat('#262049'), vermilion = mat('#b32822');
  const palette = [enamel, dark, brass, trim, page, blue, ink, vermilion];
  box(g, 10.8, 0.36, 4.62, 0, 0, 0, dark);
  box(g, 10.52, 0.85, 4.2, 0, 0.36, 0, enamel);
  box(g, 10.66, 0.14, 4.39, 0, 1.21, 0, brass);
  box(g, 9.32, 0.2, 4.06, 0, 1.35, 0, dark);
  for (const side of [-1, 1]) {
    box(g, 0.74, 3.64, 2.65, side * 2.82, 1.53, -0.52, enamel);
    box(g, 0.3, 2.98, 0.29, side * 2.82, 1.58, 0.83, trim);
    box(g, 0.98, 0.44, 3.24, side * 2.82, 4.63, -0.56, brass);
    for (const x of [0.75, 1.55, 2.34, 3.15, 3.95, 4.75]) {
      box(g, 0.51, 0.17, 0.05, x * side, 0.7, 2.11, dark);
    }
  }
  box(g, 6.68, 0.92, 3.12, 0, 5.07, -0.56, enamel);
  box(g, 6.83, 0.18, 3.28, 0, 5.94, -0.56, trim);
  box(g, 4.24, 0.74, 0.14, 0, 5.15, 1.04, sign([{ text: 'FIRST STATION', size: 53 }], 4.24, 0.74, '#112634'));
  for (const z of [-1.38, -0.43]) {
    cyl(g, 0.43, 0.43, 4.68, 0, 4.18 - 2.34, z, z < -1 ? ink : blue, 20).rotation.z = Math.PI / 2;
  }
  box(g, 4.03, 0.14, 3.84, 0, 1.56, 0.21, blue);
  box(g, 3.95, 0.04, 3.66, 0, 1.7, 0.26, page);
  for (let i = 0; i < 6; i++) box(g, i % 3 ? 2.4 : 1.15, 0.018, 0.06, -0.27, 1.74, 1.06 + i * 0.17, ink);
  wheel.name = 'press-wheel';
  wheel.position.set(4.03, 3.58, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.87, 0.185, 8, 32), brass);
  rim.rotation.y = Math.PI / 2;
  rim.castShadow = rim.receiveShadow = true;
  wheel.add(rim);
  for (let i = 0; i < 4; i++) box(wheel, 0.21, 3.74, 0.16, 0, -1.87, 0, trim).rotation.x = i * Math.PI / 4;
  cyl(wheel, 0.46, 0.46, 1.95, -0.16, -0.975, 0, dark).rotation.z = Math.PI / 2;
  cyl(wheel, 0.21, 0.21, 0.42, 0.67, -0.21, 0, brass, 8).rotation.z = Math.PI / 2;
  cyl(wheel, 0.2, 0.2, 0.49, 0.31, 1.54, 0, vermilion).rotation.z = Math.PI / 2;
  platen.name = 'press-head';
  box(platen, 4.49, 0.53, 2.88, 0, 1.78, -0.34, dark);
  box(platen, 4.64, 0.15, 3, 0, 2.31, -0.34, vermilion);
  for (const x of [-1.6, 1.6]) cyl(platen, 0.23, 0.23, 2.68, x, 2.46, 0.58, brass, 12);
  stopped.name = 'press-stopped';
  stopped.visible = false;
  box(stopped, 3.12, 1.08, 0.15, 0, 3.06, 1.42, sign([{ text: 'STOPPED', size: 87 }], 3.12, 1.08, '#8b161c'));
  for (const x of [-1.74, 1.74]) cyl(stopped, 0.14, 0.14, 0.24, x, 3.47, 1.46, glow('#ff4627')).rotation.x = Math.PI / 2;
  for (const y of [1.59, 2.17, 2.75]) {
    box(g, 1.51, 0.54, 2.27, -4.13, y, -0.39, y < 2 ? blue : page);
    box(g, 0.22, 0.56, 2.3, -4.13, y, -0.39, vermilion);
  }
  g.add(wheel, platen, stopped);
  for (const part of [wheel, platen, g]) batchSolids(part, palette);
  return g;
}

export function drivePress(g: THREE.Object3D) {
  const wheel = g.getObjectByName('press-wheel')!, head = g.getObjectByName('press-head')!, stop = g.getObjectByName('press-stopped')!;
  return (dt: number, still: boolean) => {
    if (stop.visible || !wheel.visible) return;
    if (!still) wheel.rotation.x += dt * 3.2;
    head.position.y = 0.49 * (1 + Math.cos(wheel.rotation.x));
  };
}

// Build the two parts only when the party spoils the ink. The break persists
// behind the cast after the close-up, including on a reload mid-conversation.
export function crackWheel(set: THREE.Object3D, broken: boolean) {
  const wheel = set.getObjectByName('press-wheel');
  if (!wheel?.parent) return;
  wheel.visible = !broken;
  const old = set.getObjectByName('press-cracked');
  if (old) { old.visible = broken; return; }
  if (!broken) return;
  const hub = swatch('press-cracked'), loose = swatch('loose-rim');
  const bronze = '#d3a14f', green = '#64a492', black = '#172637';
  const cut = Math.PI * 0.875;
  for (let i = 0; i < 8; i++) {
    const theta = i * Math.PI / 4, part = i === 4 || i === 5 ? loose : hub;
    part.panel(green, 0.21, 1.58, 0.16, 0, 1.08 * Math.sin(theta), -1.08 * Math.cos(theta)).rotation.x = theta - Math.PI / 2;
  }
  hub.round(black, 0.46, 0.46, 1.95, -0.16, 0, 0).rotation.z = Math.PI / 2;
  hub.round(bronze, 0.21, 0.21, 0.42, 0.67, 0, 0).rotation.z = Math.PI / 2;
  hub.round('#b32822', 0.2, 0.2, 0.49, 0.31, 1.54, 0).rotation.z = Math.PI / 2;
  const base = hub.finish(), fragment = loose.finish();
  for (const part of [base, fragment]) {
    const span = part === base ? 1.5 : 0.5;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.87, 0.185, 8, 16 * span, Math.PI * span), mat(bronze));
    rim.rotation.set(0, Math.PI / 2, part === base ? cut + Math.PI / 2 : cut);
    rim.castShadow = rim.receiveShadow = true;
    part.add(rim);
  }
  base.position.copy(wheel.position);
  base.add(fragment);
  wheel.parent.add(base);
  shear(fragment, 1);
}

function shear(fragment: THREE.Object3D, t: number) {
  fragment.position.set(0.41 * t, -0.57 * t * t, 0.64 * t);
  fragment.rotation.set(-0.27 * t, -0.31 * t, 0.24 * t);
}

export function lastTurn(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const hub = set.getObjectByName('press-cracked'), loose = hub?.getObjectByName('loose-rim');
  if (!hub || !loose) return;
  hub.getWorldPosition(at);
  at.y -= 0.28;
  let elapsed = 0;
  return closeUp(cast, [], {
    framing: frame(5.84, 5.68), featured: hub.parent ?? undefined,
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      hub.rotation.x = -1.46 * (1 - THREE.MathUtils.smoothstep(elapsed, 0, 0.45));
      shear(loose, THREE.MathUtils.smoothstep(elapsed, 0.39, 0.74));
    },
    dispose() { hub.rotation.x = 0; shear(loose, 1); },
  });
}

/** Open type cases. The empty brass compartment is where the names used to be. */
export function typeCase(variant: number) {
  const g = new THREE.Group(), wood = mat('#7a4636'), edge = mat('#ba7850'), inside = mat('#3e2730');
  const lead = mat('#b8a9a2'), brass = mat('#e1ac53'), paper = mat('#88bedd');
  box(g, 3.79, 1.27, 1.67, 0, 0, 0, wood);
  for (const y of [0.16, 0.51, 0.86]) {
    box(g, 3.55, 0.26, 0.07, 0, y, 0.85, edge);
    for (const x of [-1, 1]) box(g, 0.39, 0.1, 0.14, x, y + 0.08, 0.94, brass);
  }
  box(g, 3.93, 0.14, 1.8, 0, 1.27, 0, inside);
  for (let i = 0; i < 9; i++) box(g, 0.06, 0.19, 1.8, (i - 4) * 0.48, 1.36, 0, edge);
  for (let i = 0; i < 5; i++) box(g, 3.93, 0.19, 0.06, 0, 1.36, (i - 2) * 0.43, edge);
  for (let i = 0; i < 32; i++) {
    if ((i + variant) % 7 === 1) continue;
    box(g, 0.33, 0.104 + 0.038 * (i % 3), 0.29, (i % 8 - 3.5) * 0.48, 1.41, (Math.floor(i / 8) - 1.5) * 0.43, i % 5 ? lead : brass);
  }
  if (variant % 2) box(g, 1.11, 0.058, 1.48, 0.97, 1.62, 0, paper).rotation.y = -0.27;
  return batchSolids(g, [wood, edge, inside, lead, brass, paper]);
}

/** The chain and its watchful puddle only stand between the party and the press on arrival. */
export function inkGate() {
  const gate = new THREE.Group(), eyes = new THREE.Group();
  gate.name = 'ink-gate';
  gate.visible = false;
  const iron = mat('#28344d'), brass = mat('#cf9347'), enamel = mat('#a23a31'), blue = glow('#55caff', 1.45);
  const x = 15.56;
  for (const z of [12.16, 17.56]) {
    cyl(gate, 0.28, 0.45, 0.18, x, 0, z, iron);
    cyl(gate, 0.14, 0.16, 1.25, x, 0.17, z, brass);
    cyl(gate, 0.22, 0.22, 0.22, x, 1.4, z, iron);
  }
  for (let i = 1; i < 22; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 5, 8), brass);
    link.position.set(x, 1.26 - 0.57 * Math.sin(i * Math.PI / 22), 12.16 + i * 5.4 / 22);
    link.rotation.y = Math.PI / 2;
    link.rotation.x = i % 2 ? 0 : 1.25;
    link.scale.x = 1.47;
    gate.add(link);
  }
  box(gate, 1.5, 0.96, 0.6, x, 1.01, 12.16, enamel);
  box(gate, 1.26, 0.21, 0.14, x, 1.47, 12.48, iron);
  box(gate, 1.29, 0.075, 0.26, x, 1.39, 12.53, brass);
  eyes.name = 'ink-eyes';
  // The irises emit light. Keep their material off the dark pupils.
  const irises = new THREE.Group();
  for (const [a, b] of [[17, 11.1], [18.9, 11.3], [17.8, 13.2], [20.44, 12.56], [19, 14.9], [20.57, 15.32]] as const) {
    for (const offset of [-0.26, 0.26]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 9, 6), blue);
      eye.position.set(a + offset, 0.08, b);
      irises.add(eye);
      cyl(eyes, 0.08, 0.08, 0.12, a + offset - 0.054, 0.15, b + 0.03, iron, 6);
    }
  }
  gate.add(eyes);
  batchSolids(eyes, [iron]);
  eyes.add(batchSolids(irises, [blue]));
  batchSolids(gate, [iron, brass, enamel]);
  return { gate, tick(t: number) {
    if (gate.visible) eyes.scale.y = Math.max(0.02, Math.min(1, 14 * (1 + Math.sin(t * 2.2))));
  } };
}

/** Feed the blue copy through the same slot that stood beside the chain. */
export function returnProof(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D) {
  const gate = set.getObjectByName('ink-gate');
  if (!gate) return;
  const eyes = gate.getObjectByName('ink-eyes')!;
  const wasVisible = gate.visible;
  gate.visible = true;
  const sheet = swatch('returned-proof');
  sheet.panel('#96c5ec', 1, 0.035, 0.64, 0, 0, 0.32);
  for (let i = 0; i < 4; i++) sheet.panel('#263c69', i === 1 ? 0.52 : 0.81, 0.018, 0.035, -0.014, 0.02, 0.12 + i * 0.13);
  const paper = sheet.finish(), pulp = swatch('wet-paper');
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    pulp.panel(i % 3 ? '#8bc4e9' : '#446497', 0.26, 0.177, 0.235, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, a).rotation.x = i * 0.7;
  }
  const ball = pulp.finish();
  gate.add(paper, ball);
  at.set(15.56, 1.5, 12.68);
  paper.position.set(15.56, 1.57, 12.52);
  let elapsed = 0;
  return closeUp(cast, [], {
    framing: frame(3.27, 2.7),
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      const feed = THREE.MathUtils.smoothstep(elapsed, 0.1, 0.63);
      paper.scale.z = 1 - feed;
      paper.visible = feed < 1;
      ball.visible = elapsed >= 0.74;
      const spit = THREE.MathUtils.smoothstep(elapsed, 0.74, 1.06);
      ball.position.set(15.56 + 0.27 * spit, 1.57 + 0.13 * spit + 0.2 * Math.sin(Math.PI * spit), 12.37 + 0.28 * spit);
      ball.rotation.x = 3.9 * spit;
      eyes.visible = spit < 1;
    },
    dispose() {
      for (const part of [paper, ball]) { part.removeFromParent(); release(part); }
      eyes.visible = true;
      gate.visible = wasVisible;
    },
  });
}

export function fileStairs() {
  const { panel, round, oval, finish } = swatch('file-stairs');
  const iron = '#193339', brass = '#da9c48', ink = '#251937';
  panel(iron, 16, 9, 0.12, 0, 1, -2.68);
  panel('#201928', 17, 0.3, 11, 0, -2.44, 0);
  for (const side of [-1, 1]) {
    panel('#172733', 5.92, 6, 8, 4.73 * side, -1.66, 0.19);
    for (let j = 0; j < 7; j++) {
      panel('#224444', 0.61, 0.07, 7.97, (2.12 + j * 0.63) * side, 1.34, 0.19);
    }
    panel(iron, 0.27, 0.16, 7.92, 1.74 * side, 1.41, 0.18);
    panel(brass, 0.054, 0.036, 7.93, 1.73 * side, 1.49, 0.18);
  }
  oval('#4f2926', 0.56, 0.015, 0.25, -0.63, 0, -0.06);
  oval('#4f2926', 0.34, 0.015, 0.17, 0.49, -0.36, 0.63);
  for (let i = -4; i < 6; i++) {
    const rise = -Math.max(i, 0) * 0.36;
    panel(i % 2 ? '#804236' : '#884b34', 3.39, 0.39, 0.64, 0, rise - 0.195, i * 0.63);
    panel(brass, 3.35, 0.059, 0.093, 0, rise - 0.025, i * 0.63 + 0.28);
    for (const x of [-1.66, 1.66]) {
      panel('#274e50', 0.14, 2.01, 0.64, x, 0.36, i * 0.63);
      panel(iron, 0.16, 0.17, 0.64, x, rise + 0.12, i * 0.63);
    }
  }
  for (const side of [-1, 1]) {
    const x = 1.25 * side;
    panel(brass, 0.12, 0.13, 3.13, x, 1.13, -0.95);
    panel(brass, 0.12, 0.13, 3.57, x, 0.26, 2.12).rotation.x = 0.52;
    for (const z of [-1.34, 0.58, 1.86]) {
      const y = z < 1 ? 1.13 : 0.4;
      round(iron, 0.061, 0.074, 1.3, x, y - 0.7, z);
      round(brass, 0.095, 0.095, 0.09, x, y - 0.15, z);
    }
  }
  for (const [x, z, r] of [[0.9, 0.06, 0.25], [0.66, -0.08, 0.12], [1, -0.37, 0.055], [0.85, 0.51, 0.18], [0.83, 0.74, 0.07]] as const) {
    oval(ink, r, 0.014, r * 1.21, x, z > 0.31 ? -0.354 : 0.006, z);
  }
  return finish();
}
