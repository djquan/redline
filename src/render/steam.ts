import * as THREE from 'three';

/** A single ribbon curls away from the heat and thins out in the air. */
export function steamRibbon(source: THREE.Object3D, name: string, x: number, y: number, z: number, tint: [number, number, number] = [1, 0.9, 0.75]) {
  const segments = 18;
  const geometry = new THREE.PlaneGeometry(1, 1, 1, segments);
  const vertices = geometry.getAttribute('position');
  if (vertices instanceof THREE.BufferAttribute) vertices.setUsage(THREE.DynamicDrawUsage);
  const color = new Float32Array(vertices.count * 4);
  for (let i = 0; i < vertices.count; i++) color.set([...tint, 0.42 * Math.sin(Math.PI * Math.floor(i / 2) / segments)], i * 4);
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 4));
  const steam = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false,
  }));
  steam.material.forceSinglePass = true;
  // The transparent floor can otherwise overwrite a wisp when the camera
  // moves past the middle of the ground plane.
  steam.renderOrder = 1;
  steam.name = name;
  steam.position.set(x, y, z);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.04, -0.62), 1.5);
  source.add(steam);
  const curl = (time: number) => {
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, wave = t * Math.sin(12 * t - 3.6 * time);
      const x = 0.15 * wave + 0.12 * t, y = 2.1 * t, z = -0.85 * (1 - Math.exp(-4.5 * t));
      const width = 0.026 + 0.11 * t;
      vertices.setXYZ(i * 2, x - width, y, z + width);
      vertices.setXYZ(i * 2 + 1, x + width, y, z - width);
    }
    vertices.needsUpdate = true;
  };
  curl(0);
  return (time: number) => { if (source.visible) curl(time); };
}
