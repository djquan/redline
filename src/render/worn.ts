import * as THREE from 'three';
import type { Stamps } from '../rules/stamps';
import { workBags, workPins } from './masterworks';
import { inkFind } from './ink';
import { release } from './assets';
import { handle, safetyVest, token } from './keepsakes';
import { swatch } from './wardrobe';
import { bellStreetKey, dial, earpiece, halfTicket, lunchTin, mailTube, mayBell, quilt, racingBand, radio, spareCoil, thermos, wraps } from './mementos';
import { exitMap, glare, mirror, overhead, punch, railSpike, rushHour, scratcher, turnstileCoat, turnstileCuff, umbrella, whistle } from './travel';

const brass = '#ffca59', leather = '#773c2d', red = '#c42637', navy = '#21364b';

/** The gold wings and red laces from the pair inside the Thornwood chest. */
function boot(side: number, express: boolean, green: boolean) {
  const { panel, round, finish } = swatch('express-boot');
  if (express) {
    round(leather, 0.19, 0.177, 0.25, 0, 0.036, 0.018);
    round('#3e2530', 0.194, 0.194, 0.058, 0, -0.101, 0.096).scale.z = 1.49;
    round(leather, 0.181, 0.191, 0.129, 0, -0.018, 0.093).scale.z = 1.52;
    round(red, 0.219, 0.207, 0.097, 0, 0.145, 0);
    round(brass, 0.224, 0.224, 0.028, 0, 0.197, 0);
    for (let i = 0; i < 3; i++) {
      panel(brass, 0.049, 0.047, 0.28 - 0.053 * i, side * 0.244, 0.126 - 0.046 * i, 0.034)
        .rotation.set(0.83 - 0.19 * i, -side * 0.83, 0);
    }
  } else {
    round('#1e7755', 0.19, 0.19, 0.072, 0, 0.075, 0);
    round('#9cf583', 0.194, 0.194, 0.038, 0, 0.099, 0);
  }
  for (let i = 0; i < 3; i++) {
    panel(green ? '#56ef74' : '#ff5232', 0.16, 0.033, 0.085, 0, 0.105 - i * 0.049, 0.18 + 0.054 * i, i % 2 ? -0.24 : 0.24);
  }
  if (green) {
    for (const d of [-1, 1]) panel('#8efe80', 0.147, 0.055, 0.046, d * 0.069, 0.123, 0.215, d * 0.36);
    round('#36c066', 0.048, 0.051, 0.062, 0, 0.12, 0.207);
  }
  const shoe = finish();
  // The foot bone points diagonally down toward the toes.
  shoe.rotation.x = -2.374;
  return shoe;
}

function badge() {
  const { panel, finish } = swatch('authority-badge');
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    panel(brass, 0.163 - i * 0.028, 0.041, 0.041, d * (0.134 - i * 0.015), 0.056 - i * 0.046, 0, 0.23 * d);
  }
  for (const [paint, scale, z] of [[brass, 1, 0], ['#0a7076', 0.78, 0.031]] as const) {
    panel(paint, 0.261 * scale, 0.183 * scale, 0.067, 0, 0.022, z);
    panel(paint, 0.187 * scale, 0.187 * scale, 0.067, 0, -0.058 * scale, z, Math.PI / 4);
  }
  for (const d of [-1, 1]) panel('#fff5c3', 0.035, 0.154, 0.028, d * 0.038, 0, 0.072, d * 0.34);
  panel('#fff5c3', 0.112, 0.033, 0.028, 0, -0.012, 0.079);
  return finish();
}

