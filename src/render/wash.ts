import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** Scalloped linen with a woven border. Keep the top seam fixed at the pegs. */
function linen(side: number) {
  const mesh = new THREE.PlaneGeometry(1, 1, 32, 16);
  const position = mesh.getAttribute('position'), uv = mesh.getAttribute('uv');
  const colors = new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const weave = Math.cos(8 * Math.PI * u);
    const color = new THREE.Color(v === 0.125 || v === 0.875 ? '#3688a0' : v === 0.0625 ? '#f0b451' : '#fff6da');
    color.multiplyScalar(0.95 + 0.08 * weave);
    colors.setXYZ(i, color.r, color.g, color.b);
    position.setXYZ(i, 1.23 * side + (u - 0.5) * 2.26, 3.52 * v - 0.17 + 0.08 * weave * (1 - v), 0.12 * weave);
  }
  mesh.setAttribute('color', colors);
  mesh.computeVertexNormals();
  const cloth = new THREE.Mesh(mesh, mat('#ffffff', { side: THREE.DoubleSide, vertexColors: true }));
  cloth.castShadow = cloth.receiveShadow = true;
  const drape = position.array.slice();
  const pull = (t: number, high: number) => {
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), free = 1 - uv.getY(i);
      const breeze = Math.sin(2.35 * t + 3 * u + free * 2.8 + side);
      position.setXYZ(i, drape[3 * i]! + 0.13 * free * breeze, drape[3 * i + 1]! + free * (high + 0.06 * breeze),
        drape[3 * i + 2]! - free * (0.43 + 0.34 * breeze));
    }
    position.needsUpdate = true;
  };
  return { cloth, pull };
}

function skimmer() {
  const group = new THREE.Group(), stone = new THREE.Group();
  stone.name = 'striped-pebble';
  const blue = glow('#338ac1', 0.47);
  cyl(stone, 0.21, 0.14, 0.1, 0, -0.12, 0, blue);
  cyl(stone, 0.215, 0.215, 0.05, 0, -0.02, 0, glow('#fff5c2'));
  cyl(stone, 0.12, 0.21, 0.08, 0, 0.03, 0, blue);
  stone.scale.x = 1.32;
  const far = new THREE.Vector3(15.65, 0.13, 9.42);
  const print = new THREE.Group(), wet = mat('#345968');
  print.name = 'wet-hand';
  cyl(print, 0.29, 0.29, 0.013, 0, 0, 0, wet);
  for (let i = 0; i < 4; i++) {
    const finger = box(print, 0.095, 0.014, i === 0 ? 0.26 : 0.38, (i - 1.5) * 0.16, 0, 0.41, wet);
    finger.rotation.y = (i - 1.5) * 0.15;
  }
  box(print, 0.13, 0.014, 0.29, 0.32, 0, 0.07, wet).rotation.y = 0.75;
  print.position.set(far.x + 0.85, 0.03, far.z - 0.39);
  print.rotation.y = -0.36;
  group.add(stone, print);
  const wakes = Array.from({ length: 4 }, () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.91, 1, 32),
      new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, depthWrite: false }));
    ring.name = 'stone-skip';
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    return ring;
  });
  let spin = 0;
  function roll(t: number) {
    print.visible = false;
    for (const ring of wakes) ring.visible = false;
    stone.position.set(26.53 + 1.28 * t, 0.13 + 0.62 * (1 - t) * Math.abs(Math.cos(t * 6)), 16.02 + 2.18 * t);
    stone.rotation.set(-Math.PI * 3 * t, 1.9 * t, 0.1);
  }
  function tick(dt: number, instant: boolean) {
    if (spin <= 0) return;
    spin = instant ? 0 : Math.max(0, spin - dt);
    stone.rotation.y += dt * spin * 13;
  }
  group.visible = false;
  function flight(near: THREE.Vector3, back: boolean) {
    group.visible = true;
    const hits = back ? 4 : 3;
    const start = near.clone().setY(back ? 0.13 : 1.25);
    if (back) start.x += 0.76;
    const points = [start];
    for (let i = 0; i < hits; i++) {
      const z = 15.3 - 4.6 * i / (hits - 1);
      points.push(start.clone().lerp(far, (start.z - z) / (start.z - far.z)).setY(-0.1));
    }
    points.push(far);
    if (back) points.reverse();
    return (t: number) => {
      const progress = t * (hits + 1), jump = Math.min(hits, Math.floor(progress)), phase = progress - jump;
      if (t === 1 && back) spin = 1.7;
      print.visible = back || t === 1;
      stone.visible = t > 0 || back;
      stone.position.lerpVectors(points[jump]!, points[jump + 1]!, phase);
      stone.position.y += (1.02 - 0.16 * jump) * 4 * phase * (1 - phase);
      stone.rotation.set(Math.sin(24 * t) * 0.2, 27 * t, 0.17);
      wakes.forEach((ring, i) => {
        const age = progress - i - 1;
        ring.visible = i < hits && age >= 0;
        if (!ring.visible) return;
        ring.position.copy(points[i + 1]!).setY(-0.165);
        ring.scale.setScalar(0.26 + 0.66 * (1 - Math.exp(-age * 1.7)));
        ring.material.opacity = 0.96 - 0.14 * age;
      });
    };
  }
  return { group, flight, tick, roll };
}

