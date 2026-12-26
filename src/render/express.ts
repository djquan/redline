import * as THREE from 'three';

/** A two-square length of warning paint. Keep both curbs and the direction
 * of travel legible even when the player can't see the red wash or pulse. */
export function expressWarning() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fa173a66';
  g.fillRect(0, 0, c.width, c.height);
  for (const y of [0, c.height - 15]) {
    g.fillStyle = '#371226';
    g.fillRect(0, y, c.width, 15);
    g.fillStyle = '#ffb351';
    for (let x = -16; x < 256; x += 32) {
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x + 15, y); g.lineTo(x + 26, y + 15); g.lineTo(x + 11, y + 15);
      g.fill();
    }
  }
  g.fillStyle = '#ff4458';
  for (const y of [15, c.height - 21]) g.fillRect(0, y, c.width, 6);
  g.lineJoin = g.lineCap = 'round';
  for (const y of [64, 192, 320]) {
    for (const x of [108, 131]) {
      g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 20, y); g.lineTo(x, y + 20);
      g.strokeStyle = '#5f1b28'; g.lineWidth = 15; g.stroke();
      g.strokeStyle = '#ffe5a3'; g.lineWidth = 8; g.stroke();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false });
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material);
  lane.name = 'express-warning';
  lane.renderOrder = 1;
  lane.visible = false;
  return lane;
}

/** The moving train is an apparition of the 8:47. Paint its passengers,
 * livery, vents and lights together so a whole train takes one draw. */
