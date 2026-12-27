import * as THREE from 'three';
import type { Mate } from '../story/companions';
import type { BedStory } from '../story/blue-house';
import { ruthsDrawing } from './bedtime';
import { SLATE } from '../world/camp';
import { UNIT } from './ground';
import { batchSolids, box, cyl, mat } from './solids';
import { closeUp, e, frame, turn, type Performer } from './performance';

const blue = '#6ad1ff', white = '#ffebc0';

// Two different hands sign the gable. Brannoch draws his B like a pair of hinges.
const initials = {
  maren: 'M-17 20L-16 -20L0 7L15 -19L17 20',
  brannoch: 'M-14 -20V20M-14 -20H3C22 -20 19 0 2 0H-13M1 0C23 0 22 20 1 20H-14',
  grukka: 'M15 -13Q10 -23 -4 -19Q-18 -15 -16 4Q-12 25 9 18L15 14L16 2L1 4',
  pip: 'M-10 22L-15 -17Q6 -28 14 -13Q24 3 -10 6M-17 22L-3 20',
  fizzwick: 'M-14 20Q-8 14 -7 -19M-17 -13Q-5 -23 18 -18M-16 5Q-7 -1 9 0M11 15Q17 23 17 12',
  ilyrene: 'M-14 -20H14M0 -19V20M-14 20H14',
} satisfies Record<Mate, string>;

const signAt = [148, 211];

/** The same slate stays on the platform. Each bit of chalk can come back separately from the journal. */
export function blueHouse(artists: readonly string[]) {
  const stand = new THREE.Group(), board = new THREE.Group();
  stand.name = 'blue-house';
  const oak = mat('#934a27'), brass = mat('#ebae55'), dark = mat('#4d2923'), chalk = mat(blue);
  for (const x of [-0.74, 0.74]) {
    box(stand, 0.14, 1.35, 0.14, x, -0.04, -0.23, dark).rotation.x = 0.36;
    box(stand, 0.15, 1.2, 0.14, x, -0.025, 0.28, oak).rotation.x = -0.46;
  }
  board.position.y = 1.19;
  board.rotation.x = -0.48;
  box(board, 2.17, 1.69, 0.16, 0, -0.845, 0, oak);
  box(board, 2.2, 0.105, 0.27, 0, -0.87, 0.08, dark);
  const stick = box(board, 0.35, 0.07, 0.07, -0.58, -0.76, 0.15, chalk);
  stick.name = 'slate-chalk';
  stick.rotation.y = 0.1;
  for (const x of [-1.04, 1.04]) for (const y of [-0.78, 0.78]) {
    cyl(board, 0.034, 0.034, 0.04, x, y - 0.02, 0.086, brass, 7).rotation.x = Math.PI / 2;
  }
  const layer = (name: string, z: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const sheet = document.createElement('canvas');
    sheet.width = 512; sheet.height = 384;
    const g = sheet.getContext('2d')!;
    g.lineJoin = g.lineCap = 'round';
    draw(g);
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.5, 1, name === 'house-request' ? 96 : 1), new THREE.MeshBasicMaterial({ map, alphaTest: 0.27 }));
    mesh.position.z = z;
    mesh.name = name;
    mesh.visible = name === 'blue-slate';
    board.add(mesh);
  };
  layer('blue-slate', 0.088, g => {
    g.fillStyle = '#182531'; g.fillRect(0, 0, 512, 384);
    g.lineWidth = 3;
    for (let i = 0; i < 89; i++) {
      const x = i * 217 % 493, y = i * 47 % 384;
      g.strokeStyle = 'rgba(197,223,231,0.052)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22 + (i % 83), y - 11); g.stroke();
    }
    g.fillStyle = white; g.textAlign = 'center';
    g.font = '700 25px Overpass, sans-serif'; g.fillText('IF WE GET SPLIT UP', 178, 24);
    g.font = '700 37px Overpass, sans-serif'; g.fillText('MEET HERE', 178, 60);
    g.strokeStyle = white; g.lineWidth = 8;
    for (const [who, glyph] of Object.entries(initials)) {
      const x = signAt[artists.indexOf(who)];
      if (x === undefined) continue;
      g.save(); g.translate(x, 164); g.stroke(new Path2D(glyph)); g.restore();
    }
    g.fillStyle = '#eaae58'; g.fill(new Path2D('M180 155L186 164L180 173L174 164Z'));
    g.strokeStyle = blue; g.lineWidth = 10;
    g.stroke(new Path2D('M43 196L178 82L318 188M66 181L70 298L293 296L290 170M230 119L228 87L266 89L264 144M166 294L163 212L220 209L222 295'));
    g.lineWidth = 6;
    g.stroke(new Path2D('M95 204L139 201L141 247L96 249ZM117 202L118 248M96 225L140 224M248 74Q236 67 257 64'));
    g.fillStyle = white; g.beginPath(); g.arc(207, 257, 6, 0, 2 * Math.PI); g.fill();
  });
  const smith = signAt[artists.indexOf('brannoch')];
  if (smith !== undefined) layer('house-smudge', 0.091, g => {
    g.translate(smith, 164);
    g.strokeStyle = '#314152'; g.lineWidth = 14;
    g.stroke(new Path2D('M-21 -10L17 -17M-21 0L23 -8M-20 11L22 4M-19 19L19 14'));
    g.strokeStyle = '#596976'; g.lineWidth = 6; g.stroke(new Path2D(initials.brannoch));
    g.strokeStyle = '#74828b'; g.lineWidth = 3;
    g.stroke(new Path2D('M-24 -7L13 -13M-13 9L23 2M-8 18L21 13'));
  });
  layer('house-request', 0.094, g => {
    g.fillStyle = white; g.font = '700 36px Overpass, sans-serif';
    g.rotate(-0.035); g.fillText('M ST', 361, 72); g.fillText('ROOM', 347, 114); g.fillText('FOR US?', 327, 157);
    g.strokeStyle = '#f4a64f'; g.lineWidth = 9;
    g.stroke(new Path2D('M437 185L365 307M317 277L413 337M319 279L301 306M343 294L325 321M367 309L349 336M391 324L373 351M413 337L395 364'));
  });
  layer('house-path', 0.1, g => {
    g.lineWidth = 9; g.strokeStyle = blue;
    g.stroke(new Path2D('M165 296Q168 323 113 336T62 391M221 296Q270 332 195 355Q163 368 163 390'));
  });
  layer('house-light', 0.1, g => {
    g.fillStyle = '#ffcf55'; g.shadowBlur = 28; g.shadowColor = '#ff9f22';
    for (const [x, y, r] of [[368, 222, 20], [324, 236, 16]] as const) {
      g.strokeStyle = blue; g.lineWidth = 5; g.shadowBlur = 0;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.moveTo(x - 7, y + 3); g.quadraticCurveTo(x, y + 12, x + 7, y + 3); g.stroke();
      for (const dx of [-6, 6]) g.fillRect(x + dx, y - 6, 4, 4);
    }
    g.shadowBlur = 28;
    for (const x of [99, 121]) for (const y of [206, 228]) g.fillRect(x, y, 16, 17);
  });
  layer('house-curtains', 0.108, g => {
    g.fillStyle = '#ad3644';
    g.fill(new Path2D('M92 200H115L108 250L89 252ZM118 200H142L146 249L126 251Z'));
    g.lineWidth = 4; g.strokeStyle = '#f47c56';
    g.stroke(new Path2D('M104 202L99 247M130 202L136 245'));
    g.strokeStyle = white; g.lineWidth = 6;
    g.stroke(new Path2D('M85 199L150 197'));
  });
  stand.add(board);
  stand.rotation.y = Math.PI / 4;
  stand.position.set((SLATE.x + 0.5) * UNIT, 0, (SLATE.y + 0.5) * UNIT);
  return batchSolids(stand, [oak, brass, dark]);
}

