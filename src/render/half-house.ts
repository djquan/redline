import * as THREE from 'three';
import type { Survey } from '../story/director';
import type { Line } from '../story/plover';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { frame, type Performance } from './performance';
import { drawSurvey } from './survey';
import { swatch } from './wardrobe';

function tap() {
  const { round, cord, oval, finish } = swatch('kitchen-blue');
  const brass = '#df983d';
  cord(brass, 0.081, [[-0.45, 0.93, 0], [0.18, 0.93, 0], [0.33, 0.88, 0], [0.34, 0.72, 0]]);
  round(brass, 0.14, 0.14, 0.24, -0.12, 0.95, 0);
  round(brass, 0.048, 0.048, 0.22, -0.12, 1.13, 0);
  oval('#bc3e2c', 0.25, 0.06, 0.068, -0.12, 1.25, 0);
  round('#fff2ce', 0.064, 0.064, 0.03, -0.12, 1.31, 0);
  for (const x of [-0.37, -0.24]) round('#f8c976', 0.12, 0.12, 0.064, x, 0.93, 0).rotation.z = Math.PI / 2;
  round(brass, 0.087, 0.114, 0.1, 0.34, 0.72, 0);
  round('#a0eaf1', 0.044, 0.032, 0.64, 0.34, 0.35, 0);
  oval('#328caa', 0.49, 0.032, 0.32, 0.33, 0.029, 0.02);
  oval('#79e2df', 0.27, 0.033, 0.19, 0.34, 0.04, 0);
  const g = finish();
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.29, 24), new THREE.MeshBasicMaterial({ color: '#d4f7ff' }));
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.set(0.34, 0.073, 0);
  g.add(ripple);
  return { g, update(t: number) { ripple.scale.setScalar(0.2 + (t * 1.6) % 1); } };
}

function floor() {
  const { panel, round, finish } = swatch('kitchen-green');
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.292;
    panel(i % 2 ? '#994a2e' : '#ac643e', 1.59, 0.08, 0.284, i % 2 * 0.078, 0.086, z);
    for (const x of [-0.63, 0.63]) round('#463344', 0.024, 0.024, 0.018, x, 0.126, z);
    if (Math.abs(i) < 2) panel(i ? '#efb871' : '#ffcd85', 0.96, 0.01, 0.284, 0, 0.128, z);
  }
  for (const x of [-0.39, 0.39]) for (const z of [-0.34, 0.34]) round('#804129', 0.054, 0.054, 0.008, x, 0.133, z);
  const g = finish();
  g.rotation.y = -0.35;
  return { g };
}

function toast() {
  const { panel, oval, finish } = swatch('kitchen-orange');
  panel('#853c14', 0.81, 0.69, 0.13, 0, 0, 0);
  oval('#853c14', 0.49, 0.21, 0.074, 0, 0.28, 0);
  const face = panel('#ffbe5c', 0.69, 0.59, 0.13, 0, 0, 0.066);
  face.name = 'browning';
  oval('#ffbe5c', 0.42, 0.18, 0.074, 0, 0.24, 0.066).name = 'browning';
  const dry = new THREE.Color('#ffe2a0'), burnt = new THREE.Color('#dd8134');
  const bread = face.material as THREE.MeshStandardMaterial;
  for (const x of [-0.2, 0.03, 0.16]) oval('#c36724', 0.033, 0.037, 0.014, x, 0.08 - x, 0.14);
  const g = finish();
  g.rotation.set(-0.3, 0, -0.16);
  const wisps = [-0.17, 0.07, 0.24].map(x => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 5),
      new THREE.MeshBasicMaterial({ color: '#fff2cc', transparent: true, depthWrite: false }));
    puff.position.x = x;
    g.add(puff);
    return puff;
  });
  return { g, update(t: number) {
    bread.color.lerpColors(dry, burnt, THREE.MathUtils.smoothstep(t, 0, 2.8));
    g.position.y = 0.63 + Math.sin(t * 2) * 0.042;
    wisps.forEach((puff, i) => {
      const rise = (t * 0.74 + i / 3) % 1;
      puff.position.y = 0.46 + rise * 0.65;
      puff.material.opacity = 0.89 * (1 - rise);
      puff.scale.setScalar(0.61 + rise);
    });
  } };
}

