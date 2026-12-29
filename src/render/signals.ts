import * as THREE from 'three';
import type { Relay } from '../rules/relay';
import type { Signal } from '../rules/signals';
import { cellCenter } from './fx';
import { batchSolids, box, cyl, mat } from './solids';

const corner = -0.6;
export const signalCap = (at: Signal['at']) => cellCenter(at).add(new THREE.Vector3(corner, 1.8, corner));

/** A railway lantern sits on a corner so the square itself stays walkable. */
export function lantern({ at, lit }: Signal) {
  const group = new THREE.Group();
  group.name = lit ? 'signal-green' : 'signal-gold';
  group.position.copy(cellCenter(at));
  const iron = mat('#26313e'), trim = mat('#e6cca2');
  const light = new THREE.MeshBasicMaterial({ color: lit ? '#5affb4' : '#ffc342', toneMapped: false });
  const x = corner, z = corner;
  cyl(group, 0.18, 0.28, 0.2, x, 0, z, iron);
  cyl(group, 0.08, 0.1, 0.82, x, 0.15, z, trim);
  cyl(group, 0.31, 0.24, 0.18, x, 0.9, z, iron);
  cyl(group, 0.22, 0.22, 0.53, x, 1.08, z, light);
  cyl(group, 0.14, 0.34, 0.19, x, 1.61, z, iron);
  for (const side of [-1, 1]) {
    box(group, 0.10, 0.03, 1.8, 0.85 * side, 0.07, 0, light);
    box(group, 1.6, 0.03, 0.10, 0, 0.07, 0.85 * side, light);
  }
  // The floating diamond disappears once the lamp has been switched on.
  if (!lit) {
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), light);
    mark.scale.y = 1.65;
    mark.position.set(x, 2.54, z);
    group.add(mark);
  }
  return group;
}

/** Blue chevrons and two ratchet teeth. Keep the middle of each square clear for feet. */
export function winchFloor(at: Signal['at'], pulls: number) {
  const g = new THREE.Group();
  g.name = 'winch-' + pulls;
  g.position.copy(cellCenter(at));
  const rim = new THREE.MeshBasicMaterial({ color: '#66eaff', toneMapped: false });
  const lit = new THREE.MeshBasicMaterial({ color: '#fff3b5', toneMapped: false });
  const plate = mat('#184768', { emissive: '#062b49' });
  box(g, 1.88, 0.044, 1.88, 0, 0.035, 0, plate);
  for (const side of [-1, 1]) {
    box(g, 0.08, 0.02, 1.80, side * 0.87, 0.08, 0, rim);
    box(g, 1.8, 0.02, 0.08, 0, 0.08, 0.87 * side, rim);
    for (const z of [-0.43, 0.02]) box(g, 0.66, 0.026, 0.13, side * 0.255, 0.09, z, rim).rotation.y = -side * 0.55;
    const filled = pulls >= (side === -1 ? 1 : 2);
    box(g, 0.50, 0.04, 0.21, side * 0.33, 0.09, 0.55, filled ? lit : mat('#131d32'));
  }
  return batchSolids(g);
}

/** The drum sits at the intersection, so a figure can still stand on any tread. */
export function capstan(at: Signal['at'], pulls: number) {
  const g = new THREE.Group(), iron = mat('#28394f'), brass = mat('#ebb75d'), hemp = mat('#e7d5b1');
  g.name = 'gate-drum';
  g.position.copy(cellCenter(at, 0.1, 2));
  cyl(g, 0.48, 0.55, 0.2, 0, 0, 0, iron, 8);
  cyl(g, 0.33, 0.33, 0.72, 0, 0.18, 0, brass);
  for (let i = 0; i < 2 + pulls * 2; i++) cyl(g, 0.38, 0.38, 0.088, 0, 0.25 + 0.096 * i, 0, hemp);
  cyl(g, 0.47, 0.43, 0.15, 0, 0.88, 0, iron, 8);
  box(g, 1.57, 0.11, 0.14, 0, 1.02, 0, brass);
  for (const side of [-1, 1]) cyl(g, 0.09, 0.09, 0.29, side * 0.73, 1.12, 0, iron);
  g.rotation.y = 0.36 + pulls * 1.13;
  return batchSolids(g, [iron, brass, hemp]);
}