function lantern() {
  const { panel, round, cord, finish } = swatch('track-lamp');
  cord(leather, 0.028, [[-0.08, 0.1, 0], [0, 0.257, -0.08], [0.08, 0.1, 0]]);
  // A bright lens reads in the tunnels without a dynamic light per wearer.
  const glass = round('#ffe37a', 0.139, 0.139, 0.225, 0, 0, 0).material;
  if (glass instanceof THREE.MeshStandardMaterial) glass.color.multiplyScalar(4);
  for (const d of [-1, 1]) {
    round(navy, 0.161, 0.162, 0.066, 0, 0.134 * d, 0);
    round(brass, 0.16, 0.16, 0.028, 0, 0.108 * d, 0);
    for (const z of [-0.097, 0.097]) panel(navy, 0.032, 0.211, 0.032, d * 0.105, 0, z);
  }
  round(red, 0.088, 0.141, 0.062, 0, 0.198, 0);
  panel(leather, 0.135, 0.148, 0.214, 0, 0.171, -0.108);
  return finish();
}

function aidKit() {
  const { panel, round, finish } = swatch('aid-kit');
  panel('#85452c', 0.475, 0.357, 0.177, 0, 0, 0);
  panel('#b9592c', 0.477, 0.124, 0.223, 0, 0.109, 0);
  panel(leather, 0.178, 0.145, 0.188, 0, 0.168, -0.079);
  for (const d of [-1, 1]) {
    panel('#512d29', 0.053, 0.379, 0.235, d * 0.165, 0, 0);
    round(brass, 0.032, 0.032, 0.031, d * 0.165, 0.006, 0.123).rotation.x = Math.PI / 2;
  }
  panel('#fa91a4', 0.148, 0.055, 0.033, 0.088, 0.18, 0.043, 0.26);
  panel('#ffefd7', 0.215, 0.069, 0.035, 0, 0, 0.119);
  panel('#ffefd7', 0.069, 0.215, 0.035, 0, 0, 0.119);
  return finish();
}

function glove(left: boolean) {
  const { round, panel, finish } = swatch('nurse-glove');
  round('#c5e8f4', 0.149, 0.143, 0.189, 0, 0.082, 0);
  if (left) {
    // The owner recognizes a scorch on this cuff when the gloves are returned.
    panel('#8d4a2e', 0.116, 0.089, 0.112, 0.094, -0.063, 0.098, 0.31);
    panel('#482631', 0.089, 0.059, 0.086, 0.118, -0.071, 0.104, -0.13);
  }
  round('#ddf6fd', 0.119, 0.15, 0.07, 0, 0.202, 0);
  round('#328692', 0.161, 0.16, 0.101, 0, -0.037, 0);
  round('#e9ffff', 0.167, 0.167, 0.027, 0, -0.076, 0);
  for (const d of [-1, 1]) {
    panel('#17728b', 0.031, 0.127, 0.039, d * 0.147, 0.083, 0);
    panel('#17728b', 0.031, 0.039, 0.127, d * 0.147, 0.083, 0);
  }
  return finish();
}

function guide() {
  const { panel, finish } = swatch('pocket-guide');
  panel('#ffe9b2', 0.318, 0.391, 0.099, 0, 0, 0);
  for (const z of [-0.064, 0.064]) panel('#0a6974', 0.34, 0.42, 0.036, 0, 0, z);
  panel('#143e4b', 0.066, 0.42, 0.175, -0.149, 0, 0);
  panel('#f3d9a0', 0.216, 0.105, 0.018, 0.012, 0.103, 0.085);
  panel(red, 0.049, 0.132, 0.022, -0.067, -0.257, 0);
  panel(leather, 0.398, 0.091, 0.211, 0, -0.061, 0);
  panel(brass, 0.059, 0.059, 0.031, 0, -0.061, 0.107, 0.785);
  panel('#ffb131', 0.045, 0.4, 0.052, 0.159, 0.064, 0.052);
  return finish();
}

