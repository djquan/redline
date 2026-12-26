import * as THREE from 'three';
import type { Attack } from '../rules/creature';
import type { Actor } from './actor';
import { arrow, loadBolt, nock } from './archery';
import { release } from './assets';
import { buildGear } from './gear';
import { swatch } from './wardrobe';

const Y = new THREE.Vector3(0, 1, 0);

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
export async function readyShot(actor: Actor, attack: Attack, distance: number) {
  const bomb = attack.traits.includes('bomb');
  const thrown = attack.traits.some(t => t.startsWith('thrown'));
  const sling = !attack.model && attack.type === 'bludgeoning';
  const bow = !bomb && !thrown && !sling;
  const launcher = bow ? attack.model ?? 'bow' : undefined;
  const grip = actor.grip(launcher === 'bow' || (thrown && attack.hand === 'off') ? 'off' : 'main');
  const temporary = launcher && !actor.carries(launcher) ? await buildGear(launcher) : null;
  const weapon = temporary ?? grip?.children.find(o => o.userData.gear && o.visible);
  const projectile = bomb ? flask() : sling ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.15), new THREE.MeshStandardMaterial({ color: '#a68f7a' }))
    : thrown && attack.model ? await buildGear(attack.model) : launcher === 'crossbow' && weapon ? loadBolt(weapon) : arrow(false);
  if (!projectile) return;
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
    grip?.add(projectile);
  }
  const right = actor.grip('main');
  const string = launcher === 'bow' && weapon && right ? nock(weapon, right, projectile) : undefined;
  let launched = false;
  const restore = () => {
    if (!launched) {
      string?.release();
      projectile.removeFromParent();
      release(projectile, true);
    }
    if (temporary) { temporary.removeFromParent(); release(temporary, true); }
    for (const item of covered) item.visible = true;
  };
  const speed = bomb ? 24 : thrown || sling ? 34 : launcher === 'crossbow' ? 52 : 43;
  const life = THREE.MathUtils.clamp(distance / speed, bomb ? 0.26 : 0.16, bomb ? 0.48 : 0.35);
  const launch = (from: THREE.Vector3, to: THREE.Vector3, miss: boolean, reduced: boolean) => {
    const origin = (bow && weapon ? projectile : grip)?.getWorldPosition(new THREE.Vector3()) ?? from;
    launched = true;
    string?.release();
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
        const reach = attack.model === 'spear' ? 2 : launcher === 'crossbow' ? 0.65 : 0.905;
        projectile.position.addScaledVector(tangent, -reach * actor.look.scale * t);
      }
    };
    move(0);
    return { flight, move };
  };
  return { life, launch, restore, draw: string?.draw };
}
