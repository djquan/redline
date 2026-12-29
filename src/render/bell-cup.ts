import * as THREE from 'three';
import type { CupHandle } from '../story/director';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

const milk = '#fff0bf', brass = '#d29040', indigo = '#17468a', wool = '#e33136';

// The train is painted all the way round. Sylvie used to roll it along the floor.
function railway(g: CanvasRenderingContext2D) {
  g.fillStyle = '#225592'; g.fillRect(0, 0, 1536, 400);
  for (const y of [37, 335]) {
    g.fillStyle = milk; g.fillRect(0, y, 1536, 12);
    g.fillStyle = '#ffb842'; g.fillRect(0, y + 18, 1536, 6);
  }
  const dot = (x: number, y: number, r: number, c: string) => {
    g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  for (let i = 0; i < 12; i++) {
    const x = i * 128 + 64;
    const engine = i % 4 === 2;
    g.fillStyle = '#ffcb53'; g.fillRect(x - 56, 202, 112, 61);
    if (engine) {
      g.fillStyle = '#df3d2f'; g.fillRect(x - 48, 149, 50, 94);
      g.fillRect(x + 25, 163, 17, 53); g.fillRect(x + 19, 160, 29, 13);
      g.fillStyle = milk; g.fillRect(x - 55, 146, 62, 9); g.fillRect(x - 38, 162, 28, 27);
      for (const [dx, y, r] of [[29, 136, 8], [9, 114, 13], [-19, 100, 16]] as const) dot(x + dx, y, r, milk);
    } else {
      g.fillStyle = i % 2 ? '#1c9d90' : '#df3d2f'; g.fillRect(x - 52, 165, 104, 70);
      g.fillStyle = milk; g.fillRect(x - 58, 159, 116, 9);
      for (const dx of [-43, -11, 21]) g.fillRect(x + dx, 179, 22, 28);
    }
    for (const dx of [-32, 32]) {
      dot(x + dx, 266, 21, '#261f3a'); dot(x + dx, 266, 12, milk);
    }
  }
  g.fillStyle = '#ffca5c'; g.fillRect(0, 287, 1536, 7);
  const shade = g.createLinearGradient(0, 0, 1536, 0);
  shade.addColorStop(0.245, '#10081eda'); shade.addColorStop(0.431, '#ffffff27');
  shade.addColorStop(0.53, '#00000000'); shade.addColorStop(0.76, '#090925c4');
  g.fillStyle = shade; g.fillRect(0, 0, 1536, 400);
}

function ear(kind: CupHandle) {
  const { cord, round, finish } = swatch('handle-' + kind);
  if (kind === 'loop') {
    cord(wool, 0.118, [[0.725, 0.588, 0], [1.42, 0.539, 0], [1.55, 0.26, 0], [1.47, -0.418, 0], [0.68, -0.573, 0]]);
    for (let i = 0; i < 5; i++) round('#ff7b4e', 0.123, 0.123, 0.032, 1.547 - i * 0.014, 0.203 - i * 0.122, 0).rotation.z = -0.14;
  } else {
    cord(milk, 0.095, [[0.76, 0.394, 0], [1.127, 0.354, 0], [1.161, 0.051, 0], [1.006, -0.275, 0], [0.72, -0.305, 0]]);
  }
  if (kind !== 'broken') for (const y of kind === 'loop' ? [0.58, -0.56] : [0.394, -0.303]) {
    for (const dx of [0, 0.073]) round(brass, 0.13, 0.13, 0.055, 0.815 + dx, y, 0).rotation.z = Math.PI / 2;
  }
  return finish();
}

function mug(party: boolean) {
  const { round, oval, cord, finish } = swatch('breakfast-cup');
  round(indigo, 0.8, 0.681, 1.51, 0, 0, 0);
  round(milk, 0.832, 0.835, 0.097, 0, 0.764, 0);
  round(indigo, 0.706, 0.721, 0.12, 0, -0.782, 0);
  round(milk, 0.732, 0.717, 0.065, 0, -0.733, 0);
  round(party ? '#ffbd35' : '#753823', 0.752, 0.752, 0.01, 0, 0.817, 0);
  if (party) {
    round('#f78212', 0.343, 0.341, 0.043, -0.27, 0.828, 0.083);
    round('#fff099', 0.308, 0.308, 0.026, -0.27, 0.854, 0.083);
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * i / 3;
      oval('#ffb62b', 0.107, 0.02, 0.071, -0.27 + Math.cos(a) * 0.164, 0.867, 0.083 + Math.sin(a) * 0.164).rotation.y = -a;
    }
  }
  cord(milk, 0.112, [[-0.725, 0.556, 0], [-1.33, 0.5, 0], [-1.399, 0.18, 0], [-1.202, -0.383, 0], [-0.689, -0.503, 0]]);
  return finish();
}

export function setBreakfast() {
  const cup = mug(false);
  for (const kind of ['broken', 'ear', 'loop'] as const) {
    const handle = ear(kind);
    handle.visible = kind === 'broken';
    cup.add(handle);
  }
  cup.position.set(14.807, 1.373, 11.139);
  cup.rotation.y = Math.PI * 0.25;
  cup.scale.setScalar(0.441);
  return cup;
}

export function cupInHand(kind: CupHandle, picnic: boolean) {
  const table = new THREE.Group(), cup = mug(picnic), handle = ear(kind);
  const cloth = printedFace('cup-' + kind, new THREE.PlaneGeometry(3.98, 2.87), 796, 574, g => {
    g.fillStyle = '#ffe9b9'; g.fillRect(0, 0, 796, 574);
    g.fillStyle = picnic ? '#ae1a3459' : '#2770796b';
    for (let x = 0; x < 796; x += 71) {
      g.fillRect(x, 0, 32, 574); g.fillRect(0, x, 796, 32);
    }
    g.strokeStyle = '#ffefcc'; g.lineWidth = 4; g.setLineDash([14, 7]); g.strokeRect(10, 10, 776, 554);
    const shade = g.createRadialGradient(414, 382, 100, 414, 382, 259);
    shade.addColorStop(0, '#4c1635b0'); shade.addColorStop(1, '#4c163500');
    g.fillStyle = shade; g.fillRect(0, 0, 796, 574);
  });
  cloth.position.z = -1.55;
  const paint = printedFace('painted-train', new THREE.CylinderGeometry(0.812, 0.698, 1.443, 48, 1, true, -Math.PI), 1536, 400, railway);
  cup.add(paint, handle);
  table.add(cloth, cup);
  return closeup(table, true, (t, lift) => {
    cup.rotation.set(picnic ? 0.58 : 0.36, -0.39 * (1 - lift), 0.042);
    cup.position.set(-0.09, -0.27 * (1 - lift), 0);
    const drop = kind === 'broken' ? THREE.MathUtils.smoothstep(t, 0.15, 0.67) : 1 - lift;
    handle.position.set(0.467 * drop, -0.716 * drop, 0.156 * drop);
    handle.rotation.z = 0.287 * drop;
  });
}
