import * as THREE from 'three';
import { type Beacon, FERRY_LIGHTS, RETURN_LIGHTS } from '../world/ferry';
import { UNIT } from './ground';
import { batchSolids, box, cyl, glow, mat } from './solids';

/** A ticket creased into a hull. Double sided so the inside of each fold is visible. */
export function paperBoat() {
  const boat = new THREE.Group();
  const face = (color: string, points: number[]) => {
    const sheet = new THREE.BufferGeometry();
    sheet.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    sheet.computeVertexNormals();
    const edge = new THREE.Mesh(sheet, mat(color, { side: THREE.DoubleSide }));
    edge.castShadow = true;
    boat.add(edge);
  };
  for (const sign of [-1, 1]) {
    const z = sign * 0.38;
    face(sign === 1 ? '#fff6d9' : '#f8c674', [-1.15,0.59,0, -0.6,0,z, 0.6,0,z, -1.15,0.59,0, 0.6,0,z, 1.15,0.59,0]);
    face(sign === 1 ? '#e9bc72' : '#fff4c1', [-0.69,0.39,z*0.5, 0,1.05,0, 0.69,0.39,z*0.5]);
    face('#ca4538', [0.04,1.04,0, 0.41,0.68,z*0.3, -0.33,0.68,z*0.3]);
  }
  return boat;
}

function emblem(id: Beacon) {
  const g = new THREE.Group(), metal = glow('#ffce6c', 0.45);
  if (id === 'bell') {
    cyl(g, 0.12, 0.33, 0.45, 0, -0.2, 0, metal);
    cyl(g, 0.38, 0.4, 0.08, 0, -0.27, 0, metal);
    cyl(g, 0.08, 0.05, 0.16, 0, -0.4, 0, metal);
  } else if (id === 'gull') {
    for (const side of [-1, 1]) {
      box(g, 0.46, 0.14, 0.1, side * 0.17, -0.06, 0, metal).rotation.z = side * 0.62;
      box(g, 0.36, 0.085, 0.1, side * 0.49, 0.05, 0, metal).rotation.z = -side * 0.3;
    }
  } else {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 5, r = i % 2 ? 0.22 : 0.48;
      const x = Math.sin(a) * r, y = Math.cos(a) * r;
      if (i === 0) star.moveTo(x, y); else star.lineTo(x, y);
    }
    star.closePath();
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.08, bevelEnabled: false }), metal));
  }
  g.rotation.y = Math.PI / 4;
  return g;
}

function beacon(id: Beacon) {
  const g = new THREE.Group(), iron = mat('#183445'), trim = mat('#bc8d59');
  cyl(g, 0.39, 0.52, 0.24, 0, 0, 0, iron, 8);
  cyl(g, 0.12, 0.19, 1.3, 0, 0.22, 0, iron, 8);
  cyl(g, 0.54, 0.39, 0.16, 0, 1.42, 0, trim, 8);
  cyl(g, 0.42, 0.42, 0.85, 0, 1.56, 0, mat('#215465'), 8);
  const lit = new THREE.Group();
  lit.name = 'lit-' + id;
  cyl(lit, 0.44, 0.44, 0.85, 0, 1.56, 0, glow('#ffbb59', 2), 8);
  const reflection = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshBasicMaterial({
    color: '#ffbd56', transparent: true, opacity: 0.36, depthWrite: false,
  }));
  reflection.position.set(0, -0.19, -2.3);
  reflection.rotation.x = -Math.PI / 2;
  reflection.scale.set(0.53, 1, 1);
  lit.add(reflection);
  g.add(lit);
  for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) {
    box(g, 0.08, 0.92, 0.08, x, 1.51, z, iron);
  }
  cyl(g, 0.1, 0.66, 0.35, 0, 2.4, 0, iron, 8);
  const top = emblem(id);
  top.position.y = 3.1;
  g.add(top);
  return { g: batchSolids(g), lit };
}

export function returnLamp(index: number) {
  const { id } = RETURN_LIGHTS[index]!;
  const { g, lit } = beacon(id);
  lit.visible = false;
  g.name = 'beacon-' + id;
  return g;
}

/** The gull flies over the pool. Its reflection stays behind to guide the boat. */
function gull() {
  const bird = new THREE.Group(), ivory = glow('#fff4dc', 0.55);
  const wings = [-1, 1].map(side => {
    const wing = new THREE.Group();
    box(wing, 0.69, 0.09, 0.28, side * 0.31, 0, 0, ivory).rotation.z = side * 0.38;
    box(wing, 0.48, 0.08, 0.18, side * 0.85, 0.07, 0, ivory).rotation.z = -side * 0.23;
    bird.add(wing);
    return wing;
  });
  box(bird, 0.17, 0.14, 0.64, 0, -0.13, 0, ivory);
  bird.rotation.y = 0.72;
  return { bird, flap(t: number) {
    wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * Math.sin(t * Math.PI * 6) * 0.42; });
  } };
}

export function nightFerry() {
  const group = new THREE.Group(), boat = paperBoat();
  group.name = 'night-ferry';
  boat.name = 'pool-boat';
  boat.scale.setScalar(1.4);
  const sky = gull(), pool = gull();
  const wake = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 44),
    new THREE.MeshBasicMaterial({ color: '#ffe7aa', transparent: true, depthWrite: false }));
  wake.rotation.x = -Math.PI / 2;
  boat.add(wake);
  group.add(boat, sky.bird, pool.bird);
  const lamps = FERRY_LIGHTS.map(({ at, id }) => {
    const { g, lit } = beacon(id);
    g.name = 'beacon-' + id;
    g.position.set((at.x + 0.5) * UNIT, 0, (at.y + 0.5) * UNIT);
    group.add(g);
    return lit;
  });
  return {
    group,
    sail(count: number) {
      lamps.forEach((o, i) => { o.visible = i < count; });
      const from = boat.position.x, to = ((FERRY_LIGHTS[count - 1]?.at.x ?? 7) + 0.5) * UNIT;
      return (t: number) => {
        const swell = Math.sin(Math.PI * t);
        boat.position.set(from + (to - from) * t, -0.18 + 0.065 * Math.sin(4 * Math.PI * t), 14.1 - 1.35 * swell);
        boat.rotation.y = -0.15 + 0.4 * Math.cos(Math.PI * t) * swell;
        boat.rotation.x = 0.13 * Math.sin(4 * Math.PI * t);
        wake.visible = count > 0;
        wake.scale.set(1.45 + swell, 0.78 + 0.35 * swell, 1);
        wake.material.opacity = 0.45 + 0.35 * swell;
        sky.bird.visible = count === 2 && t < 1;
        pool.bird.visible = count === 2 || (count === 3 && t < 1);
        sky.flap(t);
        pool.flap(t);
        sky.bird.position.set(boat.position.x + 1.4, 0.4 + 7 * t, boat.position.z - 1.85);
        pool.bird.position.set(boat.position.x + 1.4, -0.03, boat.position.z - 1.85);
      };
    },
  };
}
