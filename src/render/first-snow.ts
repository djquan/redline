import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

function platform(g: CanvasRenderingContext2D) {
  const sky = g.createLinearGradient(0, 0, 0, 780);
  sky.addColorStop(0, '#111830'); sky.addColorStop(0.64, '#526390'); sky.addColorStop(1, '#b1cfe2');
  g.fillStyle = sky; g.fillRect(0, 0, 960, 780);
  for (let i = 0; i < 11; i++) {
    const x = i * 103 - 41, y = 201 + i * 37 % 133;
    g.fillStyle = i % 2 ? '#323c59' : '#253450';
    g.fillRect(x, y, 100, 340);
    g.fillStyle = '#c6def0'; g.fillRect(x - 2, y - 3, 104, 5);
    for (let j = 0; j < 30; j++) {
      const u = x + 9 + (j % 5) * 18, v = y + Math.floor(j / 5) * 34 + 13;
      g.fillStyle = (j * 7 + i * 23) % 11 < 5 ? '#ffce8b' : '#48557c';
      g.fillRect(u, v, 8, 14);
    }
  }
  for (const x of [24, 180, 735, 925]) {
    for (let i = 0; i < 4; i++) {
      const y = 231 + i * 47 + x % 36, spread = 34 + i * 17;
      for (const [color, offset] of [['#273550', 0], ['#c0d9e7', -8]] as const) {
        g.fillStyle = color;
        g.beginPath(); g.moveTo(x, y + offset); g.lineTo(x - spread, y + 79 + offset);
        g.lineTo(x + spread, y + 79 + offset); g.fill();
        if (offset) {
          g.fillStyle = '#263451';
          g.beginPath(); g.moveTo(x, y + 15); g.lineTo(x - spread + 8, y + 78);
          g.lineTo(x + spread - 8, y + 78); g.fill();
        }
      }
    }
  }
  g.fillStyle = '#1d253e'; g.fillRect(0, 440, 960, 54);
  g.fillStyle = '#aad0f0'; g.fillRect(0, 438, 960, 6);
  g.fillStyle = '#6e80a2'; g.fillRect(0, 489, 960, 240);
  g.fillStyle = '#b5c7d6'; g.fillRect(0, 558, 960, 15);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = i % 5 ? '#92a6c9' : '#f0c895';
    g.fillRect(i * 97 % 960, 491 + i * 79 % 180, i * 9 % 43, 2);
  }
  for (const x of [112, 848]) {
    g.fillStyle = '#192239'; g.fillRect(x - 9, 143, 18, 381);
    const light = g.createRadialGradient(x, 175, 11, x, 175, 157);
    light.addColorStop(0, '#ffdd8d'); light.addColorStop(0.22, '#ffc38385'); light.addColorStop(1, '#f4ba6f00');
    g.fillStyle = light; g.fillRect(x - 158, 17, 316, 316);
    g.fillStyle = '#fff0b8'; g.fillRect(x - 23, 142, 46, 71);
    g.fillStyle = '#181b2b'; g.fillRect(x - 32, 130, 64, 14); g.fillRect(x - 27, 212, 54, 8);
    g.fillStyle = '#d2e7f5'; g.fillRect(x - 32, 124, 64, 9);
  }
  g.fillStyle = '#111929'; g.fillRect(193, 56, 574, 125);
  g.fillStyle = '#b12445'; g.fillRect(193, 61, 574, 15);
  g.fillStyle = '#e6f3ff'; g.fillRect(190, 52, 580, 11);
  g.font = 'bold 62px Overpass, sans-serif';
  g.textAlign = 'center'; g.fillText('Shady Grove', 480, 147, 514);
}