export function turnSlate(set: THREE.Object3D, story: BedStory) {
  const slate = set.getObjectByName('blue-slate');
  if (!slate || slate.getObjectByName(story)) return;
  const map = new THREE.CanvasTexture(ruthsDrawing(story));
  map.colorSpace = THREE.SRGBColorSpace;
  const side = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.5), new THREE.MeshBasicMaterial({ map }));
  side.name = story;
  side.position.z = 0.04;
  slate.add(side);
}

/** The new address travels in the same prop journal as the drawing.
 * A note for someone who left stays halfway under the door. */
export function postAtSlate(set: THREE.Object3D, address?: string) {
  const slate = set.getObjectByName('blue-slate');
  if (!slate || slate.getObjectByName('house-note')) return;
  if (address) {
    const sheet = document.createElement('canvas');
    sheet.width = 600; sheet.height = 122;
    const g = sheet.getContext('2d')!;
    const metal = g.createLinearGradient(0, 0, 0, 122);
    metal.addColorStop(0, '#ffeb94'); metal.addColorStop(0.46, '#ffc663'); metal.addColorStop(1, '#bf6c28');
    g.fillStyle = metal;
    g.fillRect(0, 0, 600, 122);
    g.strokeStyle = '#763f21'; g.lineWidth = 4; g.strokeRect(7, 7, 586, 108);
    g.fillStyle = '#2b1921'; g.font = '900 74px Overpass, sans-serif'; g.textAlign = 'center';
    g.fillText(address, 300, 87, 510);
    for (const x of [27, 573]) { g.beginPath(); g.arc(x, 60, 8, 0, Math.PI * 2); g.fill(); }
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.23, 0.033), new THREE.MeshBasicMaterial({ map }));
    plate.name = 'house-address';
    plate.userData.address = address;
    plate.position.set(-0.386, -0.592, 0.037);
    slate.add(plate);
  }
  const letter = document.createElement('canvas');
  letter.width = 144; letter.height = 96;
  const g = letter.getContext('2d')!;
  g.fillStyle = '#ffedc8'; g.fillRect(0, 0, 144, 96);
  g.strokeStyle = '#914728'; g.lineWidth = 8; g.strokeRect(0, 0, 144, 96);
  g.stroke(new Path2D('M0 0L72 57L144 0M0 96L52 46M144 96L92 46'));
  g.fillStyle = '#ce2747'; g.beginPath(); g.arc(72, 57, 18, 0, Math.PI * 2); g.fill();
  const map = new THREE.CanvasTexture(letter);
  map.colorSpace = THREE.SRGBColorSpace;
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.133, 1, 48), new THREE.MeshBasicMaterial({ map }));
  note.name = 'house-note';
  // During a replay after delivery the close-up won't run again.
  note.visible = !address;
  note.position.set(-0.25, -0.433, 0.064);
  note.rotation.z = -0.1;
  slate.add(note);
}

