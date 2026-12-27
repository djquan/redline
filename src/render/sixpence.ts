import * as THREE from 'three';
import { swatch } from './wardrobe';

/** A blue-bar racing hen. The leg with the note still wears the silver band. */
export function sixpence() {
  const { oval, panel, round, finish } = swatch('sixpence-hen');
  const slate = '#48536c', ink = '#272338', coral = '#e5765c';
  oval('#93a0b4', 0.253, 0.242, 0.397, 0, 0.365, -0.044).rotation.x = -0.16;
  oval('#4b516f', 0.212, 0.267, 0.242, 0, 0.468, 0.15);
  oval('#32817e', 0.199, 0.173, 0.18, 0, 0.584, 0.192);
  oval('#73568c', 0.188, 0.082, 0.183, 0, 0.604, 0.202);
  for (const side of [-1, 1]) {
    oval('#8492a9', 0.099, 0.181, 0.367, side * 0.19, 0.37, -0.138).rotation.x = -0.24;
    for (const z of [-0.144, -0.245]) oval(slate, 0.032, 0.148, 0.04, side * (z < -0.2 ? 0.261 : 0.27), 0.362, z).rotation.x = 0.51;
    oval(slate, 0.13, 0.051, 0.336, side * 0.07, 0.337, -0.381).rotation.x = -0.14;
    round(coral, 0.032, 0.024, 0.21, side * 0.087, 0.126, 0);
    for (const dx of [-1, 1]) oval(coral, 0.023, 0.021, 0.099, side * 0.087 + dx * 0.027, 0.028, 0.052).rotation.y = dx * 0.38;
  }
  round('#c7e8ec', 0.049, 0.049, 0.082, -0.087, 0.107, 0);
  round('#2646ad', 0.052, 0.052, 0.023, -0.087, 0.119, 0);
  round('#fff0ba', 0.044, 0.044, 0.148, 0.132, 0.114, 0.037).rotation.z = -0.29;
  panel('#bc3349', 0.075, 0.034, 0.054, 0.135, 0.121, 0.072);
  const bird = finish();
  const face = swatch('sixpence-head');
  face.oval(slate, 0.19, 0.192, 0.194, 0, 0, 0);
  for (const side of [-1, 1]) {
    face.oval('#f7ad48', 0.043, 0.069, 0.061, side * 0.152, 0.022, 0.094);
    face.oval(ink, 0.037, 0.049, 0.046, side * 0.17, 0.024, 0.102);
    face.oval('#fffbde', 0.014, 0.015, 0.015, side * 0.196, 0.052, 0.121);
  }
  face.round(ink, 0.075, 0.008, 0.176, 0, -0.053, 0.219).rotation.x = -1.24;
  face.oval('#f2edda', 0.071, 0.042, 0.05, 0, 0.01, 0.187);
  const head = face.finish();
  bird.add(head);
  head.position.set(0, 0.776, 0.213);
  head.rotation.set(0.11, -0.48, -0.08);
  bird.position.set(-0.533, 0.207, 0.333);
  bird.scale.setScalar(0.796);
  bird.rotation.y = 0.82;
  return bird;
}

export function post(kind: 'peas' | 'plane' | 'letter') {
  const { round, panel, oval, finish } = swatch(kind === 'peas' ? 'dish-of-peas' : kind === 'plane' ? 'paper-plane' : 'number-four');
  if (kind === 'peas') {
    round('#287379', 0.357, 0.276, 0.14, 0, 0.07, 0);
    round('#ffd488', 0.37, 0.356, 0.034, 0, 0.14, 0);
    for (let i = 0; i < 19; i++) {
      const r = Math.sqrt(i) * 0.065;
      oval(i % 2 ? '#88b839' : '#b3cf55', 0.068, 0.065, 0.068, r * Math.sin(i * 2.4), 0.172 + 0.038 * Math.cos(i), r * Math.cos(i * 2.4));
    }
  } else if (kind === 'plane') {
    const paper = new THREE.BufferGeometry();
    paper.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.11, 0.52, 0, 0.14, -0.44, -0.394, 0.28, -0.44,
      0, 0.11, 0.52, 0.394, 0.28, -0.44, 0, 0.14, -0.44,
      0, 0.11, 0.52, 0, 0.14, -0.44, 0, 0, -0.44,
    ], 3));
    paper.computeVertexNormals();
    const folded = new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ color: '#fff4e2', side: THREE.DoubleSide }));
    folded.name = 'paper-plane';
    folded.castShadow = true;
    return folded;
  } else {
    panel('#fff0c9', 0.74, 0.039, 0.54, 0, 0.025, 0);
    for (const side of [-1, 1]) {
      panel('#b43947', 0.043, 0.015, 0.54, side * 0.331, 0.048, 0);
      for (let i = 0; i < 4; i++) panel('#365480', 0.065, 0.022, 0.057, side * 0.331, 0.052, 0.19 - i * 0.127).rotation.y = 0.34;
    }
    panel('#29304a', 0.056, 0.02, 0.388, 0.066, 0.052, 0);
    panel('#29304a', 0.288, 0.02, 0.052, 0, 0.052, 0.05);
    panel('#29304a', 0.055, 0.02, 0.255, -0.067, 0.052, -0.07).rotation.y = -0.45;
  }
  return finish();
}
