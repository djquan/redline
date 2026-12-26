import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Pt } from '../rules/grid';
import { UNIT } from './ground';
import { CAMERA_OFFSET } from './projection';

/** One rubber coil, a striped collar, and the two exposed copper leads. */
function cable() {
  const parts: THREE.BufferGeometry[] = [];
  function tube(points: THREE.Vector3[], segments: number, radius: number, tint: string) {
    const path = new THREE.CatmullRomCurve3(points);
    const g = new THREE.TubeGeometry(path, segments, radius, 6);
    const rgb = new THREE.Color(tint), colors = new Float32Array(g.attributes.position!.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(g);
  }
  const loop = Array.from({ length: 24 }, (_, i) => {
    const theta = i * 0.46, r = 0.67 - 0.012 * i;
    return new THREE.Vector3(Math.cos(theta) * r, 0.095 + i * 0.004, Math.sin(theta) * r);
  });
  const end = new THREE.Vector3(0, 0.42, 0);
  tube([...loop, end], 48, 0.09, '#222636');
  for (const i of [1, 3, 8, 10]) tube(loop.slice(i, i + 2), 3, 0.096, '#ffb32e');
  tube([end.clone().lerp(loop.at(-1)!, 0.33), end], 2, 0.115, '#ffae37');
  for (const sign of [-1, 1]) tube([end, new THREE.Vector3(sign * 0.12, 0.55, 0), new THREE.Vector3(sign * 0.15, 0.58, 0.07)], 4, 0.032, '#ffd8a0');
  return mergeGeometries(parts)!;
}

/** Copper corners show the exact square. A bolt above it faces the player,
 * even at the zoom levels where a wire is only a couple of pixels wide. */
function transfer(bolt: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d')!;
  const pool = c.createRadialGradient(64, 64, 9, 64, 64, 64);
  pool.addColorStop(0, bolt ? '#91faff' : '#7efcffdd');
  pool.addColorStop(0.63, bolt ? '#38cfff99' : '#20c0ffac');
  pool.addColorStop(1, '#1baaff00');
  c.fillStyle = pool; c.fillRect(0, 0, 128, 128);
  if (bolt) {
    c.beginPath();
    c.moveTo(80, 9); c.lineTo(31, 71); c.lineTo(59, 71);
    c.lineTo(44, 119); c.lineTo(99, 51); c.lineTo(70, 51); c.closePath();
    c.lineJoin = 'round';
    c.lineWidth = 12; c.strokeStyle = '#083550'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#60eeff'; c.stroke();
    c.fillStyle = '#ffffed'; c.fill();
  } else {
    c.translate(64, 64);
    for (let i = 0; i < 4; i++) {
      c.beginPath(); c.moveTo(-25, -56); c.lineTo(-56, -56); c.lineTo(-56, -25);
      c.lineWidth = 12; c.strokeStyle = '#172030'; c.stroke();
      c.lineWidth = 6; c.strokeStyle = '#ffc859'; c.stroke();
      c.rotate(Math.PI / 2);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
}

export function liveCables(cells: Pt[]) {
  const root = new THREE.Group();
  root.name = 'live-cables';
  root.renderOrder = 1;
  const coils = new THREE.InstancedMesh(cable(), new THREE.MeshStandardMaterial({ vertexColors: true }), cells.length);
  const warning = new THREE.InstancedMesh(new THREE.PlaneGeometry(UNIT, UNIT).rotateX(-Math.PI / 2), transfer(false), cells.length);
  const bolts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.14, 1.14).lookAt(CAMERA_OFFSET), transfer(true), cells.length);
  bolts.name = 'live-bolts';
  const matrix = new THREE.Matrix4();
  for (const [i, cell] of cells.entries()) {
    const x = (cell.x + 0.5) * UNIT, z = (cell.y + 0.5) * UNIT;
    coils.setMatrixAt(i, matrix.makeRotationY(cell.x * 2.4 + cell.y).setPosition(x, 0, z));
    warning.setMatrixAt(i, matrix.makeTranslation(x, 0.052, z));
    bolts.setMatrixAt(i, matrix.makeTranslation(x, 1.08, z));
  }
  root.add(coils, warning, bolts);
  function tick(t: number, still: boolean) {
    // The circuit hums, but never blinks out between frames.
    const wave = still ? 0 : Math.sin(t * 3.3);
    warning.material.opacity = 0.88 + wave * 0.1;
    bolts.material.opacity = 0.94 + wave * 0.06;
  }
  return { root, tick };
}