/** From the cab. The older sister can just reach the middle of the glass. */
function mitten(high: boolean) {
  const { oval, round, panel, finish } = swatch(high ? 'mitten-high' : 'mitten-low');
  const sign = high ? 1 : -1;
  oval('#ffbf17', 0.33, 0.47, 0.15, 0, 0, 0);
  oval('#ffc626', 0.135, 0.235, 0.14, 0.32 * sign, -0.11, 0).rotation.z = -sign * 0.55;
  round('#d47813', 0.268, 0.26, 0.17, 0, -0.371, 0).scale.z = 0.6;
  for (const y of [-0.41, -0.342]) round('#ffd867', 0.269, 0.269, 0.023, 0, y, 0).scale.z = 0.61;
  for (let i = 0; i < 4; i++) panel('#fff5c1', 0.037, 0.36, 0.025, 0, 0.052, 0.148, i * Math.PI / 4);
  const glove = finish();
  glove.rotation.z = sign * 0.16;
  glove.scale.setScalar(high ? 1 : 0.86);
  const sleeve = swatch(high ? 'teal-sleeve' : 'berry-sleeve');
  sleeve.round(high ? '#409090' : '#b42e57', 0.26, 0.34, 1, 0, -0.5, 0);
  return { glove, coat: sleeve.finish() };
}

export function firstSnow() {
  const group = new THREE.Group();
  const backdrop = printedFace('first-snow', new THREE.PlaneGeometry(3.84, 3.12), 960, 780, platform);
  backdrop.position.z = -0.67;
  group.add(backdrop);
  const { panel, round, finish } = swatch('cab-window');
  for (const side of [-1, 1]) {
    panel('#791e34', 0.22, 3.35, 0.32, side * 1.89, 0, 0.49);
    panel('#cc8b4a', 0.035, 3.16, 0.28, side * 1.78, 0, 0.55);
    panel('#331f2c', 3.66, 0.19, 0.32, 0, side * 1.57, 0.49);
    panel('#ffbd63', 3.56, 0.04, 0.33, 0, side * 1.49, 0.51);
    for (const y of [-1.52, 1.52]) round('#ffc175', 0.043, 0.043, 0.055, side * 1.89, y, 0.653).rotation.x = Math.PI / 2;
  }
  group.add(finish());
  const falling = new THREE.BufferGeometry();
  const flakes = new THREE.BufferAttribute(new Float32Array(84 * 3), 3);
  falling.setAttribute('position', flakes);
  const snow = new THREE.Points(falling, new THREE.PointsMaterial({ color: '#f0f6fa', size: 2, sizeAttenuation: false }));
  snow.name = 'falling-snow';
  group.add(snow);
  const hands = [mitten(true), mitten(false)];
  for (const { glove, coat } of hands) group.add(glove, coat);
  let seconds = 0;
  const view = closeup(group, true, (_, lift, dt, still) => {
    seconds = still ? 2 : seconds + dt;
    group.position.y = -0.27 * (1 - lift);
    for (let i = 0; i < flakes.count; i++) {
      const y = 1.48 - (i * 0.467 + seconds * (0.32 + i % 7 * 0.046)) % 2.96;
      flakes.setXYZ(i, -1.72 + (i * 0.991 % 3.44) + Math.sin(seconds + i) * 0.065, y, -0.48);
    }
    flakes.needsUpdate = true;
    hands.forEach(({ glove, coat }, i) => {
      const t = seconds - i * 0.55;
      const up = THREE.MathUtils.smoothstep(t, 0.12, 0.78);
      const tap = THREE.MathUtils.smoothstep(t, 0.62, 0.79) - THREE.MathUtils.smoothstep(t, 0.79, 0.95);
      const x = i ? 0.53 : -0.61, y = -1.07 + up * (i ? 0.89 : 1.39);
      glove.position.set(x, y, 0.12 * up + tap * 0.14);
      coat.position.set(x + (i ? -0.06 : 0.06), y - (i ? 0.33 : 0.39), 0);
      coat.rotation.z = (i ? 0.17 : -0.16) * up;
      coat.scale.y = Math.max(0.01, 1.58 + coat.position.y);
    });
  });
  return { view, page() {} };
}