function slip() {
  const { panel, round, finish } = swatch('ticket-holder');
  panel(navy, 0.395, 0.257, 0.042, 0, 0, 0);
  panel('#ffe6a7', 0.361, 0.214, 0.035, 0, 0, 0.024);
  panel(red, 0.361, 0.071, 0.035, 0, 0.073, 0.034);
  round(red, 0.046, 0.046, 0.028, 0.109, -0.033, 0.043).rotation.x = Math.PI / 2;
  for (const y of [-0.01, -0.054]) panel(leather, 0.168, 0.021, 0.027, -0.065, y, 0.046);
  panel(brass, 0.087, 0.113, 0.063, 0, 0.143, 0.018);
  return finish();
}

function redThread() {
  const { round, cord, oval, finish } = swatch('two-knots');
  const thread = '#fb253e', gold = '#ffb848';
  round(thread, 0.194, 0.195, 0.091, 0, 0.203, 0);
  round(gold, 0.198, 0.198, 0.018, 0, 0.203, 0);
  for (const side of [-1, 1]) {
    cord(thread, 0.029, [[0, 0.21, 0.184], [side * 0.113, 0.29, 0.22], [side * 0.135, 0.226, 0.21], [0, 0.2, 0.198]]);
    cord(thread, 0.024, [[0, 0.19, 0.2], [side * 0.046, 0.117, 0.216], [side * 0.092, 0.035, 0.237]]);
  }
  oval(gold, 0.059, 0.06, 0.05, 0, 0.214, 0.241);
  return finish();
}

function liveWire() {
  const { round, panel, finish } = swatch('wire-wrap');
  round(navy, 0.176, 0.178, 0.23, 0, 0.153, 0);
  for (let i = 0; i < 3; i++) {
    const ring = round(['#e13729', '#3fdbff', '#1779ce'][i]!, 0.196, 0.196, 0.05, 0, 0.082 + i * 0.067, 0);
    ring.rotation.z = 0.087;
  }
  for (const d of [-1, 1]) {
    panel(brass, 0.077, 0.172, 0.071, d * 0.18, 0.158, 0);
    panel('#fffbb9', 0.051, 0.086, 0.092, d * 0.193, 0.168, 0);
  }
  return finish();
}

function foxStitch() {
  const { round, panel, oval, finish } = swatch('fox-knot');
  const red = '#ec5526', pale = '#ffdf95', black = '#261620';
  round(red, 0.162, 0.16, 0.069, 0, 0.116, 0);
  round(pale, 0.164, 0.165, 0.016, 0, 0.117, 0);
  for (const side of [-1, 1]) {
    panel(red, 0.082, 0.13, 0.04, 0.155, 0.165, side * 0.072, 0.13 * side).rotation.x = side * 0.26;
    oval(pale, 0.032, 0.05, 0.055, 0.177, 0.089, side * 0.042);
    oval(black, 0.016, 0.018, 0.017, 0.208, 0.12, side * 0.049);
  }
  oval(red, 0.051, 0.068, 0.114, 0.149, 0.125, 0);
  oval(black, 0.023, 0.021, 0.022, 0.207, 0.061, 0);
  return finish();
}

function matchSafe() {
  const { panel, oval, finish } = swatch('match-safe');
  panel('#914128', 0.195, 0.22, 0.068, 0, -0.016, 0);
  panel('#ffb856', 0.218, 0.044, 0.079, 0, 0.083, 0);
  panel('#fff2bc', 0.029, 0.136, 0.019, -0.01, -0.046, 0.038, -0.42);
  oval('#fd4c32', 0.03, 0.039, 0.024, 0.023, 0.018, 0.05);
  return finish();
}