/** The drum travels with the carrier's feet, even when a shove interrupts the move. */
export function relayMarkers(group: THREE.Group, relay: Relay, feet: (id: string) => THREE.Vector3 | undefined) {
  const socket = new THREE.Group(), plug = new THREE.Group();
  socket.name = 'relay-socket';
  plug.name = 'relay-plug';
  group.add(socket, plug);
  socket.position.copy(cellCenter(relay.socket));
  const gold = new THREE.MeshBasicMaterial({ color: '#ffcd35', toneMapped: false });
  const blue = new THREE.MeshBasicMaterial({ color: '#50dfff', toneMapped: false });
  const dark = mat('#1d2336'), red = mat('#d12430');
  for (const [at, color] of [[plug, gold], [socket, blue]] as const) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.79, 0.93, 16), color);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.099;
    at.add(ring);
  }
  const tower = new THREE.Group();
  socket.add(tower);
  tower.position.set(0.55, 0, -0.55);
  box(tower, 0.67, 1.58, 0.51, 0, 0, 0, dark);
  box(tower, 0.83, 0.86, 0.56, 0, 0.94, 0, blue);
  for (const x of [-0.14, 0.14]) box(tower, 0.088, 0.43, 0.59, x, 1.14, 0, dark);
  const arrow = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), blue);
  arrow.position.y = 2.47;
  arrow.scale.y = 1.64;
  tower.add(arrow);
  const reel = new THREE.Group();
  reel.name = 'reel';
  plug.add(reel);
  reel.position.set(-0.51, 0, -0.44);
  cyl(reel, 0.38, 0.38, 0.64, 0, 0.18, 0, red, 12);
  for (const y of [0.13, 0.82]) cyl(reel, 0.49, 0.49, 0.13, 0, y, 0, dark, 12);
  for (let i = 0; i < 4; i++) cyl(reel, 0.42, 0.42, 0.054, 0, 0.26 + i * 0.15, 0, gold);
  const pins = new THREE.Group();
  pins.position.set(-0.5, 1.49, -0.38);
  plug.add(pins);
  box(pins, 0.55, 0.49, 0.35, 0, 0, 0, gold);
  for (const x of [-0.14, 0.14]) box(pins, 0.096, 0.35, 0.136, x, 0.47, 0, gold);
  box(pins, 0.13, 0.36, 0.13, 0, -0.33, 0, gold);
  const place = () => {
    plug.visible = !relay.connected;
    if (relay.connected) { blue.color.set('#6aff99'); arrow.visible = false; return; }
    const holder = relay.holder && feet(relay.holder.id);
    if (holder) plug.position.copy(holder);
    else plug.position.set(2 * relay.plug.x + 1, 0, 2 * relay.plug.y + 1);
    reel.visible = !holder;
    pins.position.set(holder ? -0.88 : -0.5, holder ? 1.82 : 1.49, holder ? 0.51 : -0.38);
  };
  place();
  return place;
}

/** The grooves turn inside the blue sleeve. The brass label is still visible at
 * the widest zoom. Keep the middle of the square open for the hero's feet. */
export function recordMarker(id: string) {
  const marker = new THREE.Group(), vinyl = new THREE.Group();
  marker.name = 'record-' + id;
  const blue = new THREE.MeshBasicMaterial({ color: '#5ae4ff', toneMapped: false });
  const label = new THREE.MeshBasicMaterial({ color: '#ffd677', toneMapped: false });
  const dark = mat('#142444'), paper = mat('#1674c3', { emissive: '#103270' });
  for (const s of [-1, 1]) {
    box(marker, 1.7, 0.035, 0.067, 0, 0.053, 0.85 * s, blue);
    box(marker, 0.067, 0.035, 1.7, 0.85 * s, 0.053, 0, blue);
  }
  marker.add(vinyl);
  vinyl.position.set(-0.48, 1.12, -0.5);
  vinyl.rotation.y = Math.PI / 4;
  const disk = new THREE.Group();
  vinyl.add(disk);
  disk.rotation.x = Math.PI / 2;
  cyl(disk, 0.55, 0.55, 0.05, 0, 0, 0, blue, 24);
  cyl(disk, 0.49, 0.49, 0.05, 0, 0.03, 0, dark, 24);
  cyl(disk, 0.19, 0.19, 0.02, 0, 0.085, 0, label);
  cyl(disk, 0.05, 0.05, 0.02, 0, 0.107, 0, dark);
  box(disk, 0.18, 0.016, 0.06, 0.34, 0.085, 0, blue);
  box(vinyl, 1.13, 0.38, 0.15, 0, -0.65, 0.06, paper);
  box(vinyl, 1.15, 0.048, 0.17, 0, -0.29, 0.065, blue);
  box(vinyl, 0.34, 0.045, 0.02, -0.24, -0.44, 0.14, label);
  return { marker, disk, vinyl };
}
