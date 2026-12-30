import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { marks } from './height-marks';
import { steamRibbon } from './steam';
import { swatch } from './wardrobe';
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
        const hat = new THREE.Group();
        hat.name = 'joe-place';
        hat.position.set(x, 0.12, z);
        hat.rotation.y = 3 * Math.PI / 4;
        top.add(hat);
        for (const offset of [-0.21, 0, 0.21]) {
          const point = box(hat, 0.16, 0.16, 0.034, offset, 0.22, -0.063, gold);
          point.rotation.z = Math.PI / 4;
        }
        box(hat, 0.65, 0.24, 0.074, 0, 0.002, -0.064, wine);
        for (const y of [0.02, 0.19]) box(hat, 0.66, 0.02, 0.078, 0, y, -0.064, gold);
        batchSolids(hat, paints);
        const card = printedFace('thursday-card', new THREE.PlaneGeometry(0.84, 0.215), 384, 98, g => {
          g.fillStyle = '#fff2ce'; g.fillRect(0, 0, 384, 98);
          g.strokeStyle = '#ba8352'; g.lineWidth = 4; g.strokeRect(8, 8, 368, 82);
          g.fillStyle = '#46152b'; g.font = 'bold 45px Alegreya, serif'; g.textAlign = 'center';
          g.fillText('J. THURSDAY', 192, 64, 326);
        });
        card.position.set(0, 0.087, 0.18);
        card.rotation.x = -0.55;
        hat.add(card);
        potato('joe-supper', x, z);
      } else {
        cyl(top, 0.18, 0.23, 0.19, x, 0.12, z, crust, 7);
        cyl(top, 0.08, 0.11, 0.09, x + 0.13, 0.12, z + 0.19, green, 6);
      }
    }
  }
  return batchSolids(table, [...tablePaints, ...paints]);
}

export function emptySetting(at: THREE.Vector3, set: THREE.Object3D): Performance | undefined {
  const card = set.getObjectByName('thursday-card');
  if (!card) return;
  card.getWorldPosition(at);
  at.y += 0.16;
  return { featured: card, framing: frame(2.04, 1.87), tick() {}, dispose() {} };
}

export function measureAda(at: THREE.Vector3, set: THREE.Object3D, cast: ReadonlyMap<string, Performer>): Performance | undefined {
  const niles = cast.get('extra-niles')?.actor;
  if (!niles) return;
  const sheet = marks('height-rubbing');
  sheet.scale.set(1.1, 0.58, 1);
  sheet.rotation.y = Math.PI / 4;
  set.add(sheet);
  const hold = reachWith(niles, 'l', new THREE.Vector3(1, -1, 0));
  const measure = reachWith(niles, 'r', new THREE.Vector3(-1, -1, 0));
  const look = turn(niles, 'head', e(0.16, 0.47), e(-0.39, 0.14, 0.1));
  const { x, z } = niles.root.position;
  const point = new THREE.Vector3();
  at.set(x + 0.38, 1.37, z + 0.12);
  let time = 0;
  return {
    framing: frame(3.31, 3.22),
    tick(dt, still) {
      time = still ? 3 : time + dt;
      const lift = THREE.MathUtils.smoothstep(time, 0.16, 1.29);
      hold(point.set(x + 0.78, 1.12, z + 0.14));
      niles.grip('off')!.getWorldPosition(sheet.position);
      sheet.position.add(point.set(0.105, -0.98, -0.21));
      measure(point.set(x + 0.08, 0.85 + 0.57 * lift, z + 0.32));
      look(lift);
    },
    dispose() { sheet.removeFromParent(); release(sheet); },
  };
}