function goodCoat() {
  const { panel, round, finish } = swatch('kitchen-silver');
  const wool = '#475378';
  round('#74432c', 0.06, 0.06, 0.24, 0, 1.57, 0).rotation.x = Math.PI / 2;
  round('#e6ad51', 0.086, 0.086, 0.04, 0, 1.57, 0.13).rotation.x = Math.PI / 2;
  panel(wool, 0.74, 1.14, 0.27, 0, 0.84, 0);
  for (const side of [-1, 1]) {
    panel(wool, 0.22, 0.85, 0.24, side * 0.47, 0.96, 0, side * 0.2);
    panel('#7186a4', 0.17, 0.49, 0.09, side * 0.133, 1.27, 0.143, side * 0.54);
    panel('#223049', 0.23, 0.054, 0.063, side * 0.218, 0.6, 0.14, side * 0.12);
  }
  for (const y of [0.52, 0.73, 0.94]) round('#fdd47b', 0.036, 0.036, 0.035, 0, y, 0.157).rotation.x = Math.PI / 2;
  panel('#ffeaca', 0.14, 0.074, 0.05, 0.261, 1.04, 0.15, 0.23);
  const g = finish();
  return { g, update(t: number) { g.rotation.y = -0.25 + Math.sin(t * 1.3) * 0.12; } };
}

const fragments: Record<Line, () => { g: THREE.Group; update?(t: number): void }> = {
  blue: tap, green: floor, orange: toast, silver: goodCoat,
};

export function halfHouse(lines: Line[], raised: boolean, at: THREE.Vector3, set: THREE.Object3D): Performance {
  const piece = new THREE.Group();
  piece.position.copy(at).setY(0);
  piece.rotation.y = Math.PI / 4;
  const parts = lines.map((line, i) => {
    const part = fragments[line]();
    part.g.position.x = i ? 1.31 : -1.31;
    piece.add(part.g);
    return part;
  });
  const scrap = printedFace('kitchen-scrap', new THREE.PlaneGeometry(0.84, 0.9), 210, 225, g => {
    g.fillStyle = '#fff0bc'; g.fillRect(0, 0, 210, 225);
    g.strokeStyle = '#35436a'; g.lineWidth = 5; g.strokeRect(9, 10, 192, 207);
    g.fillStyle = '#205698'; g.font = 'bold 64px serif'; g.fillText('№ 6', 31, 80);
    g.strokeRect(28, 92, 154, 86);
    g.beginPath(); g.moveTo(116, 92); g.lineTo(116, 125); g.lineTo(182, 125); g.stroke();
    g.fillStyle = '#ac3026'; g.fillRect(26, 109, 8, 54);
  });
  scrap.rotation.set(-0.44, 0, 0.12);
  piece.add(scrap);
  set.add(piece);
  at.y = 0.76;
  let t = raised ? 2.8 : 0;
  return {
    framing: frame(4.86, 2.85),
    tick(dt, still) {
      t = still ? 2.8 : t + dt;
      const lift = raised ? 1 : THREE.MathUtils.smoothstep(t, 0.18, 0.7);
      scrap.position.set(0, -0.35 + 0.56 * lift, 0.46);
      for (const part of parts) part.update?.(t);
    },
    dispose() { piece.removeFromParent(); release(piece); },
  };
}

/** The drawing comes up first. Leave the small print folded under until the
 * party discovers what the railway needs this particular house for. */
