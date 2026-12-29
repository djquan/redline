import * as THREE from 'three';
import { nextPassenger, type Crossing, type SnailShot } from '../story/snail-siding';
import { closeup, printedFace } from './closeup';
import { snailPin } from './masterworks';
import { swatch } from './wardrobe';

const platform = { leaf: [-1.14, -0.6], daisy: [1.14, -0.6], ticket: [0, 0.72] } as const;

function passenger(color: keyof Crossing) {
  const red = color === 'red';
  const { oval, cord, finish } = swatch('passenger');
  const skin = red ? '#f4a355' : '#53c7ab', light = red ? '#ffe498' : '#b8efab';
  oval(skin, 0.64, 0.146, 0.19, -0.06, 0.14, 0);
  oval(light, 0.63, 0.065, 0.201, -0.06, 0.066, 0);
  oval(skin, 0.184, 0.223, 0.18, 0.386, 0.287, 0).rotation.z = -0.38;
  oval(red ? '#df2743' : '#2767d9', 0.401, 0.391, 0.3, -0.136, 0.49, 0);
  const spiral: [number, number, number][] = [];
  for (let i = 0; i <= 34; i++) {
    const r = 0.01 + i * 0.01, a = i * 0.31;
    spiral.push([-0.136 + r * Math.sin(a), 0.49 + r * Math.cos(a), 0.3 * Math.sqrt(1 - (r / 0.4) ** 2)]);
  }
  cord(red ? '#ffbb5b' : '#9de4ff', 0.029, spiral);
  oval('#fff5e8', 0.07, 0.03, 0.028, -0.305, 0.755, 0.192).rotation.z = 0.56;
  cord('#502738', 0.012, [[0.396,0.276,0.18],[0.448,0.254,0.164],[0.51,0.29,0.135]]);
  const body = finish();
  const eyes = [-1, 1].map(s => {
    const eye = swatch('eyestalk');
    eye.round(skin, 0.026, 0.039, 0.29, 0, 0.145, 0);
    eye.oval('#fffbe9', 0.095, 0.108, 0.082, 0, 0.303, 0);
    eye.oval('#20213f', 0.049, 0.064, 0.031, 0.03, 0.301, 0.061);
    eye.oval('#ffffff', 0.016, 0.019, 0.01, 0.045, 0.327, 0.091);
    const stalk = eye.finish();
    stalk.position.set(0.406 + s * 0.045, 0.389, 0.035 - s * 0.055);
    body.add(stalk);
    return stalk;
  });
  return { body, eyes };
}