let paint: THREE.CanvasTexture | undefined;
function rollingStock() {
  if (paint) return paint;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  function rect(color: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = color; g.fillRect(x, y, w, h);
  }
  function lamp(x: number, y: number, r: number) {
    const light = g.createRadialGradient(x, y, 2, x, y, r);
    light.addColorStop(0, '#ffffff'); light.addColorStop(0.26, '#ffefb9');
    light.addColorStop(0.44, '#ffce7077'); light.addColorStop(1, '#ffc64500');
    g.fillStyle = light; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function pane(x: number, y: number, w: number, h: number, first?: number) {
    rect('#101c2d', x - 6, y - 6, w + 12, h + 12);
    const glow = g.createLinearGradient(x, y, x, y + h);
    glow.addColorStop(0, '#ffffdf'); glow.addColorStop(1, '#ffba69');
    g.fillStyle = glow; g.fillRect(x, y, w, h);
    if (first === undefined) return;
    for (let j = 0; j < 3; j++) {
      const cx = x + (j + 0.5) * w / 3, top = y + h * 0.41 + 9 * Math.sin(first * 11 + j * 5.7);
      g.fillStyle = (j + first) % 3 ? '#303546' : '#635462';
      g.beginPath();
      g.arc(cx, top, 13, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(cx - 23, y + h); g.lineTo(cx - 17, top + 15);
      g.quadraticCurveTo(cx, top + 5, cx + 17, top + 15);
      g.lineTo(cx + 23, y + h); g.fill();
    }
  }

  const trim = '#c1eff3', steel = '#718da6', dark = '#203349', red = '#fe4151';
  // Platform side, with a band of backlit passengers between two paired doors.
  rect(steel, 0, 0, 960, 232);
  rect(dark, 0, 13, 960, 116);
  rect(trim, 0, 0, 960, 9);
  rect(trim, 0, 129, 960, 4);
  rect(red, 0, 133, 960, 16);
  rect('#42546a', 0, 203, 960, 27);
  for (const y of [157, 168, 179, 190, 223]) rect('#9bdbe5', 0, y, 960, 3);
  for (const [i, x] of [26, 333, 493, 802].entries()) pane(x, 38, 132, 74, i);
  for (const x of [178, 646]) {
    rect('#101c2d', x, 11, 136, 204);
    for (const left of [x + 5, x + 70]) {
      rect('#a1b7c9', left, 16, 61, 193);
      pane(left + 10, 39, 41, 81);
      rect(red, left, 133, 61, 16);
      rect(dark, left + 27, 160, 6, 28);
    }
    rect('#ffdf83', x + 49, 14, 38, 9);
  }
  // Roof and the fluted shoulders.
  rect('#415d7a', 0, 240, 960, 288);
  for (let x = 18; x < 960; x += 48) rect('#6388a0', x, 240, 4, 288);
  for (const y of [247, 512]) rect(trim, 0, y, 960, 6);
  for (const x of [103, 388, 673]) {
    rect('#162e42', x, 303, 193, 170);
    rect('#8fb5ca', x, 294, 186, 172);
    for (const y of [306, 386]) {
      rect(dark, x + 10, y, 166, 68);
      for (let k = 0; k < 10; k++) rect('#597994', x + 18 + k * 16, y, 7, 68);
    }
  }
  // Cab and route glass.
  rect('#203349', 0, 544, 320, 256);
  rect(trim, 0, 544, 320, 7);
  rect('#0b1626', 72, 556, 176, 47);
  g.fillStyle = '#ffc561'; g.font = 'bold 44px monospace'; g.textAlign = 'center';
  g.fillText('8:47', 160, 595);
  for (const x of [14, 168]) {
    rect('#0c1725', x, 611, 138, 89);
    rect('#6c9cb0', x + 6, 617, 126, 76);
    rect('#1e3047', x + 6, 648, 126, 45);
    rect('#c5ffff', x + 6, 617, 126, 7);
  }
  rect(steel, 0, 707, 320, 76);
  rect(red, 0, 707, 320, 15);
  for (const x of [40, 280]) {
    rect(dark, x - 26, 727, 52, 43);
    lamp(x, 748, 44);
  }
  rect('#0e2130', 102, 762, 116, 38);
  // One pool of light for each headlamp and a fine copper wake on the rails.
  const pool = g.createLinearGradient(384, 0, 960, 0);
  pool.addColorStop(0, '#fff8c9ec'); pool.addColorStop(1, '#fff39a00');
  g.fillStyle = pool;
  g.beginPath(); g.moveTo(384, 661); g.lineTo(960, 546); g.lineTo(960, 794); g.lineTo(384, 679); g.fill();
  rect('#7ce3f3', 0, 812, 256, 12);
  rect('#183349', 0, 838, 256, 56);
  for (let x = 0; x < 256; x += 40) rect('#435672', x, 838, 9, 56);
  const wake = g.createLinearGradient(0, 0, 960, 0);
  wake.addColorStop(0, '#ff682000'); wake.addColorStop(1, '#ffcf70ee');
  g.fillStyle = wake; g.fillRect(0, 905, 960, 26);

  paint = new THREE.CanvasTexture(canvas);
  paint.colorSpace = THREE.SRGBColorSpace;
  return paint;
}

type Vertex = [number, number, number];

/** Only the three faces towards the fixed isometric camera should show
 * through a translucent car. Back windows would obscure the riders. */
export function nightExpress(span: number, depth: number, still: boolean) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  function panel(a: Vertex, b: Vertex, c: Vertex, d: Vertex, x: number, y: number, w: number, h: number) {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    indices.push(i, i + 1, i + 2, i + 2, i + 3, i);
    for (const [u, v] of [[x + 1, y + 1], [x + w - 1, y + 1], [x + w - 1, y + h - 1], [x + 1, y + h - 1]] as const) {
      uv.push(u / 1024, 1 - v / 1024);
    }
  }

  const half = depth * 0.368, roof = half - 0.19, length = 13;
  const cars = still ? Math.ceil(span / length) : 3;
  if (!still) for (const z of [-half * 0.72, half * 0.72]) {
    panel([0, 0.15, z - 1.6], [8, 0.15, z - 1.6], [8, 0.15, z + 1.6], [0, 0.15, z + 1.6], 384, 544, 576, 252);
    panel([-length * cars - 6, 0.2, z - 0.12], [-2, 0.2, z - 0.12], [-2, 0.2, z + 0.12], [-length * cars - 6, 0.2, z + 0.12], 0, 905, 960, 26);
  }
  for (let i = cars - 1; i >= 0; i--) {
    const end = -i * length, start = end - length + 0.49;
    if (i) {
      const join = end + 0.49;
      panel([end, 3.35, half], [join, 3.35, half], [join, 0.22, half], [end, 0.22, half], 0, 838, 256, 56);
      panel([end, 3.58, roof], [join, 3.58, roof], [join, 3.35, half], [end, 3.35, half], 0, 838, 256, 56);
      panel([end, 3.58, -roof], [join, 3.58, -roof], [join, 3.58, roof], [end, 3.58, roof], 0, 838, 256, 56);
    }
    panel([start, 3.35, half], [end, 3.35, half], [end, 0.22, half], [start, 0.22, half], 0, 0, 960, 232);
    panel([start, 3.58, roof], [end, 3.58, roof], [end, 3.35, half], [start, 3.35, half], 0, 812, 256, 12);
    panel([start, 3.58, -roof], [end, 3.58, -roof], [end, 3.58, roof], [start, 3.58, roof], 0, 240, 960, 288);
  }
  panel([0, 3.58, roof], [0, 3.58, -roof], [0, 0.22, -half], [0, 0.22, half], 0, 544, 320, 256);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    map: rollingStock(), depthWrite: false, depthTest: false, transparent: true,
    toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true,
  });
  const train = new THREE.Mesh(geometry, material);
  train.name = 'night-express';
  train.renderOrder = 2;
  const tick = (t: number) => {
    train.position.x = still ? (span + cars * length) / 2 : -length / 2 + t * (span + length * 5);
    const inView = THREE.MathUtils.smoothstep(t, 0, 0.09) * (1 - THREE.MathUtils.smoothstep(t, still ? 0.42 : 0.84, still ? 0.71 : 1));
    material.opacity = inView * (still ? 0.48 : 0.7);
  };
  tick(0);
  return { train, tick };
}
