import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { steamRibbon } from './steam';
import { e, frame, reachWith, turn, type Performance, type Performer } from './performance';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** The price is printed on the back of the Christmas menu. */
export function clubMenu() {
  const menu = new THREE.Group();
  const back = printedFace('club-menu', new THREE.PlaneGeometry(3.12, 3.14), 800, 808, g => {
    const wine = '#591832', gold = '#e4ad53', paper = '#fff0c7';
    g.fillStyle = wine; g.fillRect(0, 0, 800, 808);
    g.strokeStyle = gold; g.lineWidth = 5; g.strokeRect(18, 18, 764, 772);
    g.fillStyle = paper; g.fillRect(39, 196, 722, 570);
    for (const x of [40, 760]) for (const y of [196, 765]) {
      g.fillStyle = wine; g.beginPath(); g.arc(x, y, 32, 0, 2 * Math.PI); g.fill();
      g.strokeStyle = gold; g.lineWidth = 3; g.stroke();
    }
    const line = (words: string, y: number, font: string, color = wine) => {
      g.fillStyle = color; g.font = font; g.textAlign = 'center'; g.fillText(words, 400, y, 645);
    };
    line('The Annuity Club', 115, 'bold 81px Alegreya, serif', paper);
    line('CHRISTMAS DINNER     •     A/C 006', 167, 'bold 34px Overpass, sans-serif', gold);
    line('One year of life', 301, 'italic 81px Alegreya, serif');
    line('in exchange for', 365, 'italic 52px Alegreya, serif');
    line('6 Plover Street', 466, 'bold 87px Alegreya, serif');
    g.fillStyle = '#b57134';
    for (const x of [112, 440]) g.fillRect(x, 521, 248, 4);
    g.save(); g.translate(400, 523); g.rotate(Math.PI / 4); g.fillRect(-12, -12, 24, 24); g.restore();
    line('Leave before dessert', 609, 'bold 58px Alegreya, serif');
    line('and the house reverts', 666, '53px Alegreya, serif');
    line('to the tenants.', 721, '53px Alegreya, serif');
  });
  menu.add(back);
  return closeup(menu, true, (_, lift) => {
    menu.rotation.set(0, 1.45 * (1 - lift), -0.029);
    menu.position.y = -0.41 * (1 - lift);
  });
}

/** On the two sideboards sit the ledger and the hot dish. Each dining
 * table has two covers facing each other on opposite corners. */
