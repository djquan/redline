import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { box, glow } from './solids';
import { swatch } from './wardrobe';

type Signal = 'beckon' | 'answer' | 'stairs';

/** Looking through the aligned punches, before the tickets turn over. */
export function threshold(signal: Signal) {
  const model = new THREE.Group();
  const { panel, finish } = swatch('plover-threshold');
  const blue = '#2054a7', light = '#84bdeb', cream = '#fff0bc', gold = '#f1ae45';
  const opening = signal === 'stairs';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const width = i % 2 ? 0.43 : 0.6;
      panel(i % 3 ? '#a75544' : '#8c453b', width, 0.23, 0.35, side * (1.02 + width / 2), i * 0.25 - 0.9, -0.16);
    }
    panel(cream, 0.15, 2.27, 0.34, side * 0.96, 0.09, -0.02);
    panel('#c58f5a', 0.2, 0.23, 0.38, side * 0.96, -0.91, -0.02);
  }
  panel(cream, 2.27, 0.13, 0.42, 0, 1.26, 0);
  panel('#542c38', 2.41, 0.075, 0.48, 0, 1.36, 0);
  panel('#152338', 1.82, 2.26, 0.1, 0, 0.08, -0.21);
  panel('#625055', 2.55, 0.21, 0.89, 0, -1.13, 0.3);
  panel('#cfac86', 2.56, 0.08, 0.93, 0, -1.03, 0.3);
  const leaf = swatch('six-blue-door');
  leaf.panel(blue, 1.74, 2.14, 0.13, 0.87, 0.11, 0);
  for (const x of [0.46, 1.28]) for (const y of [-0.43, 0.7]) {
    leaf.panel(light, 0.69, 0.74, 0.04, x, y, 0.072);
    leaf.panel('#214880', 0.62, 0.67, 0.044, x, y, 0.084);
    leaf.panel(blue, 0.56, 0.61, 0.048, x, y, 0.097);
  }
  leaf.oval(gold, 0.094, 0.094, 0.12, 1.53, 0.145, 0.17);
  leaf.panel(cream, 0.76, 0.69, 0.085, 1.22, -0.585, 0.157);
  leaf.panel('#221d30', 0.65, 0.59, 0.064, 1.22, -0.585, 0.183);
  const door = leaf.finish();
  const number = printedFace('brass-six', new THREE.PlaneGeometry(0.43, 0.4), 144, 134, g => {
    g.fillStyle = '#143469'; g.fillRect(0, 0, 144, 134);
    g.fillStyle = '#ffe398'; g.font = 'bold 118px Georgia, serif'; g.textAlign = 'center'; g.fillText('6', 72, 107);
  });
  number.position.set(0.87, 0.135, 0.15);
  const flap = new THREE.Group();
  flap.name = 'plover-flap';
  flap.position.set(1.22, -0.3, 0.22);
  box(flap, 0.64, 0.58, 0.048, 0, -0.58, 0, glow('#1f5186', 0.4));
  door.add(number, flap);
  door.position.x = -0.87;
  if (!opening) {
    const arm = swatch('sylvie-cuff'), skin = '#ad6946';
    arm.round('#42bb93', 0.151, 0.158, 0.53, 0, 0, -0.04).rotation.x = Math.PI / 2;
    arm.round('#ffe497', 0.16, 0.16, 0.056, 0, 0, 0.212).rotation.x = Math.PI / 2;
    arm.oval(skin, 0.166, 0.096, 0.19, 0, 0, 0.341);
    arm.oval(skin, 0.063, 0.069, 0.14, 0.159, 0.05, 0.372).rotation.y = 0.38;
    for (const x of [-0.122, -0.041, 0.04]) arm.oval(skin, 0.045, 0.049, 0.111, x, 0.073, 0.47).rotation.x = -0.75;
    const hand = arm.finish(), finger = new THREE.Group();
    finger.name = 'beckon';
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 4, 8), glow(skin, 0.21));
    tip.position.y = 0.1;
    finger.position.set(0.118, 0.062, 0.44);
    finger.add(tip);
    hand.add(finger);
    door.add(hand);
    hand.position.set(1.22, -0.77, 0.14);
  }
  const steps: THREE.Mesh[] = [];
  if (opening) {
    for (let i = 0; i < 6; i++) {
      const tread = box(model, 1.27 - 0.14 * i, 0.085, 0.04, 0, -0.86 + 0.22 * i, -0.1, glow('#ffbd54', 0.83));
      tread.name = 'cellar-step-' + i;
      steps.push(tread);
    }
  }
  model.add(finish(), door);
  const finger = door.getObjectByName('beckon');
  let elapsed = 0;
  return closeup(model, true, (_, lift, dt, still) => {
    elapsed = still ? 3 : elapsed + dt;
    model.rotation.set(0.24, opening ? -0.19 : -0.36, 0);
    model.position.x = (0.5 - lift) * 0.15;
    flap.rotation.x = opening ? 0 : -1.54 * lift;
    if (finger) {
      finger.parent!.position.z = 0.36 - 0.95 * (1 - lift);
      const curl = THREE.MathUtils.smoothstep(elapsed, 0.48, 1.14);
      finger.rotation.x = 0.81 - 1.64 * curl;
      finger.rotation.z = -0.29;
      const knock = signal === 'answer' && elapsed < 1.2 ? Math.sin(elapsed * Math.PI / 0.4) ** 4 : 0;
      flap.rotation.x -= 0.34 * knock;
    }
    if (opening) {
      door.rotation.y = -1.63 * lift;
      steps.forEach((step, i) => { step.visible = elapsed > 0.3 + i * 0.16; });
    }
  });
}
