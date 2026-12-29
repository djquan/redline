import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { batchSolids, box, glow, mat } from './solids';

function reel(x: number) {
  const wheel = new THREE.Group();
  wheel.name = x < 0 ? 'bell-feed' : 'bell-take-up';
  wheel.position.set(x, 0.32, 0.28);
  const gold = mat('#edb960'), paper = mat('#ffe6b0');
  for (const [radius, depth, color] of [[0.69, 0, '#172032'], [0.59, 0.03, '#8c4129'], [0.49, 0.05, '#49222a'], [0.21, 0.1, '#e2a151'], [0.1, 0.12, '#261732']] as const) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), mat(color));
    disc.position.z = depth;
    wheel.add(disc);
  }
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3;
    box(wheel, 1.19, 0.084, 0.018, 0, -0.042, 0.07, gold).rotation.z = a;
  }
  box(wheel, 0.15, 0.146, 0.04, 0.49, -0.073, 0.088, paper);
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.635, 0.035, 8, 44), gold));
  return batchSolids(wheel, [gold, paper]);
}

/** The same reels play Sylvie's message and stop when it finds a listener. */
export function bellRecording(beat: 'sylvie-label' | 'sylvie-tape' | 'call-received') {
  const machine = new THREE.Group(), red = mat('#a42435'), black = mat('#201d2e'), brass = mat('#e3a253');
  const done = beat === 'call-received';
  box(machine, 3.82, 3.1, 0.37, 0, -1.55, -0.13, black);
  box(machine, 3.73, 3, 0.16, 0, -1.5, 0.1, red);
  box(machine, 3.47, 1.59, 0.12, 0, -0.46, 0.17, black);
  box(machine, 3.49, 0.68, 0.08, 0, -1.29, 0.18, brass);
  for (const x of [-1.56, 1.56]) {
    box(machine, 0.12, 0.12, 0.04, x, -1.01, 0.25, black);
    box(machine, 0.08, 0.021, 0.04, x, -0.96, 0.29, brass).rotation.z = x * 0.3;
  }
  const label = printedFace('sylvie-label', new THREE.PlaneGeometry(2.82, 0.54), 846, 162, g => {
    g.fillStyle = '#ffeac2'; g.fillRect(0, 0, 846, 162);
    g.fillStyle = '#452235'; g.font = 'bold 73px Overpass, sans-serif'; g.textAlign = 'center';
    g.fillText('SYLVIE BELL, AGE NINE', 423, 111, 800);
  });
  label.position.set(0, -0.95, 0.25);
  label.rotation.z = -0.024;
  const feed = reel(-0.85), takeUp = reel(0.85);
  machine.add(label, feed, takeUp);
  for (const y of [-0.32, 0.92]) box(machine, 1.73, 0.043, 0.027, 0, y, 0.25, mat('#b67349'));
  box(machine, 2.89, 0.42, 0.13, 0, 1.11, 0.21, brass);
  const drum = new THREE.Group();
  drum.position.set(0, 1.32, 0.31);
  for (const received of [true, false]) {
    const stamp = printedFace(received ? 'call-received' : 'on-hold', new THREE.PlaneGeometry(2.66, 0.34), 798, 102, g => {
      g.fillStyle = '#161726'; g.fillRect(0, 0, 798, 102);
      g.fillStyle = received ? '#83ffcc' : '#ffce66'; g.textAlign = 'center'; g.font = 'bold 90px monospace';
      g.fillText(received ? 'CALL RECEIVED' : 'ON HOLD', 399, 81);
    });
    stamp.position.z = received ? 0.01 : -0.01;
    stamp.rotation.x = received ? 0 : Math.PI;
    stamp.visible = done || !received;
    drum.add(stamp);
  }
  machine.add(drum);
  const bulb = glow('#ffb435');
  for (const x of [-1.58, 1.58]) box(machine, 0.17, 0.17, 0.08, x, 1.23, 0.23, bulb);
  batchSolids(machine, [red, black, brass]);
  let angle = 0;
  return closeup(machine, beat !== 'sylvie-tape', (t, lift, dt, still) => {
    machine.position.y = -0.86 * (1 - lift);
    machine.rotation.set(-0.098, -0.11, 0.016);
    const flip = done ? THREE.MathUtils.smoothstep(t, 0.26, 0.73) : 0;
    drum.rotation.x = Math.PI * (1 - flip);
    if (!still) angle -= dt * 2.7 * (1 - flip);
    feed.rotation.z = angle;
    takeUp.rotation.z = angle * 1.14 + 0.65;
    bulb.emissive.set(flip > 0.5 ? '#4bffaf' : '#ffb435');
  });
}