export function atTheSlate(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, artists?: readonly [string, string]) {
  const slate = set.getObjectByName('blue-slate');
  if (!slate) return;
  slate.getWorldPosition(at);
  const a = artists && cast.get(artists[0])?.actor, b = artists && cast.get(artists[1])?.actor;
  if (!a || !b) {
    const note = slate.getObjectByName('house-note');
    const post = slate.getObjectByName('house-address') && note instanceof THREE.Mesh ? note : undefined;
    if (post) post.visible = true;
    const request = set.getObjectByName('house-request');
    const answered = set.getObjectByName('house-light')?.visible || set.getObjectByName('house-path')?.visible;
    const ink = !answered && request instanceof THREE.Mesh && request.geometry instanceof THREE.PlaneGeometry ? request.geometry : undefined;
    let elapsed = 0;
    return closeUp(cast, [], {
      featured: slate, framing: frame(2.6, 2.12),
      tick(dt, still) {
        elapsed += dt;
        if (post) {
          const tug = still ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.8, 1.08);
          post.position.y = -0.433 + tug * 0.133;
          post.geometry.setDrawRange(6 * Math.round(48 * tug), Infinity);
        }
        if (!ink) return;
        const rows = ink.parameters.heightSegments;
        ink.setDrawRange(0, 6 * Math.ceil(rows * (still ? 1 : Math.min(1, 0.43 + elapsed * 0.53))));
      },
      dispose() {
        ink?.setDrawRange(0, Infinity);
        if (post) post.visible = false;
      },
    });
  }
  const left = a.takeMark(at.x - 1.22, at.z + 1.58, 1.76, {});
  const right = b.takeMark(at.x + 1.58, at.z - 1.22, -0.2, {});
  const glance = turn(a, 'head', e(0.36, 0.31), e(0.02, 0.2));
  const reply = turn(b, 'head', e(0.02, -0.31), e(0.32, -0.12));
  at.y = Math.max(1.08, (a.labelHeight + b.labelHeight) * 0.25);
  let time = 0;
  return closeUp(cast, [a, b], {
    nameSide: 'above', featured: slate, framing: frame(6.32, 3.75),
    tick(dt, still) {
      time += dt;
      glance(still ? 1 : THREE.MathUtils.smoothstep(time, 0.24, 1.4));
      reply(still ? 1 : THREE.MathUtils.smoothstep(time, 0.97, 1.87));
    },
    dispose() { left(); right(); },
  });
}

