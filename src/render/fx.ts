import * as THREE from 'three';
import { SeededRng } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Fx } from '../rules/data/spells';
import { UNIT } from './ground';

type Visual = THREE.Mesh<THREE.BufferGeometry, THREE.Material> | THREE.Points<THREE.BufferGeometry, THREE.Material> | THREE.Sprite;
interface Live { object: Visual; life: number; age: number; tick: (k: number, age: number) => void }

const softDot = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!, grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#ffff'); grad.addColorStop(0.35, '#fff9'); grad.addColorStop(1, '#fff0');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return (t = new THREE.CanvasTexture(c));
  };
})();

export const cellCenter = (p: Pt, y = 0, space = 1) => new THREE.Vector3((p.x + space / 2) * UNIT, y, (p.y + space / 2) * UNIT);

/** Short-lived visuals. Everything adds itself, animates on the stage clock, and cleans up. */
export class Effects {
  readonly root = new THREE.Group();
  private live: Live[] = [];
  private rng = new SeededRng(0);
  seed(seed: number) { this.rng = new SeededRng(seed); }

  private add(object: Visual, life: number, tick: Live['tick']) { this.root.add(object); this.live.push({ object, life, age: 0, tick }); }

  /** Effects may start new ones while ticking, so this builds the next list as it goes. */
  tick(dt: number) {
    const current = this.live;
    this.live = [];
    for (const l of current) {
      l.age += dt;
      if (l.age < l.life) { this.live.push(l); l.tick(l.age / l.life, l.age); continue; }
      l.object.removeFromParent();
      if (!(l.object instanceof THREE.Sprite)) l.object.geometry.dispose();
      l.object.material.dispose();
    }
  }