export function purchaseOrder(choice: Survey, reading: boolean) {
  const hold = new THREE.Group();
  const page = printedFace('survey-' + choice, new THREE.PlaneGeometry(3.68, 2.54), 920, 635, g => drawSurvey(g, choice));
  hold.add(page);
  const fold = printedFace('survey-fold', new THREE.PlaneGeometry(3.68, 0.53), 920, 132, g => {
    g.fillStyle = '#d8c696'; g.fillRect(0, 0, 920, 132);
    g.fillStyle = '#ad9367'; g.fillRect(0, 0, 920, 6);
  });
  fold.position.set(0, -1.005, 0.012);
  hold.add(fold);
  const answer = new THREE.Group();
  let trace: ((progress: number) => void) | undefined;
  if (choice === 'write') {
    const stain = printedFace('coffee-ring', new THREE.PlaneGeometry(1.49, 1.49), 360, 360, g => {
      g.fillStyle = '#aa602337'; g.strokeStyle = '#803910b0'; g.lineWidth = 12;
      g.beginPath(); g.ellipse(180, 180, 151, 143, 0, 0, 2 * Math.PI); g.stroke(); g.fill();
      g.beginPath(); g.ellipse(173, 176, 143, 142, 0, 1.8, Math.PI * 2.09); g.lineWidth = 4; g.stroke();
      for (const [x, y, r] of [[36, 288, 13], [67, 306, 6], [325, 68, 8]] as const) {
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    });
    stain.material.transparent = true;
    // Let the ring soak through before the reply appears, without redrawing the texture.
    const heart = new THREE.CurvePath<THREE.Vector3>();
    const tip = new THREE.Vector3(0.02, -0.34, 0), dip = new THREE.Vector3(0, 0.15, 0);
    heart.add(new THREE.CubicBezierCurve3(tip, new THREE.Vector3(-0.62, 0.21, 0), new THREE.Vector3(-0.26, 0.48, 0), dip));
    heart.add(new THREE.CubicBezierCurve3(dip, new THREE.Vector3(0.27, 0.58, 0), new THREE.Vector3(0.64, 0.08, 0), tip));
    const stroke = new THREE.Mesh(new THREE.TubeGeometry(heart, 48, 0.034, 6), new THREE.MeshBasicMaterial({ color: '#833c22' }));
    stroke.name = 'coffee-heart';
    stroke.position.z = 0.04;
    answer.add(stain, stroke);
    answer.position.set(0.89, 0.045, 0.03);
    trace = progress => {
      stain.material.opacity = THREE.MathUtils.smoothstep(progress, 0, 0.38);
      const drawn = THREE.MathUtils.smoothstep(progress, 0.33, 1);
      const { radialSegments, tubularSegments } = stroke.geometry.parameters;
      stroke.geometry.setDrawRange(0, 6 * radialSegments * Math.round(tubularSegments * drawn));
    };
  } else if (choice === 'pip') {
    const { panel, cord, finish } = swatch('sylvie-key');
    const gold = '#ffbd46';
    cord(gold, 0.061, Array.from({ length: 21 }, (_, i) => [-0.68 + Math.cos(i * Math.PI / 10) * 0.27, Math.sin(i * Math.PI / 10) * 0.27, 0]));
    panel(gold, 1.45, 0.113, 0.12, 0.27, 0, 0);
    for (const x of [-0.28, 0.44]) panel('#ffc954', 0.083, 0.21, 0.16, x, 0, 0);
    for (const x of [0.67, 0.88]) panel(gold, 0.105, 0.23, 0.11, x, -0.142, 0);
    panel('#ffdf86', 1.28, 0.029, 0.015, 0.25, 0.028, 0.064);
    const key = finish();
    key.rotation.z = 0.25;
    key.traverse(part => {
      if (part instanceof THREE.Mesh && part.material instanceof THREE.MeshStandardMaterial) part.material.emissive.set('#874000');
    });
    answer.add(key);
    answer.position.set(0.52, 0, 0.22);
  }
  hold.add(answer);
  return closeup(hold, true, (t, lift) => {
    hold.rotation.z = 0.032;
    hold.position.y = reading ? 0 : lift - 1;
    const open = reading ? lift : 0;
    fold.scale.y = 1 - open;
    fold.position.y = -1.005 - 0.265 * open;
    fold.visible = open < 1;
    const give = reading ? 1 : THREE.MathUtils.smoothstep(t, 0.15, 0.93);
    trace?.(give);
    if (choice === 'pip') answer.position.y = (1 - give) * 1.3;
  });
}