/** A window onto the fire, drawn right on the tarmac between two lines of chalk. */
export function chalkRoad() {
  const road = new THREE.Group();
  road.name = 'chalk-road';
  road.position.set(20.6, 0.05, 13.4);
  road.rotation.y = Math.PI / 4;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 768;
  const g = sheet.getContext('2d')!;
  const home = new Path2D('M245 344L242 162L380 35L515 163L515 342Z');
  const glow = g.createRadialGradient(387, 271, 9, 387, 271, 190);
  glow.addColorStop(0, '#f69337'); glow.addColorStop(0.42, '#9e4429'); glow.addColorStop(1, '#151d39');
  g.fillStyle = glow;
  g.fill(home);
  g.save();
  g.clip(home);
  g.fillStyle = '#291e29';
  g.fill(new Path2D('M220 276L310 316L560 276L550 370H210Z'));
  for (const x of [266, 309, 466, 503]) {
    g.save(); g.translate(x, 323);
    g.scale(1, x < 300 || x > 490 ? 1.28 : 0.89);
    g.fill(new Path2D('M-8 0V-51H-39L-21 -99H-31L-15 -130H-22L0 -204L24 -130H15L35 -99H25L41 -51H8V0Z'));
    g.restore();
  }
  g.fill(new Path2D('M338 263L356 294H369L363 311H405L400 293H413L433 263Z'));
  g.fillStyle = '#ff922c';
  g.fill(new Path2D('M349 263Q323 236 351 198Q351 223 367 211Q399 177 380 133Q418 158 404 225L424 199Q441 235 419 263Z'));
  g.fillStyle = '#fff1a6';
  g.fill(new Path2D('M368 263Q355 245 379 230L392 201Q413 242 398 264Z'));
  g.restore();
  const marks = new Path2D('M219 182L380 35L545 189M242 165L245 344L515 342L515 163M253 343Q297 440 176 503T45 736M508 342Q484 426 586 488T724 729');
  g.lineCap = g.lineJoin = 'round';
  g.shadowBlur = 15; g.shadowColor = blue; g.strokeStyle = blue;
  g.lineWidth = 18; g.stroke(marks); g.strokeStyle = '#dafbff'; g.lineWidth = 5; g.stroke(marks);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 4.25), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  // The street itself is transparent at the edges. Paint the chalk after it.
  surface.renderOrder = 1;
  surface.rotation.x = -Math.PI / 2;
  surface.position.z = 1.25;
  road.add(surface);
  return road;
}

export function drawRoad(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, offerBed: boolean) {
  const child = cast.get('extra-rake')?.actor, mother = cast.get('extra-miriam')?.actor;
  const road = set.getObjectByName('chalk-road');
  if (!child || !mother || !road) return;
  const { x, z } = road.position;
  const archer = offerBed && cast.get('extra-aldis')?.actor;
  if (archer) {
    const a = archer.takeMark(x + 0.84, z - 1.23, -0.54, {});
    const b = mother.takeMark(x - 1.21, z + 0.88, 1.77, {});
    // Bring the stave across his knees so it clears his shoulder.
    const bow = archer.root.getObjectByName('bow');
    const tilt = bow?.rotation.z ?? 0;
    if (bow) bow.rotation.z = 2.26;
    const nod = turn(archer, 'head', e(0.06), e(0.58));
    at.set(x + 0.14, 1.05, z + 0.14);
    let time = 0;
    return closeUp(cast, [archer, mother], {
      featured: road, nameSide: 'above', framing: frame(5.36, 4.05),
      tick(dt, still) {
        time += dt;
        nod(still ? 1 : THREE.MathUtils.smoothstep(time, 0.7, 1.6));
      },
      dispose() { if (bow) bow.rotation.z = tilt; a(); b(); },
    }, archer);
  }
  const a = child.takeMark(x - 1.21, z + 0.88, 1.49, {
    'upperarml.quaternion': e(2.26, 0, -0.45),
  });
  const b = mother.takeMark(x + 0.84, z - 1.23, -0.16, {});
  const lift = turn(child, 'head', e(0.55, -0.26), e(-0.32, 0.34));
  const glance = turn(mother, 'head', e(0.49, -0.12), e(0.02, 0.35));
  at.set(x + 0.14, 0.74, z + 0.14);
  let time = 0;
  return closeUp(cast, [child, mother], {
    featured: road, nameSide: 'above', framing: frame(5.36, 4.72),
    tick(dt, still) {
      time += dt;
      lift(still ? 1 : THREE.MathUtils.smoothstep(time, 0.42, 1.13));
      glance(still ? 1 : THREE.MathUtils.smoothstep(time, 1.1, 1.96));
    },
    dispose() { a(); b(); },
  }, child);
}

export function firstBed(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, asleep: boolean) {
  const reader = cast.get('extra-aldis')?.actor;
  const mother = cast.get('extra-miriam')?.actor, child = cast.get('extra-rake')?.actor;
  if (!reader || !mother || !child) return;
  const { x, z } = reader.root.position;
  at.set(x + 0.14, 1.35, z - 0.23);
  const nod = turn(reader, 'head', e(0.26, -0.09), e(0.98, 0, -0.16));
  let time = 0;
  return closeUp(cast, [reader, mother, child], {
    nameSide: 'above', framing: frame(6.3, 4.12),
    tick(dt, still) {
      time += dt;
      nod(asleep ? still ? 1 : THREE.MathUtils.smoothstep(time, 0.05, 1.05) : 0);
    },
    dispose() {},
  }, child);
}