/** Borrow the serving dish's geometry. The sideboard owns it through every repeat of the course. */
export function wrongSupper(at: THREE.Vector3, set: THREE.Object3D, cast: ReadonlyMap<string, Performer>, clock: boolean): Performance | undefined {
  const meal = set.getObjectByName('club-potato')?.clone();
  if (!meal) return;
  meal.name = 'wrong-supper';
  meal.visible = true;
  let time = 0;
  if (clock) {
    const minute = set.getObjectByName('club-minute');
    if (!minute) return;
    minute.getWorldPosition(at);
    minute.add(meal);
    meal.position.set(0, 0.68, 0.33);
    const spiral = Array.from({ length: 51 }, (_, i) => {
      const angle = i * 0.32;
      return new THREE.Vector3(0.17 + 0.19 * Math.sin(angle), 0.79 - 0.041 * i, 0.23 + 0.18 * Math.cos(angle));
    });
    const peel = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 64, 0.05, 5), mat('#ae521c'));
    peel.name = 'potato-peel';
    minute.add(peel);
    return {
      featured: set.getObjectByName('club-clock'), framing: frame(3.79, 3.64),
      tick(dt, still) {
        time = still ? 2 : time + dt;
        const cut = THREE.MathUtils.smoothstep(time, 0.15, 1.8);
        minute.rotation.z = -0.46 * Math.sin(Math.PI * cut);
        meal.rotation.y = -4 * Math.PI * cut;
        peel.geometry.setDrawRange(0, 30 * Math.floor(64 * cut));
      },
      dispose() { minute.rotation.z = 0; meal.removeFromParent(); peel.removeFromParent(); release(peel); },
    };
  }
  const niles = cast.get('extra-niles')?.actor;
  if (!niles) return;
  set.add(meal);
  const { x, z } = niles.root.position;
  at.set(x, 1.53, z + 0.46);
  const hand = reachWith(niles, 'l', new THREE.Vector3(1, -1, 0));
  const palm = niles.grip('off')!;
  const point = new THREE.Vector3();
  const look = turn(niles, 'head', e(0.05, 0.24), e(-0.42, -0.08, 0.06));
  return {
    nameSide: 'above', framing: frame(4.13, 3.72),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      look(THREE.MathUtils.smoothstep(time, 0.45, 1.13));
      hand(point.set(x + 0.56, 1.06 + 0.21 * THREE.MathUtils.smoothstep(time, 0, 0.58), z + 0.53));
      palm.getWorldPosition(meal.position);
      meal.position.y -= 0.07;
    },
    dispose() { meal.removeFromParent(); },
  };
}

