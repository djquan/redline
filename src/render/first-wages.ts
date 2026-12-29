import * as THREE from 'three';
import type { Look } from '../rules/look';
import type { PennyShot } from '../story/director';
import { closeup } from './closeup';
import { swatch } from './wardrobe';

// Two left hands, as in the later meeting at the window. Even the scar matches.
function palm(look: Look, below: boolean) {
  const { panel, oval, round, cord, finish } = swatch(below ? 'other-palm' : 'your-palm');
  const tint = (color: string) => below ? '#' + new THREE.Color(color).lerp(new THREE.Color('#467ebd'), 0.48).getHexString() : color;
  const skin = tint(look.skin), braid = tint(look.accent);
  round(tint(look.cloth), 0.43, 0.62, 5, 0, -3.01, -0.1);
  round(tint('#422739'), 0.48, 0.5, 0.29, 0, -0.56, -0.08);
  for (const y of [-0.69, -0.43]) round(braid, 0.51, 0.51, 0.054, 0, y, -0.08);
  for (let i = -2; i <= 2; i++) panel(braid, 0.08, 0.08, 0.04, i * 0.16, -0.56, 0.4 - i * i * 0.028, Math.PI / 4);
  oval(skin, 0.53, 0.58, 0.22, 0, -0.02, 0);
  oval(skin, 0.516, 0.244, 0.174, 0, 0.293, 0.01);
  for (const [i, length] of [0.51, 0.64, 0.69, 0.61].entries()) {
    const x = (i - 1.5) * 0.245;
    const center = 0.29 + length * 0.44;
    round(skin, 0.118, 0.136, length, x, center, 0).rotation.z = -x * 0.33;
    oval(skin, 0.118, 0.123, 0.118, x + length * 0.5 * Math.sin(x * 0.33), center + length * 0.49, 0);
  }
  oval(skin, 0.174, 0.412, 0.17, 0.52, 0.065, 0.118).rotation.z = -0.58;
  cord(tint('#ffe9cb'), 0.024, [[0.464, 0.21, 0.223], [0.58, 0.16, 0.291], [0.62, 0.204, 0.289], [0.708, 0.186, 0.237]]);
  return finish();
}

function penny() {
  const { round, panel, oval, finish } = swatch('first-wages');
  const edge = '#ffbc62', stamp = '#fff0af';
  round('#863b22', 0.35, 0.35, 0.085, 0, 0, 0).rotation.x = Math.PI / 2;
  round(edge, 0.349, 0.349, 0.035, 0, 0, 0.05).rotation.x = Math.PI / 2;
  round('#b55326', 0.308, 0.308, 0.033, 0, 0, 0.073).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    oval(edge, 0.021, 0.021, 0.017, Math.cos(angle) * 0.258, Math.sin(angle) * 0.258, 0.092, 6);
  }
  panel(stamp, 0.069, 0.33, 0.043, 0, 0, 0.098);
  panel(stamp, 0.13, 0.057, 0.043, -0.042, 0.11, 0.098, 0.66);
  panel(stamp, 0.205, 0.052, 0.043, 0, -0.15, 0.098);
  return finish();
}

export function firstWages(look: Look, shot: PennyShot['penny']) {
  const scene = new THREE.Group();
  const you = palm(look, false), other = palm(look, true), coin = penny();
  you.position.set(-0.97, -0.56, 0.25);
  other.position.set(0.97, 0.56, -0.25);
  you.rotation.z = -0.46;
  const strand = swatch('penny-thread');
  strand.cord('#fd173a', 0.039, [[-1.47, -1.1, 0.56], [-0.97, -0.56, 0.59], [0, 0, 0.34], [0.97, 0.56, 0.09], [1.47, 1.1, 0.06]]);
  const knot = swatch('penny-knot');
  for (const side of [-1, 1]) knot.cord('#fb263b', 0.034, [[0, 0, 0], [side * 0.13, 0.09, 0], [side * 0.16, -0.02, 0], [0, 0, 0]]);
  const bow = knot.finish();
  const glints = swatch('copper-light');
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    glints.panel('#ffdc72', 0.042, i % 2 ? 0.12 : 0.23, 0.04, 0.52 * Math.sin(angle), 0.52 * Math.cos(angle), 0.12, -angle);
  }
  const rays = glints.finish();
  for (const part of [rays, coin]) part.traverse(mesh => {
    if (mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial) {
      mesh.material.emissive.set(part === coin ? '#772e0a' : '#ffe484');
    }
  });
  bow.position.set(-1.31, -0.85, 0.63);
  scene.add(you, other, strand.finish(), coin, bow, rays);
  return closeup(scene, shot !== 'choose', (t, lift) => {
    const slide = shot === 'sent' ? THREE.MathUtils.smoothstep(t, 0.07, 0.78) : 0;
    const tug = shot === 'kept' ? Math.sin(t * Math.PI) : 0;
    scene.position.y = shot === 'offer' ? lift - 1 : 0;
    other.rotation.z = Math.PI - 0.46 + slide * 0.24 * Math.sin(t * 4 * Math.PI) - tug * 0.18;
    bow.visible = shot === 'kept';
    bow.scale.setScalar(lift);
    coin.position.lerpVectors(you.position, other.position, slide);
    coin.position.z += 0.44 + 0.3 * Math.sin(slide * Math.PI);
    rays.position.copy(coin.position);
    rays.visible = slide > 0.7;
    rays.scale.setScalar(0.81 + 0.36 * Math.sin(slide * Math.PI));
    coin.rotation.set(0.06, 0.68 * Math.sin(slide * Math.PI), -0.17 + slide * 0.44);
  });
}
