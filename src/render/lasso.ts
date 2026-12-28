import * as THREE from 'three';
import type { Actor } from './actor';
import { glow } from './solids';

const up = new THREE.Vector3(0, 1, 0);

/** All positions relative to the quarry, so the loop stays on them as they slide. */
export class Lasso extends THREE.Group {
  private readonly hemp = glow('#e4a74d', 0.38);
  private readonly loop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.065, 6, 32), this.hemp);
  private readonly cord = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 6), this.hemp);
  private readonly end = new THREE.Vector3();
  private readonly delta = new THREE.Vector3();
  flight = 1;

  constructor(readonly hunter: Actor) {
    super();
    this.name = 'ranger-line';
    this.add(this.loop, this.cord);
  }

  follow(prey: Actor) {
    const t = this.flight, arc = 4 * t * (1 - t);
    const anchor = this.end.subVectors(this.hunter.root.position, prey.root.position);
    anchor.y += this.hunter.height * 0.53;
    const loop = this.loop;
    loop.position.copy(anchor).multiplyScalar(1 - t);
    loop.position.y += prey.height * 0.34 * t + 1.45 * arc;
    loop.rotation.x = Math.PI / 2 - arc * 0.6;
    const radius = (prey.large ? 1.35 : 0.69) * (t + 0.85 * arc);
    loop.scale.setScalar(radius);
    const delta = this.delta.subVectors(anchor, loop.position), gap = delta.length();
    this.cord.visible = gap > radius;
    if (!this.cord.visible) return;
    this.cord.position.copy(anchor).addScaledVector(delta, (radius / gap - 1) / 2);
    this.cord.scale.y = gap - radius;
    this.cord.quaternion.setFromUnitVectors(up, delta.normalize());
  }
}