function hopscotchPin() {
  const { panel, round, finish } = swatch('hopscotch-pin');
  panel('#218e89', 0.26, 0.19, 0.05, 0, 0, 0);
  panel(brass, 0.28, 0.034, 0.065, 0, 0.1, 0);
  panel(brass, 0.162, 0.012, 0.019, 0, 0.168, 0);
  panel(navy, 0.265, 0.016, 0.064, 0, -0.086, 0);
  panel(brass, 0.257, 0.009, 0.008, 0, -0.014, 0.027);
  panel(red, 0.049, 0.031, 0.012, 0, -0.045, 0.029);
  for (const x of [-0.061, 0.061]) {
    panel(brass, 0.012, 0.063, 0.018, x * 0.54, 0.14, 0, -Math.sign(x) * 0.66);
    round(brass, 0.015, 0.015, 0.01, x, -0.099, 0.034).rotation.x = Math.PI / 2;
    panel('#164950', 0.104, 0.088, 0.019, x, 0.032, 0.024);
    panel('#fff4bd', 0.093, 0.076, 0.025, x, 0.032, 0.029);
    round(navy, 0.042, 0.042, 0.064, x, -0.092, 0).rotation.x = Math.PI / 2;
    round(brass, 0.021, 0.021, 0.028, x, -0.04, 0.034).rotation.x = Math.PI / 2;
  }
  return finish();
}

const fasteners = [
  ...workPins,
  ['skipper', hopscotchPin],
  ['last-match', matchSafe],
  ['badge', badge], ['token', token], ['transfer', slip], ['sneer', glare], ['scratcher', scratcher], ['whistle', whistle],
  ['half-ticket', halfTicket], ['compass', () => dial(false)], ['minute', () => dial(true)],
] as const;
function doorstop() {
  const { panel, finish } = swatch('sylvie-wedge');
  for (let i = 0; i < 5; i++) {
    const h = 0.054 * (i + 1);
    panel(i === 0 ? '#b5e892' : '#168461', 0.068, h, 0.14, (i - 2) * 0.067, h / 2 - 0.125, 0);
    panel('#104736', 0.048, 0.014, 0.13, (i - 2) * 0.067, h - 0.121, 0);
  }
  panel('#f7c455', 0.036, 0.3, 0.164, 0.115, 0, 0);
  return finish();
}

const baggage = [
  ...workBags,
  ['doorstop', doorstop],
  ['kit', aidKit], ['lantern', lantern], ['punch', punch], ['exits', exitMap],
  ['radio', radio], ['thermos', thermos], ['coil', spareCoil], ['tiffin', lunchTin],
  ['front-key', () => bellStreetKey(true)], ['back-stair-key', () => bellStreetKey(false)], ['reins', mayBell],
] as const;

/** The glove box takes the actual piece off its wearer for inspection.
 * A paired item needs only the half which takes the ink. */
export function looseFind(id: string, otherGlove = false) {
  const carried = [...fasteners, ...baggage].find(([key]) => key === id);
  if (carried) return carried[1]();
  switch (id) {
    case 'coat': return turnstileCoat(false);
    case 'vest': return safetyVest();
    case 'dash': return rushHour().collar;
    case 'shoulder': return guide();
    case 'blindspot': return mirror();
    case 'overhead': return overhead();
    case 'spark': return liveWire();
    case 'fox-stitch': return foxStitch();
    case 'gloves': return glove(otherGlove);
    case 'maul': return railSpike(false);
    case 'umbrella': return umbrella();
    case 'deadman': return handle();
  }
}

/** Only worn gear is attached. It stays on the rig through weapon swaps,
 * movement, knockdowns and dialogue, without touching either hand slot. */
