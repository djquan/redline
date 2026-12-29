import * as THREE from 'three';
import { closeup, printedFace } from './closeup';
import { swatch } from './wardrobe';

const milk = '#fff2c9', blue = '#1362ba', red = '#c93021';

export function lastDrop(empty: boolean) {
  const { cord, finish } = swatch('blue-mug');
  cord(blue, 0.114, [[0.82, 0.52, 0], [1.42, 0.43, 0], [1.39, -0.16, 0], [0.76, -0.49, 0]]);
  const cup = finish();
  const paint = printedFace('sailboat', new THREE.CylinderGeometry(0.94, 0.81, 1.49, 48, 1, true, -Math.PI), 1536, 408, g => {
    g.fillStyle = blue; g.fillRect(0, 0, 1536, 408);
    g.fillStyle = milk;
    for (const y of [21, 370]) g.fillRect(0, y, 1536, 11);
    for (const x of [256, 768, 1280]) {
      g.save(); g.translate(x, 0);
      g.fillStyle = milk; g.fill(new Path2D('M-129 241L0 54V241ZM20 91L112 241H20Z'));
      g.fillStyle = '#ff8331'; g.fill(new Path2D('M-148 258H143L85 315H-85Z'));
      g.restore();
    }
  });
  const inside = new THREE.Mesh(new THREE.CylinderGeometry(0.867, 0.749, 1.44, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: milk, side: THREE.BackSide }));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.905, 0.052, 10, 48), new THREE.MeshStandardMaterial({ color: milk }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.729;
  const fish = printedFace('silver-minnow', new THREE.CircleGeometry(0.77, 48), 512, 512, g => {
    g.fillStyle = milk; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#1d4873'; g.lineWidth = 12; g.lineJoin = 'round';
    g.fillStyle = '#abd9dc';
    const form = new Path2D('M66 248 Q140 163 218 187 L270 150 L269 199 Q320 221 353 250 L435 182 L413 258 L437 319 L348 272 Q211 393 66 248Z');
    g.fill(form); g.stroke(form); g.stroke(new Path2D('M173 194Q221 248 169 310'));
    g.fillStyle = '#1d4873'; g.beginPath(); g.arc(138, 241, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.fill(new Path2D('M215 215L244 206L262 234L231 244Z'));
  });
  fish.rotation.x = -Math.PI / 2;
  fish.position.y = -0.709;
  cup.add(paint, inside, rim, fish);
  if (!empty) {
    const tea = swatch('last-sip');
    tea.round('#974317', 0.79, 0.75, 0.36, 0, -0.514, 0);
    cup.add(tea.finish());
  }
  return closeup(cup, true, (time, lift) => {
    cup.position.x = -0.23;
    cup.rotation.set(0.25 + Number(empty) * 1.18 * THREE.MathUtils.smoothstep(time, 0.29, 0.96), -0.42 * (1 - lift), 0.04);
  });
}

export function elevenSneezes() {
  const bowl = swatch('star-soup'), pot = swatch('pepper-pot');
  bowl.round(red, 1.21, 0.66, 0.8, 0, -0.44, 0);
  bowl.round(milk, 1.23, 1.22, 0.099, 0, 0, 0);
  bowl.round('#e98a22', 1.13, 1.14, 0.017, 0, 0.054, 0);
  for (let i = 1; i <= 17; i++) {
    const x = Math.sqrt(i / 19) * Math.cos(i * 2.4), z = Math.sqrt(i / 19) * Math.sin(i * 2.4);
    for (let j = 0; j < 3; j++) bowl.panel('#ffeb88', 0.198, 0.022, 0.06, x, 0.071, z).rotation.y = j * Math.PI / 3 + i;
  }
  for (let i = 0; i < 71; i++) {
    const r = 0.104 * Math.sqrt(i), a = i * 1.52;
    bowl.oval('#3f231b', 0.019, 0.018, 0.023, r * Math.sin(a), 0.094, r * Math.cos(a));
  }
  pot.round('#48281c', 0.228, 0.285, 0.58, 0, 0, 0);
  pot.round(milk, 0.23, 0.234, 0.13, 0, 0.339, 0);
  pot.oval(milk, 0.23, 0.12, 0.23, 0, 0.397, 0);
  for (const x of [-0.105, 0, 0.105]) pot.oval('#331a18', 0.026, 0.014, 0.027, x, 0.51 - x * x, 0);
  const scene = new THREE.Group(), plate = bowl.finish(), pepper = pot.finish();
  plate.rotation.x = 0.69;
  plate.position.set(-0.3, -0.26, 0);
  scene.add(plate, pepper);
  return closeup(scene, true, t => {
    const shake = Math.sin(22 * t) * (1 - t);
    pepper.position.set(0.92, 0.85 + 0.23 * shake, 0.14);
    pepper.rotation.z = 2.23 + 0.4 * shake;
  });
}
