import * as THREE from 'three';
import type { Attack } from '../rules/creature';
import type { Actor } from './actor';
import { release } from './assets';
import { buildGear } from './gear';
import { swatch } from './wardrobe';

const Y = new THREE.Vector3(0, 1, 0);

/** One tapered stroke in the plane of the attack. Parameterize the sweep
 * by the clip's contact frame so it also reads on a slow display. */
export function bladeTrail(from: THREE.Vector3, to: THREE.Vector3, attack: Attack, hit: number, critical: boolean) {
  const chop = ['greatsword', 'greataxe', 'glaive'].includes(attack.model ?? '');
  const delta = to.clone().sub(from).setY(0);
  const direction = delta.z < delta.x ? -1 : 1;
  const segments = 28, positions = [], colors = [], indices = [];
  const radius = Math.min(1.62, delta.length() * 0.54);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments, angle = (t - 0.5) * 2.07, arc = Math.sin(angle);
    const weight = Math.sin(t * Math.PI);
    const x = chop ? 0.23 * arc : direction * arc;
    const y = chop ? -arc : -0.45 * arc;
    const z = Math.cos(angle);
    const width = weight * (critical ? 0.45 : 0.31);
    for (const r of [radius - width, radius - width * 0.21, radius]) positions.push(x * r, y * r, z * r);
    colors.push(1, 0.31, 0.035, 0, 1, critical ? 0.48 : 0.81, critical ? 0.09 : 0.41, 0.73 * weight, 1, 1, 0.92, weight);
    if (i) for (const v of [3 * i, 3 * i + 1]) indices.push(v - 3, v - 2, v, v, v - 2, v + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  material.forceSinglePass = true;
  const blade = new THREE.Mesh(geometry, material);
  blade.name = 'blade-trail';
  blade.rotation.y = Math.atan2(delta.x, delta.z);
  blade.position.copy(to).addScaledVector(delta.normalize(), -radius - 0.36);
  blade.position.y = Math.min(from.y, to.y);
  const trace = (_: number, age: number) => {
    const t = THREE.MathUtils.clamp((age - hit + 0.086) / 0.15, 0, 1);
    geometry.setDrawRange(0, Math.round(segments * t) * 12);
    material.opacity = 1 - THREE.MathUtils.smoothstep(age - hit, 0.02, 0.17);
  };
  return { blade, trace };
}

/** Shaft, broadhead, binding and two flights. Local Y points at the target. */
function arrow(bolt: boolean) {
  const { panel, round, finish } = swatch(bolt ? 'quarrel' : 'arrow');
  const length = bolt ? 0.81 : 1.32;
  round('#936333', 0.036, 0.036, length, 0, 0, 0);
  round('#ede8dc', 0, 0.115, 0.29, 0, length / 2 + 0.1, 0);
  round('#ffbe54', 0.053, 0.053, 0.09, 0, length / 2 - 0.076, 0);
  for (const s of [-1, 1]) panel(bolt ? '#d67040' : '#ffe8ba', 0.083, 0.26, 0.056, s * 0.069, -length / 2 + 0.116, 0, s * 0.31);
  const shaft = finish();
  shaft.children.forEach(c => { c.castShadow = false; });
  return shaft;
}

function flask() {
  const { panel, round, finish } = swatch('fire-flask');
  round('#d54117', 0.21, 0.19, 0.28, 0, 0, 0);
  round('#ff9036', 0.086, 0.21, 0.09, 0, 0.185, 0);
  round('#512836', 0.105, 0.105, 0.115, 0, 0.261, 0);
  round('#ffd467', 0.22, 0.22, 0.052, 0, -0.012, 0);
  panel('#ffffbc', 0.045, 0.15, 0.05, 0.033, 0.376, 0, -0.57);
  return finish();
}

/** A short streak following the same parabola as the missile. It helps a
 * small arrow read in a wide shot without enlarging it in close-ups. */
function slipstream(origin: THREE.Vector3, delta: THREE.Vector3, height: number, fire: boolean) {
  const geometry = new THREE.BufferGeometry(), vertices = new THREE.BufferAttribute(new Float32Array(30), 3);
  geometry.setAttribute('position', vertices);
  const colors = [], indices = [];
  for (let i = 0; i < 5; i++) {
    const v = 2 * i;
    for (let j = 0; j < 2; j++) colors.push(1, fire ? 0.37 : 0.87, fire ? 0.035 : 0.5, 0.68 * (1 - i / 4));
    if (i) indices.push(v - 2, v - 1, v, v - 1, v, v + 1);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
  }));
  mesh.material.forceSinglePass = true;
  mesh.frustumCulled = false;
  const span = Math.min(0.32, 2.25 / delta.length()), point = new THREE.Vector3();
  const trace = (t: number) => {
    for (let i = 0; i < 5; i++) {
      const k = Math.max(0, t - span * i / 4);
      point.copy(origin).addScaledVector(delta, k);
      point.y += 4 * height * k * (1 - k);
      const w = (fire ? 0.105 : 0.062) * (1 - i / 5);
      vertices.setXYZ(2 * i, point.x, point.y - w, point.z);
      vertices.setXYZ(2 * i + 1, point.x, point.y + w, point.z);
    }
    vertices.needsUpdate = true;
  };
  return { mesh, trace };
}