export function laundry() {
  const group = new THREE.Group(), posts = new THREE.Group(), oak = mat('#75411e'), brass = mat('#e2ac57');
  group.name = 'wash-line';
  posts.position.set(27.6, 0, 15.87);
  const curtains = [-1, 1].map(side => {
    const x = 2.62 * side;
    cyl(posts, 0.066, 0.11, 3.7, x, -0.22, 0, oak);
    cyl(posts, 0.09, 0.1, 0.18, x, 3.42, 0, brass);
    for (const dx of [-1.1, 0, 1.1]) box(posts, 0.087, 0.29, 0.12, 1.23 * side + dx, 3.2, 0.12, brass).rotation.z = side * 0.15;
    return linen(side);
  });
  box(posts, 5.28, 0.048, 0.048, 0, 3.31, 0.12, oak);
  batchSolids(posts, [oak, brass]);
  posts.add(...curtains.map(c => c.cloth));
  const pebble = skimmer();
  group.add(posts, pebble.group);
  let wrung = false, lift = 0, loose = false;
  return {
    group, flight: pebble.flight, pebble: pebble.group,
    wring(visible: boolean, instant: boolean) {
      wrung = true;
      if (instant) lift = 1;
      loose = pebble.group.visible = visible;
      if (loose) pebble.roll(lift);
    },
    tick(t: number, dt: number, instant: boolean) {
      if (!group.visible) return;
      pebble.tick(dt, instant);
      if (wrung) lift = instant ? 1 : Math.min(1, lift + dt * 1.65);
      if (loose) pebble.roll(lift);
      for (const c of curtains) c.pull(instant ? 0 : t, 0.88 * lift);
    },
  };
}

/** The white vein catches the scratches from the other bank. */
export function signedStone(name: string) {
  const subject = new THREE.Group();
  const face = printedFace('stone-message', new THREE.CircleGeometry(1.8, 32), 960, 680, g => {
    const light = g.createRadialGradient(325, 110, 28, 430, 295, 530);
    light.addColorStop(0, '#69b4c6'); light.addColorStop(0.74, '#235677'); light.addColorStop(1, '#122840');
    g.fillStyle = light; g.fillRect(0, 0, 960, 680);
    g.fillStyle = '#e5e5ce'; g.beginPath();
    g.moveTo(0, 258); g.quadraticCurveTo(510, 150, 960, 222); g.lineTo(960, 425);
    g.quadraticCurveTo(560, 522, 0, 485); g.fill();
    g.strokeStyle = '#cbd7c9'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(0, 536); g.quadraticCurveTo(570, 517, 960, 470); g.stroke();
    // Mica flecks and worn edges stay fixed to the vein as the stone tilts.
    for (let i = 1; i <= 830; i++) {
      const x = (i * 7273) % 960, y = (i * i * 73 + i * 11) % 680;
      g.fillStyle = i % 3 ? '#062b4c21' : '#ffecc654';
      g.fillRect(x, y, 1 + i % 5, 1 + i % 3);
    }
    const rim = g.createRadialGradient(480, 480, 385, 480, 480, 480);
    rim.addColorStop(0, '#0b264300'); rim.addColorStop(1, '#0b26437d');
    g.save(); g.scale(1, 680 / 960); g.fillStyle = rim; g.fillRect(0, 0, 960, 960); g.restore();
    g.fillStyle = '#173552'; g.textAlign = 'center';
    g.font = 'italic bold 102px Georgia, serif'; g.fillText('Still here.', 480, 324);
    g.font = 'italic bold 85px Georgia, serif'; g.fillText(name, 480, 431, 715);
    g.strokeStyle = '#95d1dd'; g.lineWidth = 10;
    g.beginPath(); g.ellipse(435, 340, 358, 270, -0.23, 3.7, 4.64); g.stroke();
  });
  face.scale.y = 0.69;
  const edge = new THREE.Mesh(new THREE.SphereGeometry(1.8, 32, 12), mat('#153850'));
  edge.scale.set(1.02, 0.71, 0.24); edge.position.z = -0.45;
  subject.add(edge, face);
  return closeup(subject, true, (_, lift) => {
    subject.position.y = -0.7 * (1 - lift);
    subject.rotation.set(0.68 * (1 - lift), 0.04, 0.07);
  });
}

