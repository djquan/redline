import * as THREE from 'three';
import type { Rng } from '../rules/core';
import { key, type Pt } from '../rules/grid';
import { UNIT } from './ground';

export type Element = 'fire' | 'frost' | 'acid' | 'chime' | 'light' | 'shadow';

function paint() {
  const m = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
    side: THREE.DoubleSide,
  });
  m.forceSinglePass = true;
  return m;
}

/** A faceted tongue of flame, shard of ice or drop of acid. Rings of vertices
 * let the core catch light independently of the tips without a point light. */
export function mote(kind: Element, color: string) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const sides = kind === 'chime' || kind === 'light' ? 4 : 6;
  const band = (height: number, radius: number, tint: string, alpha: number, bend = 0) => {
    const c = new THREE.Color(tint), first = positions.length / 3;
    for (let i = 0; i < sides; i++) {
      const a = Math.PI * 2 * i / sides, light = i % 2 ? 0.81 : 1;
      positions.push(Math.cos(a) * radius + bend, height, Math.sin(a) * radius);
      colors.push(light * c.r, light * c.g, light * c.b, alpha);
      if (!first) continue;
      const v = first + i, next = first + (i + 1) % sides;
      indices.push(v - sides, next - sides, v, v, next - sides, next);
    }
  };
  if (kind === 'fire') {
    band(0, 0.19, '#de320a', 0.63);
    band(0.12, 0.25, '#ff7511', 0.93);
    band(0.29, 0.21, '#fff191', 1, 0.038);
    band(0.53, 0.13, '#ffb61f', 0.87, 0.05);
    band(0.74, 0.07, '#ff6615', 0.72, -0.028);
    band(1, 0, '#ff400a', 0.38, 0.081);
  } else if (kind === 'frost') {
    band(0, 0.09, '#4688d5', 0.34);
    band(0.23, 0.17, '#57bce6', 0.78);
    band(0.68, 0.14, color, 0.9);
    band(1, 0, '#ffffff', 1);
  } else if (kind === 'acid') {
    band(0, 0, '#55761b', 0.72);
    band(0.25, 0.31, color, 0.97);
    band(0.57, 0.27, '#deff78', 0.88);
    band(1, 0, '#fcffdf', 0.79);
  } else {
    band(0, 0, color, 0.1);
    band(0.49, 0.16, kind === 'shadow' ? '#332549' : '#fff8dc', 1);
    band(1, 0, color, 0.55);
  }
  const shape = new THREE.BufferGeometry();
  shape.setIndex(indices);
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  return new THREE.Mesh(shape, paint());
}

/** Exact rules footprint, including missing tiles behind walls. Draw a rim
 * only along exposed edges. All the floor panels share one draw. */