export function dinner(table: THREE.Group, service: number, tablePaints: readonly THREE.MeshStandardMaterial[]) {
  const white = mat('#fff6da'), gold = mat('#ebac48'), silver = mat('#c5e2ee'), dark = mat('#392c46');
  const wine = mat('#5e1335'), crust = mat('#a65327'), green = mat('#649562'), butter = mat('#ffd955');
  const flesh = mat('#ffcf7b');
  const paints = [white, gold, silver, dark, wine, crust, green, butter, flesh];
  const top = new THREE.Group();
  top.position.y = 1.21;
  table.add(top);
  function potato(name: string, x: number, z: number) {
    const meal = new THREE.Group();
    meal.name = name;
    meal.position.set(x, 0, z);
    meal.visible = false;
    top.add(meal);
    for (const side of [-1, 1]) {
      cyl(meal, 0.21, 0.16, 0.19, side * 0.14, 0.12, 0, crust, 7);
      cyl(meal, 0.17, 0.21, 0.08, side * 0.14, 0.31, 0, flesh, 7);
    }
    box(meal, 0.18, 0.075, 0.19, 0, 0.39, 0, butter).rotation.y = 0.3;
    batchSolids(meal, paints);
  }
  function plates(z: number) {
    for (let i = 0; i < 5; i++) {
      cyl(top, 0.52, 0.36, 0.12, 0, i * 0.115, z, white);
      cyl(top, 0.51, 0.51, 0.025, 0, i * 0.115 + 0.10, z, gold);
    }
  }
  if (service === 1) {
    plates(-1.13);
    const book = new THREE.Group();
    book.name = 'club-orders';
    book.position.z = 0.62;
    top.add(book);
    box(book, 1.53, 0.1, 1.78, 0, 0, 0, dark);
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group();
      leaf.position.set(s * 0.35, 0.14, 0);
      leaf.rotation.z = s * 0.11;
      box(leaf, 0.68, 0.14, 1.61, 0, 0, 0, white);
      for (let i = 0; i < 7; i++) {
        box(leaf, i === 6 ? 0.26 : 0.46, 0.01, 0.045, 0, 0.14, -0.56 + 0.18 * i, i ? dark : wine);
      }
      book.add(leaf);
    }
    box(book, 0.09, 0.04, 1.9, -0.03, 0.26, 0.18, wine);
    batchSolids(book, paints);
  } else if (service === 2) {
    plates(-1.18);
    const lid = new THREE.Group();
    lid.name = 'last-plate';
    lid.position.z = 0.63;
    top.add(lid);
    cyl(top, 0.88, 0.76, 0.11, 0, 0, 0.63, gold);
    cyl(top, 0.66, 0.6, 0.025, 0, 0.11, 0.63, white);
    potato('club-potato', 0, 0.63);
    cyl(lid, 0.71, 0.79, 0.33, 0, 0.14, 0, silver);
    cyl(lid, 0.38, 0.71, 0.32, 0, 0.47, 0, silver);
    cyl(lid, 0.14, 0.38, 0.09, 0, 0.79, 0, white);
    cyl(lid, 0.12, 0.11, 0.13, 0, 0.88, 0, gold);
    cyl(lid, 0.19, 0.19, 0.1, 0, 1.01, 0, gold, 8);
    batchSolids(lid, paints);
  } else {
    cyl(top, 0.18, 0.29, 0.12, 0, 0, 0, gold);
    cyl(top, 0.09, 0.1, 0.77, 0, 0.12, 0, white);
    cyl(top, 0.006, 0.1, 0.24, 0, 0.89, 0, glow('#ffb42a', 1.6), 5);
    for (const s of [-1, 1]) {
      const x = 0.32 * s, z = 0.99 * s;
      cyl(top, 0.47, 0.37, 0.065, x, 0, z, gold);
      cyl(top, 0.425, 0.40, 0.054, x, 0.065, z, white);
      box(top, 0.63, 0.033, 0.065, x, 0, z + 0.57 * s, silver);
      box(top, 0.22, 0.035, 0.13, x - 0.22 * s, 0, z + 0.57 * s, silver);
      cyl(top, 0.16, 0.09, 0.37, -x, 0, z + s * 0.35, gold, 8);
      cyl(top, 0.13, 0.14, 0.016, -x, 0.37, z + s * 0.35, wine, 8);
      if (service === 4 && s === -1) {
        const napkin = box(top, 0.62, 0.12, 0.4, x, 0.12, z, white);
        napkin.name = 'joe-place';
        potato('joe-supper', x, z);
      } else {
        cyl(top, 0.18, 0.23, 0.19, x, 0.12, z, crust, 7);
        cyl(top, 0.08, 0.11, 0.09, x + 0.13, 0.12, z + 0.19, green, 6);
      }
    }
  }
  return batchSolids(table, [...tablePaints, ...paints]);
}

/** Joe has spent a century leaning over other people's suppers. */
export function firstBite(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, answer: boolean): Performance | undefined {
  const joe = cast.get('extra-joe')?.actor;
  const spud = set.getObjectByName('joe-supper');
  if (!joe || !spud?.visible) return;
  const steam = new THREE.Group();
  spud.add(steam);
  const curl = steamRibbon(steam, 'hot-potato', 0, 0, 0);
  steam.scale.setScalar(0.45);
  steam.position.y = 0.42;
  spud.getWorldPosition(at);
  at.lerp(joe.root.position, 0.59);
  at.y = 1.64;
  const look = turn(joe, 'head', e(-0.15, 0.14, 0.08), e(-0.44, 0.5, -0.08));
  const chair = joe.root.position.clone(), plate = spud.position.clone();
  const lean = turn(joe, 'spine', e(0.19), e(0.06));
  const left = reachWith(joe, 'l', new THREE.Vector3(1, -1, 0));
  const right = reachWith(joe, 'r', new THREE.Vector3(-1, -1, 0));
  const goal = spud.getWorldPosition(new THREE.Vector3()), point = new THREE.Vector3();
  joe.root.position.z += 0.34;
  let elapsed = 0;
  return {
    framing: frame(4.29, 3.64), nameSide: 'above',
    tick(dt, still) {
      elapsed = still ? 2 : elapsed + dt;
      if (!still) curl(elapsed);
      const lift = answer ? 1 : THREE.MathUtils.smoothstep(elapsed, 0.24, 1.26);
      lean(lift);
      look(answer ? THREE.MathUtils.smoothstep(elapsed, 0.21, 0.96) : 0);
      // Bring his supper back from the edge of the plate, keeping the two halves in his palms.
      point.copy(goal);
      point.z -= 0.28 + 0.13 * lift;
      point.y += 0.26 + 0.13 * lift;
      point.x += 0.31;
      left(point);
      point.x -= 0.62;
      right(point);
      joe.grip('main')!.getWorldPosition(spud.position);
      spud.position.lerp(joe.grip('off')!.getWorldPosition(point), 0.5);
      spud.position.y -= 0.25;
      spud.parent!.worldToLocal(spud.position);
    },
    dispose() { joe.root.position.copy(chair); spud.position.copy(plate); steam.removeFromParent(); release(steam); },
  };
}
