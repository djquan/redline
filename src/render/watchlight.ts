import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { closeUp, e, frame, turn, type Performer } from './performance';
import { swatch } from './wardrobe';

type Answer = 'blank' | 'light' | 'steps';

function glass(g: CanvasRenderingContext2D, answer: Answer) {
  const fog = g.createLinearGradient(0, 0, 460, 810);
  fog.addColorStop(0, '#52808b');
  fog.addColorStop(0.43, '#19394c');
  fog.addColorStop(1, '#101c30');
  g.fillStyle = fog;
  g.fillRect(0, 0, 1100, 810);
  for (let i = 0; i < 43; i++) {
    const x = (i * 853) % 1100, y = 450 + 293 * Math.sin(6.53 * i);
    const glow = g.createRadialGradient(x, y, 0, x, y, 90);
    glow.addColorStop(0, i % 4 ? '#a2edff28' : '#ffcd7552');
    glow.addColorStop(1, '#a8d8ff00');
    g.fillStyle = glow;
    g.fillRect(x - 90, y - 90, 180, 180);
  }
  for (let i = 0; i < 460; i++) {
    const x = i * 439 % 1100, y = 402 + 399 * Math.sin(i * 79);
    g.fillStyle = '#b4e8fa1c';
    if (i % 6 === 0) g.fillRect(x, y - 97, 3, 94);
    g.beginPath(); g.ellipse(x, y, i % 5, i % 7 + 2, 0, 0, 2 * Math.PI); g.fill();
  }
  g.textAlign = 'center';
  function square(text: string, x: number, y: number, angle: number, ink: string) {
    g.save();
    g.translate(x, y); g.rotate(angle);
    g.lineWidth = 6;
    g.strokeStyle = ink;
    g.strokeRect(-47, -47, 94, 94);
    g.fillStyle = ink;
    g.font = 'italic bold 78px Georgia, serif';
    g.fillText(text, 0, 26);
    g.restore();
  }
  const white = '#e4fcff', amber = '#ffcf75';
  [...'NIGHTLIGHT'].forEach((c, i) => square(c, 113 + i * 94 + (i === 9 ? 20 : 0),
    i === 9 ? 121 : 106, i === 9 ? 0.14 : 0.009 * Math.sin(i), i === 9 ? amber : white));
  for (let i = 0; i < 5; i++) square(answer === 'blank' ? '' : answer.charAt(i).toUpperCase(), 829, 287 + i * 94, 0, answer === 'blank' ? white : amber);
  g.fillStyle = amber;
  g.font = 'bold 58px sans-serif';
  g.fillText('1   D O W N', 395, 298);
  g.fillStyle = white;
  g.font = 'italic bold 83px Georgia, serif';
  ['A way out', 'of a dark', 'place (5)'].forEach((line, i) => g.fillText(line, 390, 430 + 99 * i));
}

function pane(answer: Answer, world = false) {
  const { panel, round, finish } = swatch('watch-pane');
  panel('#233141', 3.98, 3.04, 0.16, 0, 0, 0);
  for (const side of [-1, 1]) {
    panel('#aa8050', 3.96, 0.105, 0.07, 0, side * 1.438, 0.1);
    panel('#6b5748', 0.105, 2.8, 0.07, side * 1.92, 0, 0.1);
    for (const x of [-1.91, -1.19, 1.19, 1.91]) round('#f4d599', 0.03, 0.035, 0.03, x, 1.435 * side, 0.139).rotation.x = Math.PI / 2;
  }
  const group = finish();
  const face = printedFace(world ? 'watch-pane-glass' : 'one-' + (answer === 'blank' ? 'down' : answer),
    new THREE.PlaneGeometry(3.66, 2.7), world ? 440 : 1100, world ? 324 : 810, g => {
      if (world) g.scale(0.4, 0.4);
      glass(g, answer);
    });
  face.position.z = 0.085;
  group.add(face);
  return group;
}

export function lostWindow() {
  const group = pane('blank', true);
  group.scale.setScalar(0.78);
  group.rotation.set(-0.17, 0.62, 0);
  group.position.set(7.6, 1.23, 4.7);
  return group;
}

export function inspectPane(answer: Answer) {
  const group = pane(answer);
  // The four lamps climb the steps. The other answer repeats the signal in Vic’s dispatch case.
  const lights = Array.from({ length: answer === 'blank' ? 0 : answer === 'light' ? 4 : 3 }, (_, i) => {
    const flame = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), new THREE.MeshBasicMaterial({ color: '#ffda72', toneMapped: false }));
    flame.name = 'watch-signal-' + i;
    flame.position.set(1.4 + 0.067 * i, -0.94 + i * 0.41, 0.095);
    if (answer === 'steps' && i === 2) flame.scale.y = 2.55;
    if (answer === 'light') {
      flame.scale.y = 1.32;
      const aura = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), new THREE.MeshBasicMaterial({
        color: '#ffb12a', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false,
      }));
      aura.position.z = -0.004;
      flame.add(aura);
    }
    group.add(flame);
    return flame;
  });
  return { page: undefined, view: closeup(group, true, (seconds, lift) => {
    lights.forEach((light, i) => {
      light.visible = seconds >= 0.25 + i * 0.2;
      if (answer === 'light') light.position.y = -0.94 + i * 0.41 * THREE.MathUtils.smoothstep(seconds, 0.25, 1);
    });
    group.position.y = -1.32 * (1 - lift);
    group.rotation.set(0.3 * (1 - lift), 0, 0.018);
  }) };
}

