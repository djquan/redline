import * as THREE from 'three';

/** The high panes of the Kettle catch the moon. The window behind the hearth faces away. */
export function moonlight(room: THREE.Group) {
  const panes = room.getObjectsByProperty('name', 'tollgate-at-night')
    .filter(pane => pane.parent?.rotation.y === 0)
    .map(pane => pane.getWorldPosition(new THREE.Vector3()));
  const lamp = room.getObjectByName('kettle-lamp');
  if (!panes.length || !lamp) return;

  // Project the arch onto the boards. All the panes share a mask and a direction.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const arch = new Path2D('M32 226 V115 A96 89 0 0 1 224 115 V226 Z');
  const falloff = g.createLinearGradient(0, 26, 0, 226);
  falloff.addColorStop(0, '#ffffff66');
  falloff.addColorStop(0.58, '#fff');
  falloff.addColorStop(1, '#ffffff9a');
  g.filter = 'blur(9px)';
  g.fillStyle = falloff;
  g.fill(arch);
  g.filter = 'blur(2px)';
  g.fill(arch);
  g.globalCompositeOperation = 'destination-out';
  g.strokeStyle = '#000c';
  g.lineWidth = 6;
  for (let x = -64; x < 384; x += 64) {
    g.beginPath();
    g.moveTo(x - 160, 256); g.lineTo(x, 0); g.lineTo(x + 160, 256);
    g.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false; // The top of the arch falls farthest from the wall.
  const material = new THREE.MeshBasicMaterial({
    map, color: '#80c6ff', transparent: true,
    opacity: 0.29, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const pool = new THREE.PlaneGeometry(3.1, 6.4).rotateX(-Math.PI / 2);
  pool.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -0.37, 0));
  const light = new THREE.InstancedMesh(pool, material, panes.length);
  light.name = 'leaded-moonlight';
  const bar = room.getObjectByName('kettle-counter');
  panes.forEach(({ x, z }, i) => {
    const cast = new THREE.Matrix4().makeTranslation(x - 2, 0.017, z + 5.4);
    // Only a little reflected light reaches the floor behind the counter.
    if (bar && Math.abs(x - bar.position.x) < 6) light.setColorAt(i, new THREE.Color(0.24, 0.24, 0.24));
    light.setMatrixAt(i, cast);
  });
  room.add(light);

  // A soft shaft that dissipates on the way down, with a brighter center.
  const shaft = new THREE.PlaneGeometry(1, 1, 10, 5);
  const vertices = shaft.getAttribute('position');
  const color = new Float32Array(vertices.count * 4);
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i), t = 0.5 - vertices.getY(i);
    const fade = Math.cos(Math.PI * u) ** 2 * (1 - t) * Math.min(1, t * 6);
    vertices.setXYZ(i, u * (3.1 + t) - 2.3 * t, 3.21 - 3.2 * t, 0.45 + 6.2 * t);
    color.set([0.21, 0.52, 1, fade * 0.18], i * 4);
  }
  shaft.setAttribute('color', new THREE.BufferAttribute(color, 4));
  const beams = new THREE.InstancedMesh(shaft, new THREE.MeshBasicMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true, toneMapped: false,
  }), panes.length);
  panes.forEach(({ x, z }, i) => beams.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z)));
  room.add(beams);
  return lamplight(room, panes, lamp.getWorldPosition(new THREE.Vector3()));
}

/** One small moving mesh for the moth at the lamp and the dust in the light. */
function lamplight(room: THREE.Group, panes: THREE.Vector3[], lamp: THREE.Vector3) {
  const geometry = new THREE.BufferGeometry();
  const motes = panes.flatMap((pane, i) => Array.from({ length: 7 }, (_, j) =>
    ({ pane, phase: j * 2.4 + i, height: 0.31 + 0.29 * j, size: 0.015 + 0.009 * (j % 3) })));
  const points = new THREE.BufferAttribute(new Float32Array(9 * (motes.length + 2)), 3).setUsage(THREE.DynamicDrawUsage);
  const paint = new Float32Array(points.count * 4);
  for (let i = 0; i < points.count; i++) paint.set(i < 6 ? [1, 0.79, 0.34, 1] : [0.62, 0.86, 1, 0.57], i * 4);
  geometry.setAttribute('position', points);
  geometry.setAttribute('color', new THREE.BufferAttribute(paint, 4));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    side: THREE.DoubleSide, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
  }));
  mesh.material.forceSinglePass = true;
  mesh.name = 'lamplight';
  room.add(mesh);
  const tick = (t: number) => {
    const x = lamp.x + 0.75 * Math.sin(t * 1.9), y = lamp.y + 0.46 * Math.sin(3.1 * t), z = lamp.z + 0.73 + Math.cos(t * 1.9) * 0.24;
    const flap = Math.sin(t * 24);
    for (let wing = 0; wing < 2; wing++) {
      const span = (wing ? 1 : -1) * (0.13 - 0.04 * flap);
      points.setXYZ(wing * 3, x, y, z);
      points.setXYZ(wing * 3 + 1, x + span, y + 0.04 + flap * 0.1, z - span);
      points.setXYZ(wing * 3 + 2, x + span * 0.65, y - 0.06 + flap * 0.08, z - span * 0.65);
    }
    let i = 6;
    for (const { pane, phase, height, size } of motes) {
      const y = height + 0.21 * Math.sin(phase + t * 0.6);
      const z = pane.z + (3.24 - height) * 2 + 0.35 * Math.cos(phase * 3 + t * 0.34);
      const x = pane.x - (z - pane.z) * 0.37 + 0.81 * Math.sin(phase + t * 0.28);
      points.setXYZ(i++, x - size, y, z + size);
      points.setXYZ(i++, x + size, y, z - size);
      points.setXYZ(i++, x, y + size * 2, z);
    }
    points.needsUpdate = true;
  };
  tick(0);
  geometry.computeBoundingSphere();
  geometry.boundingSphere!.radius += 2;
  return tick;
}