/** A bow shot uses both hands. A thrown hand weapon leaves the throwing
 * hand while in flight. The loadout itself belongs to the encounter. */
export async function readyShot(actor: Actor, attack: Attack) {
  const bomb = attack.traits.includes('bomb');
  const thrown = attack.traits.some(t => t.startsWith('thrown'));
  const sling = !attack.model && attack.type === 'bludgeoning';
  const bow = !bomb && !thrown && !sling;
  const launcher = bow ? attack.model ?? 'bow' : undefined;
  const projectile = bomb ? flask() : sling ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.15), new THREE.MeshStandardMaterial({ color: '#a68f7a' }))
    : thrown && attack.model ? await buildGear(attack.model) : arrow(launcher === 'crossbow');
  if (!projectile) return;
  const grip = actor.grip(launcher === 'bow' ? 'off' : 'main');
  const temporary = launcher && !actor.carries(launcher) ? await buildGear(launcher) : null;
  const covered: THREE.Object3D[] = [];
  function cover(slot?: THREE.Object3D) {
    for (const item of slot?.children ?? []) {
      if (item.userData.gear && item.visible) { item.visible = false; covered.push(item); }
    }
  }
  if (temporary) {
    cover(actor.grip('main'));
    cover(actor.grip('off'));
    grip?.add(temporary);
  } else if (!bow) {
    cover(grip);
    if (attack.hand === 'off' && attack.model && !actor.carries(attack.model)) cover(actor.grip('off'));
    grip?.add(projectile);
  }
  const restore = () => {
    if (temporary) { temporary.removeFromParent(); release(temporary, true); }
    for (const item of covered) item.visible = true;
  };
  const life = bomb ? 0.3 : 0.2;
  const launch = (from: THREE.Vector3, to: THREE.Vector3, miss: boolean, reduced: boolean) => {
    const origin = grip?.getWorldPosition(new THREE.Vector3()) ?? from;
    const delta = to.clone().sub(origin);
    const side = new THREE.Vector3().crossVectors(Y, delta).normalize();
    if (miss) {
      delta.addScaledVector(side, 1.18);
      side.crossVectors(Y, delta).normalize();
    }
    const spin = thrown && attack.model !== 'spear';
    const height = reduced ? 0 : Math.min(delta.length() * 0.16, bomb ? 2.5 : thrown || sling ? 1.45 : 0.48);
    const tangent = new THREE.Vector3(), edge = new THREE.Vector3(), basis = new THREE.Matrix4();
    const flight = new THREE.Group();
    flight.name = 'flying-' + (thrown ? attack.model : sling ? 'stone' : projectile.name);
    const wake = reduced ? undefined : slipstream(origin, delta, height, bomb);
    if (wake) flight.add(wake.mesh);
    flight.add(projectile);
    projectile.scale.setScalar(actor.look.scale);
    const move = (t: number) => {
      wake?.trace(t);
      projectile.position.copy(origin).addScaledVector(delta, t);
      projectile.position.y += 4 * height * t * (1 - t);
      tangent.copy(delta);
      tangent.y += 4 * height * (1 - 2 * t);
      if (bomb || sling) projectile.rotation.z = reduced ? 0 : Math.PI * t;
      else {
        tangent.normalize();
        // Keep the cutting edge in the plane of the throw, regardless of
        // which way across the map the thrower faces.
        edge.crossVectors(tangent, side).normalize();
        projectile.quaternion.setFromRotationMatrix(basis.makeBasis(edge, tangent, side));
        if (spin && !reduced) projectile.rotateOnWorldAxis(side, Math.PI * 2 * t);
      }
      // Align the point of a long projectile with the impact position.
      if (attack.model === 'spear' || bow) {
        const reach = attack.model === 'spear' ? 2 : launcher === 'crossbow' ? 0.55 : 0.81;
        projectile.position.addScaledVector(tangent, -reach * actor.look.scale * t);
      }
    };
    move(0);
    return { flight, move };
  };
  return { life, launch, restore };
}