function watchLamp(lit: boolean) {
  const { round, cord, panel, finish } = swatch('pike-lamp');
  const brass = '#cf9341', iron = '#503a34';
  cord(brass, 0.023, [[-0.16, -0.32, 0], [-0.14, -0.04, 0], [0, 0, 0], [0.14, -0.04, 0], [0.16, -0.32, 0]]);
  round(iron, 0.08, 0.21, 0.12, 0, -0.29, 0);
  round(brass, 0.21, 0.2, 0.05, 0, -0.36, 0);
  round(lit ? '#ffe890' : '#5a7b81', 0.148, 0.16, 0.3, 0, -0.52, 0);
  for (const side of [-1, 1]) {
    panel(iron, 0.036, 0.32, 0.04, side * 0.16, -0.52, 0);
    panel(brass, 0.025, 0.35, 0.034, 0, -0.52, 0.16, 0.64 * side);
  }
  round(brass, 0.175, 0.225, 0.105, 0, -0.71, 0);
  round(iron, 0.225, 0.22, 0.055, 0, -0.79, 0);
  const lamp = finish();
  if (lit) {
    const light = new THREE.PointLight(0xff9d3a, 1.6, 1.75);
    light.position.set(0, -0.48, 0.22);
    lamp.add(light);
  }
  return lamp;
}

export function watchKeeper(shot: 'pike' | 'pike-lit' | 'pike-oil', at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const road = shot === 'pike-oil';
  const actor = cast.get(road ? 'foe-0' : 'extra-pike')?.actor;
  if (!actor) return;
  const x = road ? 29 : 11.2, z = road ? 14 : 7.45;
  const reset = actor.takeMark(x, z, road ? 1.23 : 0.45, {});
  const lamp = watchLamp(shot === 'pike-lit');
  actor.root.add(lamp);
  const hand = actor.root.getObjectByName('handl')!;
  const lift = turn(actor, 'upperarml', e(2.4, 0, -0.7), e(1.42, 0, -0.78));
  at.set(x + 0.23, 1.07, z);
  let time = 0;
  return closeUp(cast, [actor], {
    framing: frame(4, 3.5), nameSide: 'above',
    tick(dt, still) {
      time = still ? 1 : Math.min(1, time + dt);
      if (road) lamp.position.set(1, 0.82, 0.16);
      else {
        lift(THREE.MathUtils.smoothstep(time, 0.06, 0.73));
        actor.root.worldToLocal(hand.getWorldPosition(lamp.position));
        lamp.rotation.z = still ? 0 : 0.15 * Math.sin(time * 10) * (1 - time);
      }
    },
    dispose() { lamp.removeFromParent(); release(lamp); reset(); },
  });
}

/** Pike makes room for the warden. A torch left burning at the steps is still lit. */
export function watchReunited(lit: boolean, at: THREE.Vector3, cast: ReadonlyMap<string, Performer>) {
  const vane = cast.get('extra-vane')?.actor, pike = cast.get('extra-pike')?.actor;
  const left = cast.get('extra-watch-1')?.actor, right = cast.get('extra-watch-2')?.actor, last = cast.get('extra-watch-3')?.actor;
  if (!vane || !pike || !left || !right || !last) return;
  const actors = [left, pike, vane, right, last];
  const reset = actors.map((actor, i) => {
    const side = i - 2, depth = side * side * 0.16;
    return actor.takeMark(26 + side * 1.13 + depth, 10.75 - side * 1.13 + depth, 0.78 - side * 0.36, {});
  });
  const lower = turn(vane, 'head', e(0.28, -0.52), e(-0.18, 0.08));
  const glance = turn(pike, 'head', e(-0.07, -0.26), e(0.02, 0.56));
  const lift = turn(pike, 'upperarmr', e(2.56, 0, 0.34), e(1.46, 0, 0.62));
  const lamp = lit ? watchLamp(true) : undefined;
  if (lamp) pike.root.add(lamp);
  const hand = pike.root.getObjectByName('handr')!;
  at.set(26, 1.1, 10.75);
  let time = 0;
  return closeUp(cast, actors, {
    framing: frame(8.77, 4.24), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2 : time + dt;
      glance(THREE.MathUtils.smoothstep(time, 0.12, 0.65));
      lower(THREE.MathUtils.smoothstep(time, 0.57, 1.32));
      if (lamp) {
        lift(THREE.MathUtils.smoothstep(time, 0.21, 0.94));
        pike.root.worldToLocal(hand.getWorldPosition(lamp.position));
      }
    },
    dispose() {
      if (lamp) { lamp.removeFromParent(); release(lamp); }
      for (const leave of reset) leave();
    },
  });
}
