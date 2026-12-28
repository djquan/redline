import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { box, mat } from './solids';

const red = '#b93728', paper = '#ffefc4', night = '#142c46', yellow = '#ffbc25';
const width = 1.84, height = 2.46;

function illustration(page: 'cover' | 'there' | 'back') {
  const cover = page === 'cover', back = page === 'back';
  return printedFace('truck-' + page + '-print', new THREE.PlaneGeometry(width, height), 480, 640, g => {
    const panel = (ink: string, x: number, y: number, w: number, h: number, r = 0) => {
      g.fillStyle = ink;
      g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    };
    const dot = (ink: string, x: number, y: number, r: number) => {
      g.fillStyle = ink;
      g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
    };
    const sky = back ? '#254364' : cover ? '#84d1c0' : '#f68b51';
    panel(cover ? red : paper, 0, 0, 480, 640);
    g.save();
    g.beginPath(); g.roundRect(19, 18, 442, cover ? 604 : 461, 9); g.clip();
    panel(sky, 0, 0, 480, 640);
    if (back) {
      for (let i = 1; i < 18; i++) dot(paper, i * 173 % 477, 43 + i * 121 % 172, i % 3 + 1);
      dot(paper, 343, 122, 58); dot(sky, 318, 108, 55);
    } else if (!cover) dot('#ffe696', 130, 144, 83);
    g.translate(240, cover ? 124 : 0);
    if (back) g.scale(-1, 1);
    dot(back ? '#316367' : '#69874e', 193, 524, 291);
    dot(back ? '#244857' : '#3e7460', -158, 581, 376);
    for (const x of [-204, -167, 193]) {
      const top = x === -167 ? 245 : 177;
      panel(night, x - 5, top, 10, 260);
      for (let n = 0; n < 3; n++) {
        g.fillStyle = back ? night : '#175047';
        g.beginPath(); g.moveTo(x - 41, top + n * 29); g.lineTo(x, top + n * 29 - 88); g.lineTo(x + 41, top + n * 29); g.fill();
      }
    }
    panel(night, -240, 397, 480, 170);
    for (let x = -197; x < 220; x += 86) panel(paper, x, 441, 43, 6);
    // The girls change seats for the return trip.
    panel('#713c2e', -169, 290, 335, 85, 18);
    panel(yellow, -171, 260, 169, 84, 8);
    for (const y of [283, 309]) panel('#da652b', -171, y, 169, 6);
    panel(yellow, 4, 161, 126, 191, 19);
    panel('#bbdfd4', 16, 178, 102, 83, 10);
    for (const x of [43, 88]) {
      const bob = (x === 88) === back;
      panel(bob ? red : '#188277', x - 19, 237, 38, 29, 10);
      dot('#39212b', x - 2, 213, 24);
      if (bob) dot('#39212b', x - 15, 193, 12);
      dot('#a45436', x + 4, 220, 18);
      dot('#39212b', x + 12, 218, 3);
    }
    panel(yellow, 3, 261, 177, 93, 13);
    panel(red, 28, 276, 32, 8);
    panel(paper, 158, 277, 24, 31, 7);
    panel('#9fb8ad', 140, 335, 50, 21, 6);
    if (back) {
      g.fillStyle = '#ffe39caa';
      g.beginPath(); g.moveTo(183, 288); g.lineTo(240, 263); g.lineTo(240, 347); g.lineTo(183, 305); g.fill();
    }
    for (const x of [-99, 103]) {
      dot('#161b29', x, 360, 51); dot(red, x, 360, 30); dot(paper, x, 360, 15);
    }
    g.restore();
    g.textAlign = 'center';
    if (cover) {
      g.fillStyle = night;
      g.font = '900 98px Overpass, sans-serif'; g.fillText('YOUR', 242, 125, 360);
      g.fillStyle = red; g.fillText('TURN', 242, 218, 360);
      panel('#842b21', 0, 0, 15, 640);
      panel('#fff6cd', 22, 571, 137, 42);
      g.font = '700 25px monospace'; g.fillStyle = night; g.fillText('J 629.2', 90, 601);
    } else {
      g.font = 'bold 51px Georgia, serif'; g.fillStyle = night;
      g.fillText(back ? 'You drive' : 'I’ll drive', 240, 540);
      g.fillText(back ? 'us home.' : 'us there.', 240, 592);
    }
  });
}

export function truckBook() {
  const book = new THREE.Group();
  book.name = 'truck-book';
  box(book, width, height, 0.22, 0, -height / 2, 0, mat(red));
  const cover = illustration('cover');
  cover.position.z = 0.116;
  book.add(cover);
  book.scale.setScalar(0.36);
  book.position.set(0.06, 0.19, 0.08);
  return book;
}

/** Until the player advances, keep the library number and the truck in view. */
export function lastPages() {
  const book = new THREE.Group(), hinge = new THREE.Group();
  hinge.name = 'truck-cover';
  book.add(hinge);
  const cover = illustration('cover'), inside = illustration('there'), last = illustration('back');
  const board = mat(red);
  box(book, width, height, 0.14, width / 2, -height / 2, -0.119, board);
  box(hinge, width, height, 0.067, width / 2, -height / 2, 0, board);
  cover.position.set(width / 2, 0, 0.037);
  inside.position.set(width / 2, 0, -0.037);
  inside.rotation.y = Math.PI;
  last.position.set(width / 2, 0, -0.045);
  hinge.add(cover, inside);
  book.add(last);
  let opened = false, t = 0;
  const view = closeup(book, true, (_, lift, dt, still) => {
    if (opened) t = still ? 1 : Math.min(1, t + dt / 0.77);
    const turn = THREE.MathUtils.smoothstep(t, 0, 1);
    hinge.rotation.y = -Math.PI * turn;
    book.position.set((turn - 1) * width / 2, lift - 1, 0);
    book.rotation.set(-0.17 * (1 - turn), 0, (1 - turn) * 0.055);
  });
  return { view, page(line: number) { opened = line > 1; } };
}
