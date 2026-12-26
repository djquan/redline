import * as THREE from 'three';
import type { Actor } from './actor';

function transfer(canvas: HTMLCanvasElement, width: number, height: number) {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  }));
}

function sole(g: CanvasRenderingContext2D, index: number, tracker: boolean, mud: boolean) {
  const wet = g.createLinearGradient(0, -27, 0, 28);
  if (mud) {
    wet.addColorStop(0, '#83512e'); wet.addColorStop(0.52, '#b76c35'); wet.addColorStop(1, '#e5924d');
  } else {
    wet.addColorStop(0, '#213448c4'); wet.addColorStop(0.42, '#376077b8'); wet.addColorStop(1, '#272339c9');
  }
  g.fillStyle = wet;
  g.strokeStyle = mud ? '#e99b59cb' : '#9bd1d9a6'; g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(-11, 3); g.bezierCurveTo(-17, -19, -10, -28, 1, -28);
  g.bezierCurveTo(14, -28, 17, -12, 11, 4); g.closePath();
  g.roundRect(-10, 10, 20, 16, [2, 2, 8, 8]);
  g.fill(); g.stroke();
  g.strokeStyle = mud ? '#1a0911cd' : '#141d2e9c'; g.lineWidth = 2.7;
  g.beginPath();
  for (let t = -18; t <= 0; t += 8) {
    g.moveTo(-10, t);
    if (tracker) g.lineTo(0, t - 5);
    g.lineTo(10, t);
  }
  g.stroke();
  g.fillStyle = mud ? '#fac784ca' : '#defbffcb';
  g.fillRect(-8, -22, 9, 2); g.fillRect(2, 13, 6, 1.6);
  g.fillStyle = mud ? '#491c17ce' : '#29455ab3';
  for (let j = 0; j < 4; j++) {
    g.beginPath(); g.arc(17 + 4 * Math.sin(index + j), -17 + j * 13, j % 2 ? 2.5 : 1.6, 0, 2 * Math.PI); g.fill();
  }
}

/** The straight tread will turn up again beside Grukka’s chevrons at the station. */
export function fadingSteps(scale: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 192;
  const g = canvas.getContext('2d')!;
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? -1 : 1;
    g.save();
    g.translate(42 + i * 81, 118 - i * 6 + side * 19 * scale);
    g.rotate(1.46 + side * 0.13);
    g.scale(scale * side * 1.25, scale * 1.25);
    g.globalAlpha = 0.87 - i * 0.134;
    sole(g, i, false, true);
    g.restore();
  }
  const trail = transfer(canvas, 5.12, 1.92);
  trail.name = 'fading-steps';
  trail.position.set(31.23, 0.023, 24.94);
  trail.rotation.set(-Math.PI / 2, 0.96, 0, 'YXZ');
  return trail;
}

/** Two different treads come together. The last right sole is under the player's boot. */
export function wetTrail(hero: Actor) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 640;
  const g = canvas.getContext('2d')!;
  const step = (x: number, z: number, angle: number, tracker: boolean, index: number) => {
    g.save();
    g.translate(320 + 100 * x, 65 + 100 * z);
    g.rotate(angle);
    const size = tracker ? 1.05 : hero.look.scale;
    g.scale(index % 2 ? -size : size, size);
    sole(g, index, tracker, false);
    g.restore();
  };
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? -1 : 1, drift = i ? 0.40 + 0.22 * Math.min(i, 4) + 0.07 * i : 0;
    step(0.19 * side + drift, i * 0.84, -0.27 + side * 0.13, true, i);
    step(-0.19 * side - drift, i * 0.84 + (i ? 0.35 : 0.08), 0.27 - side * 0.13, false, i);
  }
  const trail = transfer(canvas, 6.4, 6.4);
  trail.name = 'wet-trail';
  trail.renderOrder = 1; // The platform itself is transparent over the tracks.
  trail.position.copy(hero.root.position);
  trail.position.y = 0.022;
  trail.position.z += 2.55;
  trail.rotation.x = -Math.PI / 2;
  return trail;
}

/** Let the light in the carriage shine through the wiped glass. A second,
 * unmarked layer of condensation slowly covers the stroke as the hand falls. */
export function mistedGlass(panel: THREE.Object3D, hero: Actor, animate: boolean) {
  const scale = hero.look.scale;
  hero.root.position.set(28.93 - 0.40 * scale, 0, 5.74 + 0.66 * scale);
  hero.face(hero.root.position.x, 3, true);
  hero.gesture('write');
  // The brim would strike the door before the finger reached the pane.
  const hat = hero.root.getObjectByName('Mage_Hat'), hand = hero.grip('off');
  if (hat?.visible && hand) {
    hero.tick(0);
    hero.root.add(hat);
    hat.position.set(-1.36, 0.49, 0.57).multiplyScalar(scale);
    hat.rotation.set(0.08, -0.45, 0.15);
    hat.scale.setScalar(scale);
    hand.attach(hat);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 192; canvas.height = 356;
  const g = canvas.getContext('2d')!;
  const haze = g.createLinearGradient(28, 0, 138, 359);
  haze.addColorStop(0, '#9caeb9'); haze.addColorStop(0.31, '#637e92'); haze.addColorStop(0.86, '#536277'); haze.addColorStop(1, '#a3857d');
  g.fillStyle = haze;
  g.fillRect(0, 0, 192, 356);
  for (let i = 1; i < 360; i++) {
    const x = i * 293.1 % 192, y = (i * i * 17.45) % 356, r = 1 + i % 11 * 0.24;
    g.fillStyle = '#15263d35'; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
    g.fillStyle = '#e0edf87a'; g.fillRect(x - r * 0.65, y, r, 1.3);
    if (!(i % 19)) { g.fillStyle = '#daeaf12b'; g.fillRect(x - 1, y - 32, r, 32); }
  }
  const plain = document.createElement('canvas');
  plain.width = canvas.width; plain.height = canvas.height;
  plain.getContext('2d')!.drawImage(canvas, 0, 0);
  const bottom = 356 - (1.03 * scale - 0.64) * 310;
  g.translate(96, bottom);
  g.beginPath();
  g.moveTo(-42, -113); g.quadraticCurveTo(-15, -134, 3, -154); g.bezierCurveTo(2, -118, -3, -24, 1, 1);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.lineWidth = 35; g.strokeStyle = '#314059'; g.stroke();
  g.lineWidth = 29; g.strokeStyle = '#aac7d7'; g.stroke();
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = 24; g.strokeStyle = '#fff'; g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(6, 12); g.lineTo(6, 35); g.stroke();
  g.beginPath(); g.arc(6, 37, 5, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  const one = transfer(canvas, 0.62, 1.15), cover = transfer(plain, 0.62, 1.15);
  one.name = 'window-one'; cover.name = 'condensation';
  one.position.set(4.93, 1.215, 2.745);
  cover.position.copy(one.position); cover.position.z += 0.002;
  one.renderOrder = 1; cover.renderOrder = 2;
  cover.visible = false;
  panel.add(one, cover);
  let elapsed = 0;
  return (dt: number, still: boolean) => {
    if (!animate || still || !one.visible) return;
    const before = elapsed;
    elapsed += dt;
    if (before < 1.8 && elapsed >= 1.8) hero.rest();
    cover.material.opacity = THREE.MathUtils.smoothstep(elapsed, 2.8, 6.2);
    cover.visible = cover.material.opacity > 0;
    one.visible = cover.material.opacity < 1;
  };
}