function footprint(cells: Pt[], color: string, charred = false) {
  const covered = new Set(cells.map(key)), tint = new THREE.Color(color);
  const center = charred ? new THREE.Color('#6a2017') : tint;
  const xyz: number[] = [], rgb: number[] = [], indices: number[] = [], starts: number[] = [];
  const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
  for (const cell of cells) {
    const start = xyz.length / 3;
    starts.push(start);
    const put = (x: number, z: number, opacity: number, shade = tint) => {
      xyz.push((cell.x + 0.5 + x) * UNIT, 0.093, (cell.y + 0.5 + z) * UNIT);
      rgb.push(shade.r, shade.g, shade.b, opacity);
    };
    put(0, 0, charred ? 0.89 : 0.19, center);
    for (const [x, z] of sides) {
      const border = !covered.has(key({ x: cell.x + x, y: cell.y + z }));
      const v = xyz.length / 3, a = border ? 0.46 : 0.5;
      put((x + z) * a, (z - x) * a, border ? 0.39 : 0.21);
      put((x - z) * a, (z + x) * a, border ? 0.39 : 0.21);
      indices.push(start, v, v + 1);
      if (border) {
        put((x + z) * 0.49, (z - x) * 0.49, 0.94);
        put((x - z) * 0.49, (z + x) * 0.49, 0.94);
        indices.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
      }
    }
  }
  starts.push(xyz.length / 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  const colors = new THREE.Float32BufferAttribute(rgb, 4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('color', colors);
  const mesh = new THREE.Mesh(geometry, paint());
  mesh.name = 'spell-footprint';
  return { mesh, shade(i: number, alpha: number) {
    for (let j = starts[i]!; j < starts[i + 1]!; j++) colors.setW(j, rgb[j * 4 + 3]! * alpha);
  }, update() { colors.needsUpdate = true; } };
}

export function spellField(cells: Pt[], from: THREE.Vector3, color: string, kind: Element, rng: Rng, still: boolean) {
  const root = new THREE.Group(), floor = footprint(cells, color);
  root.name = 'spell-' + kind;
  root.add(floor.mesh);
  const origin = from.clone().setY(0);
  const tiles = cells.map(p => {
    const center = new THREE.Vector3((p.x + 0.5) * UNIT, 0, (p.y + 0.5) * UNIT);
    return { center, delay: still ? 0 : Math.min(0.36, center.distanceTo(origin) * 0.037) };
  });
  const life = (still ? 0.57 : 0.84) + Math.max(0, ...tiles.map(tile => tile.delay));
  const perTile = cells.length > 32 || still ? 1 : kind === 'fire' ? 5 : 3;
  const bits = tiles.flatMap(({ center, delay }) => Array.from({ length: perTile }, (_, i) => {
    const drift = center.clone().sub(origin).normalize();
    const at = center.clone();
    if (!still) {
      at.x += (rng.next() - 0.5) * 1.42;
      at.z += (rng.next() - 0.5) * 1.42;
    }
    const scale = (kind === 'acid' ? 0.54 : kind === 'fire' ? 1.65 : 1.27) * (0.56 + rng.next() * 0.57);
    return { at, drift, scale, phase: rng.next() * 6.28, delay: delay + i * 0.036 };
  }));
  const shape = mote(kind, color);
  const swarm = new THREE.InstancedMesh(shape.geometry, shape.material, bits.length);
  swarm.name = kind + '-motes';
  swarm.frustumCulled = false;
  swarm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(swarm);
  const pose = new THREE.Object3D();
  const tick = (_: number, age: number) => {
    for (const [i, tile] of tiles.entries()) {
      const t = age - tile.delay;
      const fade = THREE.MathUtils.smoothstep(t, 0, 0.09) * (1 - THREE.MathUtils.smoothstep(t, 0.18, still ? 0.56 : 0.74));
      floor.shade(i, fade);
    }
    floor.update();
    if (still) {
      swarm.material.opacity = THREE.MathUtils.smoothstep(age, 0, 0.08) * (1 - THREE.MathUtils.smoothstep(age, 0.23, 0.56));
      if (age > 0) return;
    }
    let visible = 0;
    for (const { at, scale, delay, phase, drift } of bits) {
      const t = still ? 0.39 : (age - delay) / 0.66;
      if (t <= 0 || t >= 1) continue;
      const peak = Math.sin(Math.PI * t);
      const size = still ? 0.81 : scale * Math.sqrt(peak);
      pose.position.copy(at).addScaledVector(drift, (t - 0.45) * 0.47);
      pose.position.y = kind === 'acid' ? peak * scale * 1.8 : kind === 'fire' || kind === 'frost' ? 0.08 : 1.9 * t;
      pose.rotation.set(drift.z * 0.37, phase, -drift.x * 0.37);
      pose.scale.set(size, size * (kind === 'fire' ? 1 + 0.17 * Math.sin(t * 12 + phase) : 1), size);
      pose.updateMatrix();
      swarm.setMatrixAt(visible++, pose.matrix);
    }
    swarm.count = visible;
    swarm.visible = visible > 0;
    swarm.instanceMatrix.needsUpdate = true;
  };
  tick(0, 0);
  return { root, life, tick };
}

/** Lit oil lives for several turns. Its square stays legible beneath the
 * flames, and the tongues stay put when a neighbouring square goes out. */
export function burningOil(cells: Pt[]) {
  const root = new THREE.Group(), floor = footprint(cells, '#ff7016', true);
  root.name = 'burning-oil';
  root.renderOrder = 1;
  root.add(floor.mesh);
  const flame = mote('fire', '#ff7426');
  const tongues = new THREE.InstancedMesh(flame.geometry, flame.material, cells.length * 6);
  tongues.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tongues.frustumCulled = false;
  tongues.name = 'oil-flames';
  root.add(tongues);
  const spots = cells.flatMap(p => Array.from({ length: 6 }, (_, i) => {
    const phase = p.x * 12.9 + p.y * 78.2 + i * 37.7;
    const angle = i * 1.67 + phase * 0.31;
    const radial = i >= 4 ? 0.14 : 0.56 + 0.21 * Math.cos(phase * 0.91);
    return {
      phase, ember: i === 5,
      x: (p.x + 0.5) * UNIT + radial * Math.cos(angle),
      z: (p.y + 0.5) * UNIT + radial * Math.sin(angle),
      height: (i === 4 ? 1.19 : 0.74) + Math.sin(phase * 0.73) * 0.38,
      width: (i === 4 ? 1.74 : 1.14) + Math.cos(phase * 0.49) * 0.37,
    };
  }));
  let frozen = false;
  const pose = new THREE.Object3D();
  function tick(t: number, still: boolean) {
    if (still && frozen) return;
    frozen = still;
    let visible = 0;
    for (const { x, z, height, phase, width, ember } of spots) {
      if (ember) {
        if (still) continue;
        const rise = (0.73 * t + phase) % 1;
        pose.position.set(x + rise * 0.52, 0.67 + rise * 1.2, z + 0.19 * Math.sin(phase));
        pose.scale.setScalar(0.19 * Math.sin(rise * Math.PI));
      } else {
        const flare = still ? 0 : 0.17 * Math.sin(t * 9 + phase) + 0.085 * Math.cos(t * 13 + x);
        pose.position.set(x, 0.085, z);
        pose.scale.set(width, height + flare, width);
      }
      const sway = still ? 0 : 0.21 * Math.sin(t * 5.2 + phase);
      pose.rotation.set(0.14, phase, sway);
      pose.updateMatrix();
      tongues.setMatrixAt(visible++, pose.matrix);
    }
    tongues.count = visible;
    tongues.instanceMatrix.needsUpdate = true;
  }
  tick(0, true);
  return { root, tick };
}