/** The tailor tests the thread on a scrap before it touches the coat. */
export function nameTape(side: 'inside' | 'outside') {
  const scrap = new THREE.Group(), inside = side === 'inside';
  scrap.add(printedFace('tailor-sample', new THREE.PlaneGeometry(3.64, 2.32), 1092, 696, g => {
    g.fillStyle = '#f6e3b5'; g.fillRect(0, 0, 1092, 696);
    g.lineWidth = 4; g.strokeStyle = '#9e624f'; g.strokeRect(23, 21, 1046, 650);
    g.fillStyle = '#813c32'; g.font = 'bold 56px Georgia,serif';
    g.fillText('SAYE  /  CAR 6', 65, 104);
    g.font = 'bold 42px monospace'; g.fillText('WEEK  03', 817, 101);
    g.save(); g.translate(546, 337); g.rotate(-0.047);
    const cloth = new Path2D();
    cloth.moveTo(-460, -157);
    for (let i = 0; i <= 92; i++) cloth.lineTo(-460 + 10 * i, i % 2 ? -143 : -157);
    for (let i = 0; i <= 92; i++) cloth.lineTo(460 - 10 * i, i % 2 ? 143 : 157);
    cloth.closePath();
    g.save();
    g.shadowColor = '#6a351c88'; g.shadowOffsetY = 11; g.shadowBlur = 9;
    g.fillStyle = '#17454c'; g.fill(cloth); g.restore();
    g.clip(cloth);
    g.strokeStyle = '#42605e'; g.lineWidth = 2;
    for (let x = -790; x < 470; x += 7) {
      g.beginPath(); g.moveTo(x, -160); g.lineTo(x + 320, 160); g.stroke();
    }
    if (inside) {
      g.fillStyle = '#efe7c3'; g.fillRect(-314, -104, 628, 208);
      g.strokeStyle = '#aa7745'; g.setLineDash([12, 9]); g.lineWidth = 5;
      g.strokeRect(-300, -90, 600, 180); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold ' + (inside ? 132 : 210) + 'px Georgia,serif';
    g.fillStyle = inside ? '#20434c' : '#ffcb4f'; g.fillText('S I L A S', 0, 8);
    g.setLineDash([6, 5]); g.lineWidth = 3; g.strokeStyle = inside ? '#102b3f' : '#ffeeba';
    g.strokeText('S I L A S', 0, 8);
    g.restore();
    g.strokeStyle = '#6a5840'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(163, 133); g.lineTo(187, 243); g.moveTo(898, 473); g.lineTo(912, 554); g.stroke();
    for (const [x, y] of [[163, 133], [912, 554]] as const) {
      g.fillStyle = '#b43e30'; g.beginPath(); g.arc(x, y, 17, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe4bb'; g.beginPath(); g.arc(x - 4, y - 5, 5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#4b3228'; g.textAlign = 'center'; g.font = 'italic 66px Georgia,serif';
    g.fillText(inside ? 'Inside the collar' : 'Outside the collar', 546, 606);
  }));
  return closeup(scrap, true, (_, lift) => {
    scrap.position.y = -0.9 * (1 - lift);
    scrap.rotation.set(0.35 * (1 - lift), 0, -0.035);
  });
}