  private glowMaterial(color: string, opacity = 1) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }); }

  sparks(at: THREE.Vector3, color: string, count = 22, speed = 4, size = 0.32, life = 0.7, gravity = 6) {
    const pos = new Float32Array(count * 3), v: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) { at.toArray(pos, i * 3); v.push(new THREE.Vector3(this.rng.next() - 0.5, this.rng.next() * 0.9, this.rng.next() - 0.5).normalize().multiplyScalar(speed * (0.4 + this.rng.next() * 0.8))); }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const material = new THREE.PointsMaterial({ color, size: size * 22, map: softDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: false });
    const points = new THREE.Points(geometry, material); points.frustumCulled = false;
    this.add(points, life, (k, age) => { for (let i = 0; i < count; i++) { pos[i * 3] = at.x + v[i]!.x * age; pos[i * 3 + 1] = Math.max(0.05, at.y + v[i]!.y * age - (gravity * age * age) / 2); pos[i * 3 + 2] = at.z + v[i]!.z * age; } geometry.attributes.position!.needsUpdate = true; material.opacity = 1 - k * k; });
  }

  flash(at: THREE.Vector3, color: string, size = 2, life = 0.35) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.position.copy(at);
    this.add(s, life, (k) => { s.scale.setScalar(size * (0.5 + k)); s.material.opacity = 1 - k; });
  }

  /** Three lit cars and a headlight, crossing the whole map. */
  express(row: number, rows: number, width: number, life = 1.1) {
    const deep = rows * UNIT, z = (row + rows / 2) * UNIT, length = 13, span = width * UNIT;
    const car = (geometry: THREE.BufferGeometry, color: string, behind: number, y: number) => {
      const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color }));
      this.add(m, life, (k) => { m.position.set(-length + k * (span + length * 5) - behind, y, z); });
    };
    for (let i = 0; i < 3; i++) { car(new THREE.BoxGeometry(length - 0.6, 3.2, deep * 0.8), '#39455c', i * length, 1.7); car(new THREE.BoxGeometry(length - 2, 0.9, deep * 0.84), '#ffd98a', i * length, 2.2); car(new THREE.BoxGeometry(length - 0.6, 0.35, deep * 0.86), '#ff3b52', i * length, 1.2); }
    car(new THREE.SphereGeometry(0.7, 12, 8), '#ffffff', -length / 2, 1.2);
  }

  ring(at: THREE.Vector3, color: string, radius: number, life = 0.7) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), this.glowMaterial(color)); m.rotation.x = -Math.PI / 2; m.position.copy(at).setY(0.08);
    this.add(m, life, (k) => { m.scale.setScalar(Math.max(0.01, radius * (1 - (1 - k) ** 3))); (m.material as THREE.MeshBasicMaterial).opacity = 1 - k; });
  }

  bolt(from: THREE.Vector3, to: THREE.Vector3, color: string, life = 0.32) {
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); core.scale.setScalar(1.3);
    let next = 0;
    this.add(core, life, (k, age) => { core.position.lerpVectors(from, to, k); core.position.y += Math.sin(k * Math.PI) * 0.4; if (age > next) { next = age + 0.03; this.flash(core.position.clone(), color, 0.7, 0.25); } });
  }

  arrow(from: THREE.Vector3, to: THREE.Vector3, life = 0.22) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), new THREE.MeshBasicMaterial({ color: '#e6d9b8' }));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    this.add(m, life, (k) => { m.position.lerpVectors(from, to, k); });
  }

  lightning(points: THREE.Vector3[], color: string, life = 0.4) {
    for (let s = 1; s < points.length; s++) for (const width of [0.05, 0.14]) {
      const a = points[s - 1]!, b = points[s]!, path = Array.from({ length: 11 }, (_, i) => a.clone().lerp(b, i / 10).add(i && i < 10 ? new THREE.Vector3(this.rng.next() - 0.5, this.rng.next() - 0.5, this.rng.next() - 0.5).multiplyScalar(0.7) : new THREE.Vector3()));
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0), 24, width, 4), this.glowMaterial(width < 0.1 ? '#ffffff' : color, width < 0.1 ? 1 : 0.5));
      this.add(m, life, (k) => { m.visible = Math.cos(k * 41) > k * 1.4 - 1; });
    }
  }

  beam(from: THREE.Vector3, to: THREE.Vector3, color: string, life = 0.55) {
    for (const [r, o] of [[0.05, 1], [0.2, 0.35]] as const) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, from.distanceTo(to), 8, 1, true), this.glowMaterial(color, o)); m.position.lerpVectors(from, to, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      this.add(m, life, (k) => { m.scale.x = m.scale.z = Math.max(0.01, Math.sin(k * Math.PI) * 1.4); });
    }
  }

  washCells(cells: Pt[], color: string, from: THREE.Vector3, life = 0.9) {
    const plane = new THREE.PlaneGeometry(UNIT * 0.96, UNIT * 0.96);
    for (const p of cells) {
      const at = cellCenter(p, 0.09), delay = Math.min(0.45, at.distanceTo(from) * 0.035);
      const m = new THREE.Mesh(plane.clone(), this.glowMaterial(color, 0)); m.rotation.x = -Math.PI / 2; m.position.copy(at);
      let lit = false;
      this.add(m, life + delay, (_, age) => { const k = (age - delay) / life; if (k < 0) return; if (!lit) { lit = true; this.sparks(at.clone().setY(0.4), color, 5, 2.4, 0.5, 0.6, 1); } (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k); });
    }
  }

  /** Plays a spell and returns the seconds until it lands. */
  spell(fx: Fx, from: THREE.Vector3, targets: THREE.Vector3[], cells: Pt[], point: THREE.Vector3 | undefined): number {
    const { color, shape } = fx;
    this.flash(from, color, 1.6, 0.3);
    switch (shape) {
      case 'bolt': for (const t of targets) this.bolt(from, t, color); return 0.32;
      case 'arc': this.lightning([from, ...targets], color); for (const t of targets) this.sparks(t, color); return 0.15;
      case 'beam': for (const t of targets) { this.beam(from, t, color); this.sparks(t, color, 12, 2, 0.3, 0.8, -1); } return 0.25;
      case 'strike': for (const t of targets) { this.beam(t.clone().setY(9), t.clone().setY(0), color, 0.45); this.ring(t, color, 1.6); this.sparks(t, color, 14, 3); } return 0.2;
      case 'touch': for (const t of targets) { this.ring(t, color, 1.5, 0.8); this.sparks(t.clone().setY(0.3), color, 18, 1.8, 0.3, 1, -2.5); } return 0.2;
      case 'aura': this.ring(from, color, 6, 0.9); for (const t of targets) this.sparks(t.clone().setY(0.4), color, 12, 1.6, 0.3, 0.9, -2); return 0.25;
      case 'cone': this.washCells(cells, color, from); return 0.3;
      case 'burst': if (point) { this.bolt(from, point, color, 0.25); this.washCells(cells, color, point); this.ring(point, color, 4, 0.6); } return 0.35;
    }
  }
}
