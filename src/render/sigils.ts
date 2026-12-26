import * as THREE from 'three';
import { CAMERA_OFFSET } from './projection';

export type Sigil = 'ward' | 'eye' | 'moon' | 'sprig' | 'compass' | 'resonance';
const cache = new Map<Sigil | 'focus', THREE.CanvasTexture>();

/** Small heraldic signs in the same brass and enamel as the carriage.
 * The texture belongs to the alphabet and survives the individual cast. */
function sign(symbol: Sigil | 'focus') {
  const saved = cache.get(symbol);
  if (saved) return saved;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.scale(2, 2);
  g.translate(64, 64);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const ink = (path: string, color: string, edge = '#fff8cd', width = 2.5) => {
    const p = new Path2D(path);
    g.fillStyle = color;
    g.fill(p);
    if (width) { g.lineWidth = width; g.strokeStyle = edge; g.stroke(p); }
  };
  function star(x: number, y: number, r: number, color = '#fff6b9') {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    ink('M 0 -1 Q .1 -.1 .73 0 Q .1 .1 0 1 Q -.1 .1 -.73 0 Q -.1 -.1 0 -1', color, '', 0);
    g.restore();
  }
  g.shadowBlur = 11;
  g.shadowColor = '#8bd6ff';
  if (symbol === 'focus') {
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 55);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.45, '#ffffff88');
    glow.addColorStop(1, '#ffffff00');
    g.fillStyle = glow;
    g.fillRect(-56, -56, 112, 112);
    g.shadowColor = g.strokeStyle = '#fff';
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      g.rotate(Math.PI / 2);
      g.beginPath(); g.arc(0, 0, 37, 0.26, 1.31); g.stroke();
      star(0, 41, 16, '#fff');
    }
    star(0, 0, 31, '#fff');
  } else if (symbol === 'ward') {
    ink('M 0 -48 Q 13 -37 41 -32 L 38 1 Q 35 32 0 51 Q -35 32 -38 1 L -41 -32 Q -13 -37 0 -48 Z', '#2158a9b8', '#aff7ff', 4);
    ink('M 0 -40 Q 14 -29 33 -27 L 30 2 Q 26 27 0 42 Q -26 27 -30 2 L -33 -27 Q -14 -29 0 -40 Z', '#6ceaff36', '#fff9b9', 2);
    ink('M 0 -39 L 0 41 Q 26 25 30 1 L 33 -27 Q 14 -29 0 -39', '#99f6ff44', '', 0);
    star(0, -2, 28, '#ffffed');
    for (const s of [-1, 1]) star(48 * s, -8, 8);
  } else if (symbol === 'eye') {
    g.shadowColor = '#bb7eff';
    ink('M -47 0 Q 0 -48 47 0 Q 0 48 -47 0 Z', '#2e1649e0', '#efbaff', 4);
    ink('M 0 -20 Q 24 0 0 20 Q -24 0 0 -20', '#ac68e7', '#fff7d5');
    star(0, 0, 12);
    for (let i = 0; i < 2; i++) {
      ink('M -24 29 L -30 40 M 0 33 L 0 49 M 24 29 L 30 40', 'transparent', '#e4b1ff', 4);
      g.rotate(Math.PI);
    }
  } else if (symbol === 'moon') {
    g.shadowColor = '#a59aff';
    ink('M -8 -42 A 43 43 0 1 0 42 10 A 37 37 0 0 1 -8 -42', '#c1c9ffda');
    star(19, -17, 21);
    star(44, -29, 8);
  } else if (symbol === 'sprig') {
    g.shadowColor = '#29cc77';
    ink('M 0 34 Q -4 -2 -38 -2 Q -37 33 0 34 M 1 24 Q 5 -14 37 -22 Q 39 18 1 24', '#5bce8aeb', '#c3ffd3', 3);
    ink('M 0 45 Q -2 25 16 7 M 0 31 L -22 13', 'transparent', '#fffeca', 4);
    star(-10, -25, 20);
    star(18, -38, 7);
  } else if (symbol === 'resonance') {
    g.shadowColor = '#c794ff';
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      for (const x of [0, 15]) {
        g.translate(x, 0);
        ink('M 17 -28 Q 44 0 17 28', 'transparent', '#fff1fc', 4);
      }
      g.restore();
    }
    star(0, 0, 19);
  } else {
    g.shadowColor = '#ffba40';
    g.strokeStyle = '#ffe79b';
    g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.beginPath(); g.arc(0, 0, 36, 0.14, 0.65); g.stroke();
      star(0, 39, i % 2 ? 11 : 5);
    }
    star(0, 0, 32);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  cache.set(symbol, map);
  return map;
}

export function spellFocus(follow: (out: THREE.Vector3) => THREE.Vector3, color: string, still: boolean) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sign('focus'), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  sprite.name = 'spell-focus';
  const front = CAMERA_OFFSET.clone().setLength(0.23);
  const tick = (t: number) => {
    follow(sprite.position).add(front);
    const gather = THREE.MathUtils.smoothstep(t, 0.24, 1);
    sprite.scale.setScalar(still ? 1.1 : 1.78 - 0.94 * gather);
    sprite.material.opacity = (still ? 0.6 : 1) * THREE.MathUtils.smoothstep(t, 0, 0.4);
    if (!still) sprite.material.rotation = gather * Math.PI / 3;
  };
  tick(0);
  return { sprite, tick };
}

export function sigil(at: THREE.Vector3, kind: Sigil, still: boolean) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sign(kind), transparent: true, depthWrite: false, toneMapped: false,
  }));
  sprite.name = 'spell-' + kind;
  const size = kind === 'ward' ? 1.78 : kind === 'sprig' ? 1.15 : 1.26;
  // Set it just in front of the body, below the face and the health bar.
  sprite.position.copy(at).addScalar(0.61);
  sprite.position.y -= 0.32;
  const y = sprite.position.y;
  const tick = (t: number) => {
    const enter = THREE.MathUtils.smoothstep(t, 0, 0.21);
    sprite.material.opacity = enter * (1 - THREE.MathUtils.smoothstep(t, 0.48, 1));
    sprite.scale.setScalar(size * (still ? 1 : 0.58 + 0.42 * enter));
    if (kind === 'sprig' && !still) sprite.position.y = y + t * 0.62;
  };
  tick(0);
  return { sprite, tick };
}