export function fitFinds(root: THREE.Object3D, ids: readonly string[], shirt: string, stamps?: Stamps) {
  const parts: THREE.Object3D[] = [], covered: THREE.Object3D[] = [];
  const has = (id: string) => ids.includes(id);
  const scarf = has('dash') ? rushHour() : undefined;
  const wear = (id: string, piece: THREE.Group, bone = 'chest') => {
    piece.name = 'worn-' + id;
    const stamp = stamps?.[id];
    // The coat and gloves have matching parts on more than one bone.
    if (stamp && !parts.some(part => part.name === piece.name)) inkFind(piece, id, stamp);
    // Pins and cuffs already fall inside the wearer's shadow.
    if (bone !== 'chest' || !['coat', 'vest', 'umbrella', 'maul', 'quilt', 'mail-tube'].includes(id)) {
      for (const child of piece.children) child.castShadow = false;
    }
    root.getObjectByName(bone)!.add(piece);
    parts.push(piece);
    return piece;
  };
  if (has('coat') || has('quilt')) {
    root.traverse(part => {
      if (part.visible && /_(Cape|Cloak)$/.test(part.name)) {
        covered.push(part);
        part.visible = false;
      }
    });
  }
  if (has('coat')) {
    wear('coat', turnstileCoat(has('vest')));
    if (!has('overhead')) wear('coat', turnstileCuff(), 'lowerarml');
    if (!has('spark')) wear('coat', turnstileCuff(), 'lowerarmr');
  }
  if (has('vest') || has('coat')) {
    for (const name of ['eleven-buckles', 'trackers-mantle', 'labelled-pockets']) {
      const under = root.getObjectByName(name);
      if (under?.visible) { under.visible = false; covered.push(under); }
    }
    if (has('vest')) wear('vest', safetyVest());
  }
  const mantle = root.getObjectByName('trackers-mantle')?.visible;
  const braids = root.getObjectByName('forge-braids')?.visible;
  for (const side of [-1, 1]) {
    const suffix = side < 0 ? 'r' : 'l';
    if (has('boots') || has('green-laces')) {
      wear(has('boots') ? 'boots' : 'green-laces', boot(side, has('boots'), has('green-laces')), 'foot' + suffix);
    }
    if (has('gloves')) wear('gloves', glove(side > 0), 'hand' + suffix);
    if (has('wraps')) wear('wraps', wraps(has('gloves')), 'hand' + suffix);
  }
  if (has('fox-stitch')) {
    const loop = wear('fox-stitch', foxStitch(), 'handl');
    if (has('wraps') || has('gloves')) loop.scale.set(1.24, 1, 1.24);
  }
  if (has('band')) {
    const band = wear('band', racingBand(), 'handl');
    if (has('wraps') || has('gloves')) band.scale.set(1.24, 1, 1.24);
  }
  if (has('earpiece')) {
    const receiver = wear('earpiece', earpiece(), 'head');
    receiver.scale.setScalar(0.776);
    receiver.position.set(0.515, 0.328, 0.064);
    receiver.rotation.y = -0.203;
  }
  if (has('knots')) {
    const thread = wear('knots', redThread(), 'lowerarmr');
    if (has('spark') || has('coat')) thread.scale.set(1.18, 1, 1.18);
  }
  if (has('spark')) {
    const coil = wear('spark', liveWire(), 'lowerarmr');
    if (mantle) coil.position.y = 0.079;
  }
  if (has('overhead')) {
    const wire = wear('overhead', overhead(), 'lowerarml');
    if (mantle) wire.position.y = 0.079;
    wire.rotation.y = Math.PI;
  }
  if (scarf) {
    const collar = wear('dash', scarf.collar);
    if (mantle || has('vest')) collar.scale.set(1.16, 1, 1.16);
    if (has('vest') || root.getObjectByName('eleven-buckles')?.visible) collar.position.y = 0.126;
  }
  const depth = has('vest') ? 0.567 : mantle ? 0.616 : has('coat') ? 0.515 : 0.406;
  const lute = root.getObjectByName('travelling-lute')?.visible;
  const blanket = has('quilt') ? quilt(shirt) : undefined;
  if (blanket) {
    wear('quilt', blanket.shoulder);
    if (mantle || has('vest') || has('coat')) blanket.shoulder.position.z = -0.097;
  }
  if (has('mail-tube')) {
    const tube = wear('mail-tube', mailTube());
    const loaded = lute || has('quilt') || has('umbrella') || has('maul');
    tube.position.set(lute ? -0.233 : 0, loaded ? -0.188 : -0.098, loaded ? -0.817 : -0.641);
    tube.rotation.x = blanket ? 0.244 : 0.127;
    tube.rotation.z = lute || has('maul') ? 0.955 : -0.978;
  }
  if (has('umbrella')) {
    const roll = wear('umbrella', umbrella());
    roll.position.set(lute ? -0.33 : 0, lute ? 0.23 : 0.052, mantle || lute ? -0.77 : -0.657);
    roll.rotation.z = lute ? -0.81 : 0.78;
  }
  if (has('maul')) {
    const spike = wear('maul', railSpike(!!lute || has('umbrella')));
    spike.position.set(lute ? -0.29 : 0, 0.062, has('umbrella') || lute ? -0.923 : mantle ? -0.71 : -0.596);
    spike.rotation.z = lute ? 0.71 : -0.83;
  }
  if (has('blindspot')) {
    const glass = wear('blindspot', mirror());
    glass.position.set(0.492, 0.042, depth - 0.206);
    glass.rotation.set(-0.19, 0.83, -0.43);
  }
  const pins = fasteners.filter(([id]) => has(id));
  for (const [i, [id, make]] of pins.entries()) {
    const left = i % 2 === 0 && (id !== 'whistle' || pins.length > 1);
    const x = i >= 2 && i === pins.length - 1 && pins.length % 2 ? 0 : left ? 0.206 : -0.223;
    const pin = wear(id, make());
    if (id === 'token') pin.scale.setScalar(0.465);
    if (id === 'whistle' || pins.length > 2) pin.scale.multiplyScalar(0.86);
    const y = braids || has('dash') ? -0.09 : id === 'whistle' ? 0.004 : 0.048;
    pin.position.set(x, i >= 2 ? -0.294 - Math.floor((i - 2) / 2) * 0.278 : y, braids ? 0.633 : depth + (id === 'whistle' ? 0.037 : 0));
    pin.rotation.set(-0.16, x * 0.92, id === 'transfer' || id === 'scratcher' ? 0.09 : 0);
  }
  if (has('deadman')) {
    const grip = wear('deadman', handle());
    grip.scale.setScalar(0.56);
    grip.position.set(-0.291, -0.224, depth + 0.047);
    grip.rotation.set(-0.18, -0.26, -0.62);
  }
  if (has('shoulder')) {
    const book = wear('shoulder', guide());
    book.position.set(0.349, -0.348, depth + 0.02);
    book.rotation.set(-0.151, 0.435, 0.183);
  }
  // Fill the free hip first. Larger kits hang behind the belt if both sides are occupied.
  const hip = has('vest') ? 0.456 : has('coat') ? 0.427 : 0.359;
  const belt: number[] = [];
  if (!has('deadman')) belt.push(-1);
  if (!has('shoulder')) belt.push(1);
  const carried = baggage.filter(([id]) => has(id));
  for (const [i, [id, make]] of carried.entries()) {
    const bag = wear(id, make());
    const side = belt[i];
    if (side) {
      bag.position.set(side * 0.309, -0.356, hip);
      bag.rotation.y = side * 0.47;
    } else {
      const back = i === belt.length ? -1 : 1;
      bag.position.set(back * 0.326, -0.341, -0.503);
      bag.rotation.y = Math.PI - back * 0.46;
    }
  }
  // Over-the-shoulder gear holds the blanket down while running.
  const free = blanket && !lute && !has('umbrella') && !has('maul') && !has('mail-tube');
  const flutter = free && scarf ? (dt: number, moving: boolean, reduced: boolean) => {
    scarf.flutter(dt, moving, reduced);
    blanket.flutter(dt, moving, reduced);
  } : free ? blanket.flutter : scarf?.flutter;
  return {
    flutter,
    dispose() {
      for (const part of parts) { part.removeFromParent(); release(part); }
      for (const base of covered) base.visible = true;
    },
  };
}
