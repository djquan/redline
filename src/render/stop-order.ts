import * as THREE from 'three';
import { release } from './assets';
import { closeup, printedFace } from './closeup';
import { flagmanPrint, inkFlagman } from './flagman';
import { closeUp, e, frame, reachWith, type Performer } from './performance';
import { CAMERA_OFFSET, PITCH } from './projection';
import { swatch } from './wardrobe';

function order(blank: boolean) {
  return printedFace('school-train-order', new THREE.PlaneGeometry(3.89, 2.65), 972, 662, g => {
    const blue = '#203958', red = '#952e27';
    g.fillStyle = '#f5edd5'; g.fillRect(0, 0, 972, 662);
    g.lineWidth = 8; g.strokeStyle = blue; g.strokeRect(22, 22, 928, 618);
    g.fillStyle = blue; g.fillRect(35, 35, 902, 108);
    g.fillStyle = '#fff6d8'; g.font = 'bold 67px Georgia, serif'; g.textAlign = 'center';
    g.fillText('SCHOOL TRAIN', 486, 111);
    g.fillStyle = blue; g.font = '53px Georgia, serif';
    g.fillText('All thirty cars', 486, 215);
    g.font = 'bold 66px Georgia, serif'; g.fillStyle = red;
    g.fillText('ORDER CANCELLED', 486, 306, 844);
    g.strokeStyle = '#8b9d9c'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(91, 448); g.lineTo(882, 448); g.stroke();
    if (!blank) {
      g.fillStyle = blue; g.font = 'italic 76px Georgia, serif';
      g.fillText('Enoch Salt', 651, 417);
    }
    g.strokeStyle = blue; g.lineWidth = 7; g.strokeRect(78, 495, 85, 85);
    g.fillStyle = blue; g.font = 'bold 50px Georgia, serif';
    g.fillText('NOTIFY THE OTHER CARS', 549, 558, 707);
  });
}

export function notifyCars() {
  const slip = new THREE.Group();
  const check = swatch('mila-tick');
  check.cord('#9e251e', 0.029, [[-1.61, -0.8, 0.04], [-1.5, -0.93, 0.04], [-1.24, -0.57, 0.04]]);
  const mark = check.finish();
  slip.add(order(false), mark);
  return closeup(slip, true, (time, lift, _dt, still) => {
    slip.position.y = -0.67 * (1 - lift);
    slip.rotation.set(0.43 * (1 - lift), 0, -0.036);
    mark.visible = still || time > 0.49;
  });
}

/** Lift the same figure out of Linn’s negative. The glass behind the railway
 * stays clear enough to see Salt still signing on the service track. */
function decoyGlass(at: THREE.Vector3) {
  const glass = new THREE.Group(), negative = flagmanPrint(true);
  const pane = printedFace('clear-glass', new THREE.PlaneGeometry(4.6, 2.78), 910, 550, g => {
    g.drawImage(negative, -25, -25);
    g.globalCompositeOperation = 'destination-in';
    const wash = g.createLinearGradient(0, 0, 910, 0);
    wash.addColorStop(0, '#ffffff22'); wash.addColorStop(0.39, '#ffffff26');
    wash.addColorStop(0.62, '#ffffffee'); wash.addColorStop(1, '#ffffffff');
    g.fillStyle = wash; g.fillRect(0, 0, 910, 550);
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#9cdbdb'; g.lineWidth = 11; g.strokeRect(5, 5, 900, 540);
    g.fillStyle = '#efffff52';
    g.fill(new Path2D('M0 194L152 0H185L0 244Z M673 550L910 235V306L732 550Z'));
  });
  pane.material.transparent = true;
  pane.material.depthWrite = false;
  pane.renderOrder = 7;
  const figure = printedFace('lifted-flagman', new THREE.PlaneGeometry(4.6, 2.78), 910, 550, g => {
    g.translate(-25, -25); inkFlagman(g);
  });
  figure.material.transparent = true;
  figure.material.depthWrite = false;
  figure.renderOrder = 8;
  const brass = swatch('kite-hook');
  brass.cord('#efb64c', 0.049, [[0.26, 4.2, 0.04], [0.3, 1.33, 0.04], [0.28, 1.06, 0.04],
    [0.08, 0.88, 0.06], [-0.1, 1.07, 0.09]]);
  const hook = brass.finish();
  glass.add(pane, figure, hook);
  glass.position.copy(at).addScaledVector(CAMERA_OFFSET, 0.076);
  glass.rotation.set(-PITCH, Math.PI / 4, -0.042, 'YXZ');
  return { glass, lift(t: number) {
    const rise = THREE.MathUtils.smoothstep(t, 0.45, 1.72);
    hook.position.y = 2.17 * (1 - THREE.MathUtils.smoothstep(t, 0, 0.54)) + rise * 4.19;
    figure.position.set(0.6 * rise, 4.19 * rise, 0.02);
    figure.rotation.z = -rise * 0.45;
    figure.visible = hook.visible = rise < 1;
  } };
}

