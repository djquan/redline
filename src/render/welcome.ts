import * as THREE from 'three';
import type { Welcome } from '../story/welcome';
import { box, mat } from './solids';

// Chalk outlines fit within a 100-unit square. The second stroke is the colored detail.
const pictures: Record<Welcome, [string, string]> = {
  kettle: [
    'M33 39 Q29 11 50 12 Q71 11 67 39 M24 73 Q18 54 35 43 L65 43 Q82 54 76 73 Q51 83 24 73 M30 39 L70 39 M50 38 L50 32 M28 52 L8 42 L23 69 M72 52 L92 42 L77 69',
    'M13 31 Q21 27 13 18 M87 31 Q79 27 87 18 M38 62 Q50 51 62 62 Q49 72 38 62',
  ],
  moon: [
    'M19 39 Q38 83 81 39 Q55 94 19 39 M8 27 L18 41 M8 40 L18 41 M92 27 L82 41 M92 40 L82 41 M34 71 Q50 84 66 71',
    'M42 10 Q26 51 69 39 C53 66 10 38 42 10 M67 12 L67 26 M60 19 L74 19',
  ],
  mitten: [
    'M34 69 L19 49 C9 36 21 29 34 43 L34 28 C34 3 77 4 77 32 Q76 51 69 69 M30 70 L73 70 L73 83 L30 83 Z',
    'M35 31 L75 26 M35 42 L75 37 M34 54 L73 49 M43 73 L43 82 M60 73 L60 82',
  ],
  chair: [
    'M35 52 L35 22 Q50 17 65 22 L65 52 M31 52 L69 52 L69 61 L31 61 Z M36 62 L31 81 M64 62 L69 81 M36 36 L64 36',
    'M28 37 Q15 24 7 26 Q12 43 27 44 M12 39 Q14 53 26 52 M72 37 Q85 24 93 26 Q88 43 73 44 M88 39 Q86 53 74 52',
  ],
  pear: [
    'M50 29 C30 25 39 41 22 55 C-1 82 39 93 50 78 C61 93 101 82 78 55 C61 41 70 25 50 29 M50 28 Q51 17 60 9 M50 35 L50 78',
    'M49 25 Q28 30 27 12 Q45 11 49 25 M36 59 L39 65 M64 59 L61 65',
  ],
  nest: [
    'M11 49 Q53 73 89 49 M18 56 Q45 85 85 54 M18 45 L69 75 M82 45 L31 75 M9 59 Q53 87 91 59 M21 78 L41 69 M80 78 L60 68',
    'M35 44 C35 32 43 13 50 13 C58 13 66 32 66 44 C66 61 35 61 35 44 M48 27 L45 34',
  ],
};

export function welcomeChalk(symbol: Welcome) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2.56, 2.56);
  ctx.fillStyle = '#17383c';
  ctx.fillRect(0, 0, 100, 100);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [i, path] of pictures[symbol].entries()) {
    ctx.strokeStyle = !i ? '#fff5cf' : symbol === 'nest' ? '#72eaff' : '#ffc566';
    ctx.lineWidth = 4.5;
    ctx.stroke(new Path2D(path));
  }
  return canvas;
}

export function welcomeDrawing(symbol: Welcome) {
  const texture = new THREE.CanvasTexture(welcomeChalk(symbol));
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture });
}

export function welcomeBoard(loft: boolean, name?: string) {
  const g = new THREE.Group(), wood = mat('#ad6838'), chalk = mat('#ffda78');
  g.name = name ?? 'shopping-list';
  g.rotation.y = Math.PI / 2;
  if (loft) {
    g.position.set(0.69, 2.16, 10.22);
    g.scale.setScalar(0.73);
  } else g.position.set(0.19, 2.96, 12.36);
  box(g, 2.55, 2.51, 0.15, 0, -1.25, 0, wood);
  box(g, 2.56, 0.12, 0.37, 0, -1.27, 0.05, wood);
  box(g, 0.55, 0.1, 0.09, -0.52, -1.15, 0.19, chalk);
  const symbol = name?.slice('welcome-'.length) as Welcome | undefined;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.29, 2.29), symbol && Object.hasOwn(pictures, symbol)
    ? welcomeDrawing(symbol) : mat('#17383c'));
  face.name = g.name + '-face';
  face.position.z = 0.09;
  g.add(face);
  return g;
}