/** Every time the course begins again he has one bowl left in his hands. */
export function lastBowl(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D): Performance | undefined {
  const joe = cast.get('extra-joe')?.actor;
  if (!joe) return;
  const { x, z } = joe.root.position;
  const reset = joe.takeMark(x, z, 0.19, {});
  const { round, panel, finish } = swatch('twelfth-bowl');
  round('#fff1cc', 0.405, 0.21, 0.225, 0, 0.04, 0);
  round('#e8aa46', 0.413, 0.413, 0.036, 0, 0.16, 0);
  round('#b34a1d', 0.37, 0.37, 0.014, 0, 0.179, 0);
  for (const [x, z] of [[-0.15, 0.05], [0.09, -0.16], [0.13, 0.13]] as const) {
    panel('#ffc971', 0.091, 0.04, 0.095, x, 0.19, z).rotation.y = x * 4;
  }
  const bowl = finish();
  set.add(bowl);
  const gaze = turn(joe, 'head', e(-0.32, -0.45), e(0.03, 0, -0.11));
  const left = reachWith(joe, 'l', new THREE.Vector3(1, -1, 0));
  const right = reachWith(joe, 'r', new THREE.Vector3(-1, -1, 0));
  const point = new THREE.Vector3();
  at.set(x + 0.07, 1.39, z + 0.4);
  let time = 0;
  return {
    framing: frame(3.98, 3.69),
    tick(dt, still) {
      time = still ? 2 : time + dt;
      const pause = THREE.MathUtils.smoothstep(time, 0.31, 1.13);
      gaze(pause);
      left(point.set(x + 0.5, 1.28 - 0.15 * pause, z + 0.42));
      right(point.set(x - 0.31, 1.28 - 0.15 * pause, z + 0.58));
      joe.grip('off')!.getWorldPosition(bowl.position);
      bowl.position.lerp(joe.grip('main')!.getWorldPosition(point), 0.5);
    },
    dispose() { reset(); bowl.removeFromParent(); release(bowl); },
  };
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

/** The waiter crossed out the Bell address before the player signed it.
 * Keep the Christmas menu's account number and type on the carbon copy. */
export function supperBill(signature: string, paid: boolean) {
  const setting = new THREE.Group();
  const bill = printedFace(paid ? 'club-paid' : 'club-bill', new THREE.PlaneGeometry(2.73, 3.1), 680, 772, g => {
    const wine = '#591832', gold = '#e4ad53', paper = '#fff0c7';
    g.fillStyle = paper; g.fillRect(0, 0, 680, 772);
    g.fillStyle = wine; g.fillRect(0, 0, 680, 170);
    g.strokeStyle = gold; g.lineWidth = 6; g.strokeRect(15, 15, 650, 742);
    g.textAlign = 'center';
    const print = (text: string, y: number, font: string, color = wine) => {
      g.fillStyle = color; g.font = font; g.fillText(text, 340, y, 582);
    };
    print('The Annuity Club', 93, 'bold 76px Alegreya, serif', paper);
    print('CHRISTMAS DINNER    •    A/C 006', 142, 'bold 32px Overpass, sans-serif', gold);
    print('6 Plover Street', 258, '54px Alegreya, serif', '#926954');
    g.lineWidth = 6; g.strokeStyle = wine;
    g.beginPath(); g.moveTo(139, 256); g.lineTo(539, 219); g.lineTo(138, 228); g.stroke();
    print('One dinner, twelve places', 356, 'italic 60px Alegreya, serif');
    print('18 silver', 475, 'bold 98px Alegreya, serif');
    g.fillStyle = '#a05733'; g.fillRect(74, 618, 532, 3);
    print(signature, 601, 'italic 70px Alegreya, serif', '#184a70');
    if (paid) {
      g.translate(0, 50); g.rotate(-0.062);
      g.strokeStyle = '#1e644e'; g.strokeRect(247, 629, 186, 74);
      print('PAID', 688, 'bold 55px Overpass, sans-serif', '#1e644e');
    } else print('J. THURSDAY    /    COPY', 706, 'bold 33px Overpass, sans-serif');
  });
  setting.add(bill);
  const tools = swatch('club-cutlery');
  for (const side of [-1, 1]) {
    const x = 1.66 * side;
    tools.panel('#662138', 0.165, 1.22, 0.087, x, -0.51, 0.07);
    tools.panel('#f7b752', 0.176, 0.06, 0.093, x, 0.07, 0.07);
    tools.panel('#ebf9ff', 0.105, 0.52, 0.043, x, 0.33, 0.07);
  }
  tools.panel('#d7e9fb', 0.25, 0.16, 0.06, -1.66, 0.59, 0.07);
  for (let i = -1; i <= 1; i++) tools.panel('#fff9ef', 0.051, 0.43, 0.05, -1.66 + i * 0.098, 0.84, 0.07);
  tools.panel('#c8d8e9', 0.21, 0.91, 0.062, 1.63, 0.601, 0.07);
  tools.oval('#c8d8e9', 0.103, 0.105, 0.032, 1.63, 1.052, 0.07);
  const cutlery = tools.finish();
  setting.add(cutlery);
  if (paid) {
    const slice = swatch('cold-potato');
    slice.oval('#98532a', 0.31, 0.24, 0.084, 1.08, -1.02, 0.11);
    slice.oval('#ffdc84', 0.287, 0.222, 0.072, 1.08, -1.02, 0.157);
    for (const [x, y] of [[1.02, -1.16], [1.2, -1], [0.99, -0.94]] as const)
      slice.panel('#95592e', 0.024, 0.028, 0.02, x, y, 0.224);
    setting.add(slice.finish());
  }
  return closeup(setting, true, (_, lift) => {
    setting.rotation.z = -0.044;
    cutlery.position.y = (1 - lift) * 0.54;
    bill.position.y = (lift - 1) * 0.37;
  });
}