export function stopOrder(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, decoy: boolean) {
  const salt = cast.get(decoy ? 'foe-0' : 'extra-salt')?.actor;
  const mila = cast.get('extra-mila')?.actor, birdie = cast.get('extra-driver')?.actor;
  if (!salt || (!decoy && (!mila || !birdie))) return;
  const x = decoy ? 12.05 : 16.57, z = decoy ? 13.44 : 3.96;
  const reset = salt.takeMark(x, z, 0.88, { 'head.quaternion': e(0.36) });
  const castHere = [salt], marks = [reset];
  if (!decoy && mila && birdie) {
    castHere.push(mila, birdie);
    marks.push(mila.takeMark(x + 1.84, z - 0.21, -0.72, { 'head.quaternion': e(0.07) }),
      birdie.takeMark(x - 0.29, z + 1.74, 2.58, { 'head.quaternion': e(0.12) }));
  }
  const sheet = order(decoy);
  sheet.scale.setScalar(0.39);
  sheet.rotation.set(-1.13, 0.71, 0, 'YXZ');
  sheet.position.set(x + 0.62, 1.11, z + 0.62);
  const grip = reachWith(salt, 'l', new THREE.Vector3(1, -0.7, 0.2));
  const write = reachWith(salt, 'r', new THREE.Vector3(0.12, -0.51, 1));
  const nib = swatch('salts-pen');
  nib.round('#302636', 0.043, 0.036, 0.71, 0, 0.45, 0);
  nib.round('#f6bc45', 0.042, 0.006, 0.124, 0, 0.062, 0);
  const pen = nib.finish();
  pen.rotation.z = 0.65; pen.visible = decoy;
  set.add(sheet, pen);
  at.set(x + (decoy ? 0.8 : 0.62), 1.13, z + (decoy ? -0.56 : 0.65));
  const plate = decoy ? decoyGlass(at) : undefined;
  if (plate) set.add(plate.glass);
  const target = new THREE.Vector3();
  let time = 0;
  return closeUp(cast, castHere, {
    framing: frame(5.34, 3.96), nameSide: 'above',
    tick(dt, still) {
      time = still ? 2.29 : Math.min(time + dt, 2.29);
      grip(sheet.localToWorld(target.set(1.76, 0.45, 0)));
      if (plate) {
        plate.lift(time);
        sheet.localToWorld(pen.position.set(-0.7 + 0.48 * time, 0.33 + 0.16 * Math.sin(19 * time), 0.02));
        write(pen.localToWorld(target.set(0, 0.21, 0)));
      } else write(sheet.localToWorld(target.set(-1.76, 0.4, 0)));
    },
    dispose() {
      marks.forEach(fn => fn());
      for (const item of plate ? [sheet, pen, plate.glass] : [sheet, pen]) { item.removeFromParent(); release(item); }
    },
  });
}

export function trackClearer(at: THREE.Vector3, cast: ReadonlyMap<string, Performer>, set: THREE.Object3D, arriving: boolean) {
  const kite = cast.get('foe-1')?.actor, salt = cast.get('foe-0')?.actor;
  const beak = kite?.root.getObjectByName('kite-head');
  if (!salt || !kite || !beak) return;
  const land = kite.takeMark(13.59, 14.62, 0.1, {});
  const mark = salt.takeMark(10.35, 15.59, 1.46, { 'head.quaternion': e(-0.35, 0.09) });
  const brass = swatch('clearer-hook');
  brass.cord('#ffba41', 0.056, [[0, 0, 0], [0, -0.32, 0], [-0.21, -0.41, 0], [-0.34, -0.27, 0], [-0.3, -0.16, 0]]);
  brass.round('#ffcf64', 0.069, 0.093, 0.14, 0, -0.05, 0);
  const hook = brass.finish(), cord = new THREE.Group();
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.023, 1, 6), new THREE.MeshStandardMaterial({ color: '#643b35' }));
  cord.add(wire, hook);
  set.add(cord);
  const size = kite.root.scale.clone();
  at.set(12.23, 1.51, 15.29);
  let time = 0;
  return closeUp(cast, [kite, salt], {
    framing: frame(6.52, 5.11), nameSide: 'above',
    tick(dt, still) {
      time = still || !arriving ? 2.6 : Math.min(2.6, time + dt);
      const fly = THREE.MathUtils.smoothstep(time, 0, 0.93);
      const drop = THREE.MathUtils.smoothstep(time, 0.78, 1.45);
      kite.root.scale.x = size.x * (0.12 + 0.88 * fly);
      kite.root.position.y = 1.11 + 1.64 * (1 - fly);
      beak.localToWorld(cord.position.set(0, -0.25, 0.59));
      cord.rotation.set(0, 0.79, -0.38 - 0.49 * Math.sin(4 * (time - 0.76)) * (1 - time / 3), 'YXZ');
      cord.visible = drop > 0;
      wire.scale.y = 1.27 * drop;
      wire.position.y = -wire.scale.y * 0.5;
      hook.position.y = -wire.scale.y;
    },
    dispose() {
      kite.root.scale.copy(size); mark(); land();
      cord.removeFromParent(); release(cord);
    },
  });
}
