import * as THREE from 'three';
import type { Pt } from '../rules/grid';

export const recordedFloor = () => markedFloor('recorded-floor', lightning);
export const photoFloor = () => markedFloor('photo-floor', viewfinder);

/** An interrupted red ring and lightning bolt. The gaps leave the movement grid readable. */
function lightning(g: CanvasRenderingContext2D) {
  g.fillStyle = '#b51936a3'; g.beginPath(); g.arc(0, 0, 76, 0, 2 * Math.PI); g.fill();
  for (let i = 0; i < 4; i++) {
    for (const [w, color] of [[15, '#591328'], [10, '#ff2542'], [3, '#ffe996']] as const) {
      g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(0, 0, 68, 0.075, 1.49); g.stroke();
    }
    g.rotate(Math.PI / 2);
  }
  g.rotate(-Math.PI / 4);
  g.beginPath(); g.moveTo(16, -54); g.lineTo(-29, 8); g.lineTo(-5, 8);
  g.lineTo(-16, 54); g.lineTo(29, -10); g.lineTo(4, -10); g.closePath();
  g.strokeStyle = '#71172a'; g.lineWidth = 7; g.stroke(); g.fillStyle = '#fff7b7'; g.fill();
}

function viewfinder(g: CanvasRenderingContext2D) {
  g.fillStyle = '#06304ab3';
  g.fillRect(-64, -64, 128, 128);
  for (let i = 0; i < 4; i++) {
    for (const [w, color] of [[23, '#092934'], [15, '#69efff'], [6, '#ecffff']] as const) {
      g.strokeStyle = color; g.lineWidth = w;
      g.beginPath(); g.moveTo(-23, -64); g.lineTo(-64, -64); g.lineTo(-64, -23); g.stroke();
    }
    g.rotate(Math.PI / 2);
  }
  g.rotate(-Math.PI / 4);
  g.scale(1.28, 1.28);
  g.fillStyle = '#352138';
  g.fillRect(-36, -20, 72, 48);
  g.fillStyle = '#f2ffff';
  g.fillRect(-31, -15, 62, 38);
  g.fillRect(-20, -25, 17, 14);
  g.fillStyle = '#352138';
  g.beginPath(); g.arc(0, 4, 14, 0, 2 * Math.PI); g.fill();
  g.fillStyle = '#fffbe1';
  g.beginPath(); g.arc(-4, 0, 4.5, 0, 2 * Math.PI); g.fill();
}

function markedFloor(name: string, paint: (g: CanvasRenderingContext2D) => void) {
  const root = new THREE.Group();
  root.name = name;
  root.visible = false;
  let stamp: THREE.MeshBasicMaterial | undefined;
  function material() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 160;
    const g = canvas.getContext('2d')!;
    g.translate(80, 80);
    paint(g);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  }
  let markers: THREE.InstancedMesh | undefined;
  const transform = new THREE.Matrix4();
  return { root, show(cells: readonly Pt[]) {
    root.visible = cells.length > 0;
    if (!root.visible) return;
    if (!markers || markers.instanceMatrix.count < cells.length) {
      if (markers) { root.remove(markers); markers.dispose(); markers.geometry.dispose(); }
      markers = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.95, 1.95), stamp ??= material(), cells.length);
      markers.frustumCulled = false;
      markers.renderOrder = 4;
      root.add(markers);
    }
    markers.count = cells.length;
    for (const [i, c] of cells.entries()) markers.setMatrixAt(i, transform.makeRotationX(-Math.PI / 2).setPosition(c.x * 2 + 1, 0.08, c.y * 2 + 1));
    markers.instanceMatrix.needsUpdate = true;
  }, tick(t: number, still: boolean) {
    if (root.visible && stamp) stamp.opacity = still ? 1 : 0.88 + 0.12 * Math.cos(4.7 * t);
  } };
}
