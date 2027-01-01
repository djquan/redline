import * as THREE from 'three';
import { dawnBell, foldMap, gravityWell, missedBeat, promisedReturn, whistleStop } from './class-magic';
import { SeededRng } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Spell } from '../rules/data/spells';
import { type Element, spellField } from './spellfield';
import { UNIT } from './ground';
import { nightExpress } from './express';
import { release } from './assets';
import { discharge, exchangeCoil, missile, ray, returningWeapon } from './spellpaths';
import { sigil, spellFocus, type Sigil } from './sigils';

type Visual = THREE.Mesh<THREE.BufferGeometry, THREE.Material> | THREE.Points<THREE.BufferGeometry, THREE.Material> | THREE.Sprite;
interface Live { object: THREE.Object3D; dispose: () => void; life: number; age: number; tick: (k: number, age: number) => void }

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

  constructor(private readonly reduced: () => boolean) {
    // The ground uses transparency for cutouts. Draw the effects after it
    // and the movement overlay, even on the far side of the map.
    this.root.renderOrder = 5;
  }
  seed(seed: number) { this.rng = new SeededRng(seed); }

  private add(object: Visual, life: number, tick: Live['tick'], delay = 0) {
    this.track(object, life, tick, delay, () => {
      if (!(object instanceof THREE.Sprite)) object.geometry.dispose();
      object.material.dispose();
    });
  }

  track(object: THREE.Object3D, life: number, tick: Live['tick'], delay = 0, dispose = () => release(object, true)) {
    if (object instanceof THREE.Group) object.renderOrder = this.root.renderOrder;
    if (delay) object.visible = false;
    this.root.add(object);
    this.live.push({ object, life, age: -delay, tick, dispose });
  }

  clear() { this.tick(Infinity); }

  /** Effects may start new ones while ticking, so this builds the next list as it goes. */
  tick(dt: number) {
    const current = this.live;
    this.live = [];
    for (const l of current) {
      if (l.age < 0 && l.age + dt >= 0) l.object.visible = true;
      l.age += dt;
      if (l.age < 0) { this.live.push(l); continue; }
      if (l.age < l.life) { this.live.push(l); l.tick(l.age / l.life, l.age); continue; }
      l.object.removeFromParent();
      l.dispose();
    }
  }

  private glowMaterial(color: string, opacity = 1) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    m.forceSinglePass = true;
    return m;
  }

  sparks(at: THREE.Vector3, color: string, count = 22, speed = 4, size = 0.32, life = 0.7, gravity = 6) {
    if (this.reduced()) return;
    const pos = new Float32Array(count * 3), v: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) { at.toArray(pos, i * 3); v.push(new THREE.Vector3(this.rng.next() - 0.5, this.rng.next() * 0.9, this.rng.next() - 0.5).normalize().multiplyScalar(speed * (0.4 + this.rng.next() * 0.8))); }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const material = new THREE.PointsMaterial({ color, size: size * 22, map: softDot(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: false });
    const points = new THREE.Points(geometry, material); points.frustumCulled = false;
    this.add(points, life, (k, age) => { for (let i = 0; i < count; i++) { pos[i * 3] = at.x + v[i]!.x * age; pos[i * 3 + 1] = Math.max(0.05, at.y + v[i]!.y * age - (gravity * age * age) / 2); pos[i * 3 + 2] = at.z + v[i]!.z * age; } geometry.attributes.position!.needsUpdate = true; material.opacity = 1 - k * k; });
  }

  flash(at: THREE.Vector3, color: string, size = 2, life = 0.35) {
    if (this.reduced()) return;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    s.position.copy(at);
    this.add(s, life, (k) => { s.scale.setScalar(size * (0.5 + k)); s.material.opacity = 1 - k; });
  }

  express(row: number, rows: number, width: number, life = 1.1) {
    const { train, tick } = nightExpress(width * UNIT, rows * UNIT, this.reduced());
    train.position.z = (row + rows / 2) * UNIT;
    this.add(train, life, tick);
  }

  ring(at: THREE.Vector3, color: string, radius: number, life = 0.7) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), this.glowMaterial(color)); m.rotation.x = -Math.PI / 2; m.position.copy(at).setY(0.08);
    this.add(m, life, (k) => { m.scale.setScalar(this.reduced() ? radius : Math.max(0.01, radius * (1 - (1 - k) ** 3))); (m.material as THREE.MeshBasicMaterial).opacity = 1 - k; });
  }

  private bolt(from: THREE.Vector3, to: THREE.Vector3, color: string, kind: Element | 'debris', spread = 0, life = 0.32) {
    const { group, tick } = missile(from, to, color, kind, spread, this.reduced());
    this.track(group, life * 1.5, tick);
  }

  lightning(points: THREE.Vector3[], color: string, life = 0.4) {
    const still = this.reduced();
    const mesh = discharge(points, color, this.rng, still);
    this.add(mesh, life, k => { mesh.material.opacity = (still ? 0.69 : 1) * (1 - THREE.MathUtils.smoothstep(k, 0.12, 1)); });
  }

  exchange(a: THREE.Vector3, b: THREE.Vector3) {
    const life = 0.56;
    for (const [at, side, color] of [[a, 1, '#66e4ff'], [b, -1, '#ffc459']] as const) {
      this.ring(at, color, 1.03, life);
      if (this.reduced()) continue;
      const { mesh, tick } = exchangeCoil(at, side, color);
      this.add(mesh, life, tick);
    }
    return life / 2;
  }

  private beam(from: THREE.Vector3, to: THREE.Vector3, color: string, healing = false) {
    if (from.distanceToSquared(to) < 0.01) return;
    const beam = ray(from, to, color, healing);
    this.add(beam, 0.55, k => { beam.material.opacity = (this.reduced() ? 0.65 : 1) * (1 - THREE.MathUtils.smoothstep(k, 0.23, 1)); });
  }

  gather(follow: (out: THREE.Vector3) => THREE.Vector3, color: string, life: number) {
    const { sprite, tick } = spellFocus(follow, color, this.reduced());
    this.add(sprite, life, tick);
  }

  field(cells: Pt[], from: THREE.Vector3, color: string, kind: Element, delay = 0) {
    if (!cells.length) return;
    const { root, life, tick } = spellField(cells, from, color, kind, this.rng, this.reduced());
    this.track(root, life, tick, delay);
  }

  private sign(at: THREE.Vector3, kind: Sigil, delay = 0) {
    const { sprite, tick } = sigil(at, kind, this.reduced());
    this.add(sprite, 0.83, tick, delay);
  }

  rescueLight(from: THREE.Vector3, at: THREE.Vector3, self: boolean) {
    const color = '#ffbd41';
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: softDot(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    glow.name = 'rescue-light';
    glow.position.copy(from);
    glow.scale.setScalar(2.1);
    this.add(glow, 0.64, k => {
      glow.material.opacity = (this.reduced() ? 0.6 : 1) * (1 - THREE.MathUtils.smoothstep(k, 0.2, 1));
    });
    if (!self) this.beam(from, at, color, true);
    this.ring(at, color, 1.08);
  }

  heal(at: THREE.Vector3) {
    this.sign(at, 'sprig');
    this.sparks(at.clone().setY(0.4), '#a8f0b8', 20, 1.8, 0.3, 1, -2.5);
  }

  /** Plays a spell and returns the seconds until it lands. */
  spell(spell: Spell, from: THREE.Vector3, targets: THREE.Vector3[], cells: Pt[], point: THREE.Vector3 | undefined,
    cast?: { focus: (out: THREE.Vector3) => THREE.Vector3; gear?: THREE.Object3D }): number {
    const focus = cast?.focus(from.clone()) ?? from;
    const { color, shape } = spell.fx;
    const kind = spell.traits.includes('acid') ? 'acid' : spell.traits.includes('fire') ? 'fire'
      : spell.traits.includes('cold') ? 'frost' : spell.traits.includes('sonic') ? 'chime'
      : spell.beneficial || shape === 'bolt' ? 'light' : 'shadow';
    this.flash(focus, color, 1.6, 0.3);
    if (spell.id === 'light' && point) {
      const at = point.clone().setY(1.38);
      this.beam(focus, at, color);
      this.sparks(at, color, 10, 1.6, 0.25);
      return 0.18;
    }
    if (spell.id === 'fold-the-map' && point) {
      const still = this.reduced();
      for (const [at, arriving] of [[from, false], [point, true]] as const) {
        const map = foldMap(at, arriving, still, color);
        this.track(map.root, map.life, map.tick);
      }
      this.ring(from, color, 4, 0.75);
      return 0.57;
    }
    if (spell.id === 'promised-return' && targets[0]) {
      const t = targets[0], stamp = promisedReturn(t, this.reduced(), color);
      if (!from.equals(t)) this.beam(focus, t, color, true);
      this.track(stamp.root, stamp.life, stamp.tick);
      return 0.67;
    }
    if (spell.id === 'whistle-stop' && point && cells.length) {
      const wave = whistleStop(from, point, cells.map(p => cellCenter(p)), UNIT, this.reduced(), color);
      this.track(wave.root, wave.life, wave.tick);
      return 0.68;
    }
    if (spell.id === 'miss-a-beat') {
      for (const t of targets) {
        this.bolt(focus, t, color, 'chime', 0, 0.24);
        const dial = missedBeat(t, this.reduced(), color);
        this.track(dial.root, dial.life, dial.tick, this.reduced() ? 0 : 0.21);
      }
      return 0.68;
    }
    switch (shape) {
      case 'bolt': {
        const hit = 0.32;
        if (spell.id === 'hand-of-the-apprentice' && cast?.gear && targets[0] && !this.reduced()) {
          const { weapon, tick, restore } = returningWeapon(cast.gear, targets[0]);
          this.track(weapon, hit * 2, tick, 0, restore);
        } else {
          const payload = spell.id === 'telekinetic-projectile' && !this.reduced() ? 'debris' : kind;
          const groups: { at: THREE.Vector3; count: number }[] = [];
          for (const at of targets) {
            const group = groups.find(x => x.at.equals(at));
            if (group) group.count++;
            else groups.push({ at, count: 1 });
          }
          for (const { at, count } of groups) {
            const spacing = Math.min(0.82, 1.2 * UNIT / Math.max(1, count - 1));
            for (let i = 0; i < count; i++) this.bolt(focus, at, color, payload, (i - (count - 1) / 2) * spacing, hit);
          }
        }
        return hit;
      }
      case 'arc':
        if (targets.length) this.lightning([focus, ...targets], color);
        for (const t of targets) this.sparks(t, color);
        return 0.15;
      case 'beam':
        if (cells.length) this.field(cells, from, color, kind);
        else for (const t of targets) {
          if (!from.equals(t)) this.beam(focus, t, color, spell.traits.includes('healing'));
          this.sparks(t, color, 12, 2, 0.3, 0.8, -1);
        }
        return 0.25;
      case 'strike':
        for (const t of targets) {
          if (spell.traits.includes('mental')) this.sign(t, 'eye');
          else if (spell.id === 'thunderstrike') this.lightning([t.clone().setY(8), t], color);
          else this.beam(t.clone().setY(9), t.clone().setY(0), color);
          this.ring(t, color, 1.26);
          this.sparks(t, color, 14, 3);
        }
        return 0.2;
      case 'touch':
        for (const t of targets) {
          const armor = spell.id === 'shield' || spell.id === 'mystic-armor';
          this.sign(t, armor ? 'ward' : 'compass');
          this.ring(t, color, 1.24, 0.8);
          this.sparks(t.clone().setY(0.3), color, 18, 1.8, 0.3, 1, -2.5);
        }
        return 0.2;
      case 'aura':
      case 'cone':
      case 'burst': {
        // A cone's point only chooses the direction. Its wave starts at the caster.
        const center = shape === 'burst' && point ? point : from;
        const flight = 0.25;
        const delay = center !== from && !this.reduced() ? flight : 0;
        if (center !== from) this.bolt(focus, center, color, kind, 0, flight);
        if (cells.length) this.field(cells, center, color, kind, delay);
        else for (const t of targets) this.ring(t, color, 1.35);
        if (spell.id === 'dawn-bell' || spell.id === 'gravity-well') {
          const cue = (spell.id === 'dawn-bell' ? dawnBell : gravityWell)(center, this.reduced(), color);
          this.track(cue.root, cue.life, cue.tick, delay);
          return 0.57 + delay;
        }
        if (spell.id === 'sleep') this.sign(center, 'moon', delay);
        if (kind === 'chime') this.sign(cells.length ? center : targets[0] ?? center, 'resonance', delay);
        return shape === 'aura' ? 0.25 : shape === 'cone' ? 0.3 : 0.35;
      }
    }
  }
}