function crossing(party: boolean) {
  const { panel, oval, round, cord, finish } = swatch('snail-board');
  const wood = '#ab5a36', edge = '#f8b957';
  if (party) {
    panel('#852531', 3.84, 2.46, 0.19, 0, -0.06, -0.6);
    panel('#ffdb92', 3.66, 2.28, 0.05, 0, -0.06, -0.48);
    panel('#347760', 3.51, 2.12, 0.04, 0, -0.06, -0.433);
  } else {
    oval('#256381', 2, 0.46, 0.48, 0, -1.066, -0.49);
    for (let i = 0; i < 10; i++) panel('#8de3f2', 0.23 + 0.14 * (i % 3), 0.022, 0.017, (i % 5 - 2) * 0.675 + (i < 5 ? -0.1 : 0.1), -1.28 + (i % 4) * 0.08, 0);
  }
  for (const s of [-1, 1]) {
    panel(wood, 1.82, 0.16, 0.17, s * 0.56, -0.05, -0.22, -0.858 * s);
    panel(edge, 1.81, 0.036, 0.18, s * 0.56, -0.005, -0.218, -0.858 * s);
    panel(wood, 0.143, 0.597, 0.2, s * 1.16, -0.93, -0.12);
  }
  panel(wood, 3.56, 0.18, 0.4, 0, -0.72, -0.06);
  panel(edge, 3.56, 0.044, 0.403, 0, -0.626, -0.06);
  for (const [x,y] of Object.values(platform)) {
    panel('#69323a', 1.34, 0.39, 0.36, x, y - 0.19, 0.1);
    panel('#ffc14b', 1.29, 0.344, 0.38, x, y - 0.19, 0.119);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.67;
    cord('#5f9d42', 0.026, [[x,-0.65,-0.09],[x + s * 0.21,-0.41,-0.11],[x + s * 0.22,-0.03,-0.15]]);
    oval('#6aaf3c', 0.176, 0.063, 0.06, x + 0.17 * s,-0.31,0.015).rotation.z = -s * 0.68;
  }
  oval('#a5df4b', 0.14, 0.266, 0.07, -1.827, 0, 0.01).rotation.z = -0.41;
  panel('#336834', 0.02, 0.392, 0.025, -1.844, -0.04, 0.082, -0.41);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    oval('#fffaec', 0.061, 0.114, 0.042, 1.837 + 0.115 * Math.sin(angle), 0.04 + 0.115 * Math.cos(angle), 0.01).rotation.z = -angle;
  }
  round('#ffa61b', 0.089, 0.089, 0.081, 1.837, 0.04, 0.066).rotation.x = Math.PI / 2;
  const board = finish();
  for (const [stop, [x,y]] of Object.entries(platform)) {
    const label = printedFace('stop-' + stop, new THREE.PlaneGeometry(1.221, 0.283), 366, 85, g => {
      g.fillStyle = '#442d38'; g.fillRect(0, 0, 366, 85);
      g.fillStyle = '#ffe8ae'; g.font = '900 67px sans-serif'; g.textAlign = 'center';
      g.fillText(stop.toUpperCase(), 183, 67);
    });
    label.position.set(x, y - 0.19, 0.325);
    board.add(label);
  }
  return board;
}

export function snailBoard({ snails, from, tin, party }: SnailShot) {
  const board = crossing(!!party);
  const point = !party && !(snails.red === 'daisy' && snails.blue === 'leaf') ? platform[snails[nextPassenger(snails)]][0] : null;
  const guide = tin ? snailPin() : undefined;
  if (guide) {
    guide.scale.setScalar(1.89);
    if (point !== null && point < 0) guide.scale.x *= -1;
    guide.position.set(0, -1.196, 0.31);
    board.add(guide);
  }
  const actors = (['red', 'blue'] as const).map(color => {
    const actor = passenger(color);
    actor.body.name = color + '-' + snails[color];
    const [x,y] = platform[snails[color]], [x0,y0] = platform[(from ?? snails)[color]];
    board.add(actor.body);
    const facing = x === 0 ? (color === 'red' ? 1 : -1) : -Math.sign(x);
    return { ...actor, x, y, x0, y0, facing };
  });
  return closeup(board, !!from, (seconds, lift, _, still) => {
    const t = still ? 1 : THREE.MathUtils.smoothstep(seconds, 0, 0.62);
    for (const { body, eyes, x, y, x0, y0, facing } of actors) {
      const moving = x0 !== x && t < 1;
      const pulse = moving ? 0.08 * Math.sin(t * 4 * Math.PI) : 0;
      body.position.set(x0 + (x - x0) * t, y0 + (y - y0) * t, 0.18 + (moving ? Math.sin(Math.PI * t) * 0.39 : 0));
      const turn = Math.sign(x - x0) === -facing ? THREE.MathUtils.smoothstep(t, 0.72, 1) : 1;
      // Turn at the end of the stick so the next move faces the other passenger.
      body.rotation.y = Math.PI * (turn > 0.5 ? turn - 1 : turn);
      body.scale.set((1 + pulse) * (turn > 0.5 ? facing : -facing), 1 - pulse, 1);
      eyes.forEach((eye, i) => {
        eye.rotation.z = (0.5 - i) * 0.55 - 0.1 + (still ? 0 : 0.14 * Math.sin(seconds * 8 + x + i));
      });
    }
    if (guide) guide.rotation.z = (point === null ? 0 : point === 0 ? 1.03 : 0.24 * Math.sign(point)) + 0.18 * (1 - lift);
  });
}
