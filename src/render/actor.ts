import * as THREE from 'three';
import type { Attack, Creature } from '../rules/creature';
import type { Look } from '../rules/look';
import { loadBody, loadClips } from './assets';
import { type Beast, type Mood, buildBeast } from './beasts';
import { buildGear } from './gear';

export interface Wardrobe { main?: string; off?: string; shield?: string }
export const wardrobeOf = (c: Pick<Creature, 'attacks' | 'shield'>): Wardrobe => {
  const main = c.attacks.find((a) => a.hand === 'main' && a.model)?.model, off = c.attacks.find((a) => a.hand === 'off' && a.model)?.model;
  return { ...(main ? { main } : {}), ...(off ? { off } : {}), ...(c.shield ? { shield: c.shield.id } : {}) };
};

const TWO_HANDED = ['greatsword', 'greataxe', 'maul', 'glaive', 'staff'];
const STABBERS = ['dagger', 'shortsword', 'rapier', 'spear'];
const isBeast = (l: Look) => ['wolf', 'rat', 'ooze', 'imp'].includes(l.body);

function feature(kind: Look['features'][number], look: Look): THREE.Object3D {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.8 }), hair = new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.95 }), ivory = new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: 0.6 });
  const put = (geometry: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) => { const mesh = new THREE.Mesh(geometry, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.scale.set(...s); mesh.castShadow = true; g.add(mesh); };
  for (const s of [-1, 1]) {
    if (kind === 'ears') put(new THREE.ConeGeometry(0.1, 0.42, 5), skin, s * 0.53, 0.42, -0.02, -0.35, 0, -s * 1.15, [1, 1, 0.5]);
    if (kind === 'goblin-ears') put(new THREE.ConeGeometry(0.17, 0.85, 5), skin, s * 0.75, 0.45, 0, -0.15, 0, -s * 1.4, [1, 1, 0.4]);
    if (kind === 'tusks') put(new THREE.ConeGeometry(0.055, 0.24, 5), ivory, s * 0.17, 0.2, 0.47, 0.15, 0, -s * 0.12);
    if (kind === 'horns') put(new THREE.ConeGeometry(0.09, 0.5, 6), ivory, s * 0.32, 0.95, 0.05, 0, 0, -s * 0.5);
  }
  if (kind === 'beard') { put(new THREE.SphereGeometry(0.34, 10, 8), hair, 0, 0.1, 0.33, 0, 0, 0, [1, 1, 0.55]); put(new THREE.ConeGeometry(0.27, 0.62, 8), hair, 0, -0.24, 0.36, Math.PI - 0.12); }
  if (kind === 'tie') { const silk = new THREE.MeshStandardMaterial({ color: look.accent }); put(new THREE.BoxGeometry(0.13, 0.5, 0.04), silk, 0, 0.1, 0.36); put(new THREE.BoxGeometry(0.16, 0.12, 0.06), silk, 0, 0.36, 0.33); }
  if (kind === 'satchel') put(new THREE.BoxGeometry(0.2, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#4a2c1a' }), -0.48, -0.25, 0);
  if (kind === 'cap') { const felt = new THREE.MeshStandardMaterial({ color: look.cloth, roughness: 0.7 }), brass = new THREE.MeshStandardMaterial({ color: look.accent, metalness: 0.6, roughness: 0.35 }); put(new THREE.CylinderGeometry(0.66, 0.56, 0.26, 16), felt, 0, 0.98, 0); put(new THREE.CylinderGeometry(0.575, 0.575, 0.1, 16), brass, 0, 0.83, 0); put(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 16), felt, 0, 0.8, 0.42, 0.2); }
  if (kind === 'glow') put(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: look.accent, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.4, 0, 0, 0, 0, [1.4, 1.4, 1.4]);
  return g;
}

/** Anyone standing on the stage. Rigged people use shared clips, beasts animate themselves. */
export class Actor {
  readonly root = new THREE.Group();
  readonly height: number;
  private readonly spin = new THREE.Group();
  private mixer?: THREE.AnimationMixer;
  private low = false;
  private clips?: Map<string, THREE.AnimationClip>;
  private current?: THREE.AnimationAction;
  private beast?: Beast;
  private mood: Mood = 'idle';
  private moodAt = 0;
  private time: number;
  private hands: { r?: THREE.Object3D; l?: THREE.Object3D } = {};
  private held: Wardrobe = {};
  private heading = 0;
  private fallen = false;
  private restAt = Infinity;

  private constructor(readonly look: Look, readonly large: boolean) {
    // Stable idle phase for this appearance, independent of loading order.
    this.time = [...JSON.stringify(look)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 1000, 0) / 100;
    this.root.add(this.spin);
    this.spin.scale.setScalar(look.scale);
    this.height = (look.body === 'rat' ? 0.9 : look.body === 'wolf' || look.body === 'ooze' ? 1.5 : 2.25) * look.scale;
  }

  static async create(look: Look, gear: Wardrobe = {}, large = false): Promise<Actor> {
    const a = new Actor(look, large);
    if (isBeast(look)) { a.beast = buildBeast(look); a.spin.add(a.beast.root); return a; }
    const [body, clips] = await Promise.all([loadBody(look), loadClips()]);
    a.clips = clips;
    a.mixer = new THREE.AnimationMixer(body);
    a.spin.add(body);
    const bones = new Map<string, THREE.Object3D>();
    body.traverse((o) => bones.set(o.name.replace(/[[\].:/]/g, ''), o));
    body.traverse((o) => {
      const inHand = o.parent && /^handslot/.test(o.parent.name);
      if (inHand) o.visible = false;
      if (/_(Helmet|Hat)$/.test(o.name)) o.visible = look.headgear;
      if (/_(Cape|Cloak)$/.test(o.name)) o.visible = look.cape;
    });
    a.hands = { ...(bones.get('handslotr') ? { r: bones.get('handslotr')! } : {}), ...(bones.get('handslotl') ? { l: bones.get('handslotl')! } : {}) };
    const head = bones.get('head'), chest = bones.get('chest');
    for (const f of look.features) (f === 'tie' || f === 'satchel' ? chest : head)?.add(feature(f, look));
    await a.equip(gear);
    a.rest();
    return a;
  }

  async equip(gear: Wardrobe) {
    if (!this.mixer) return;
    const same = (['main', 'off', 'shield'] as const).every((k) => gear[k] === this.held[k]);
    if (same && Object.keys(this.held).length) return;
    this.held = gear;
    const bow = gear.main === 'bow';
    const [r, l] = await Promise.all([gear.main && !bow ? buildGear(gear.main) : null, bow ? buildGear('bow') : gear.off ? buildGear(gear.off) : gear.shield ? buildGear(gear.shield) : null]);
    for (const [hand, thing] of [[this.hands.r, r], [this.hands.l, l]] as const) {
      hand?.children.filter((c) => c.userData.gear).forEach((c) => hand.remove(c));
      if (thing && hand) { thing.userData.gear = true; hand.add(thing); }
    }
    if (!this.fallen) this.rest();
  }

  tick(dt: number) {
    this.time += dt;
    if (this.time > this.restAt && !this.fallen) this.rest();
    this.mixer?.update(dt);
    this.beast?.tick(this.time, this.mood, this.time - this.moodAt);
    let turn = this.heading - this.spin.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.spin.rotation.y += turn * Math.min(1, dt * 12);
  }

  face(x: number, z: number, now = false) {
    const dx = x - this.root.position.x, dz = z - this.root.position.z;
    if (Math.abs(dx) + Math.abs(dz) < 0.01) return;
    this.heading = Math.atan2(dx, dz);
    if (now) this.spin.rotation.y = this.heading;
  }

  private setMood(m: Mood) { this.mood = m; this.moodAt = this.time; }

  /** Starts a clip and returns its length in seconds. One-shot clips fall back to idle when they finish. */
  private start(name: string, once: boolean, fade = 0.15, speed = 1): number {
    const clip = this.clips?.get(name);
    this.restAt = once ? this.time + (clip ? clip.duration / speed : 0.45) : Infinity;
    if (!clip || !this.mixer) return 0.45;
    const action = this.mixer.clipAction(clip);
    action.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = once;
    action.timeScale = speed;
    if (this.current && this.current !== action) { action.crossFadeFrom(this.current, fade, false); }
    action.play();
    this.current = action;
    return clip.duration / speed;
  }

  rest() { this.fallen = false; this.setMood('idle'); this.start(this.low ? 'Lie_Idle' : TWO_HANDED.includes(this.held.main ?? '') ? '2H_Melee_Idle' : 'Idle', false, 0.2); }
  /** Knocked down but not out. They stay there between clips until they stand. */
  lie(low: boolean) { if (this.low === low || this.beast) return; this.low = low; if (this.restAt === Infinity && !this.fallen) this.rest(); }
  walk() { this.setMood('walk'); this.start('Running_A', false, 0.12, 1.15); }
  guard() { this.start('Blocking', false, 0.15); }

  /** Seconds until the blow lands, and until the clip ends. */
  swing(a: Attack): { hit: number; end: number } {
    this.setMood('attack');
    if (this.beast) return { hit: 0.2, end: 0.45 };
    const model = a.model ?? '';
    const clip = a.traits.includes('bomb') || (a.range && a.melee === false && a.traits.some((t) => t.startsWith('thrown'))) ? 'Throw' : a.range ? '2H_Ranged_Shoot' : a.hand === 'body' || !this.held.main ? 'Unarmed_Melee_Attack_Punch_A'
      : TWO_HANDED.includes(model) ? '2H_Melee_Attack_Chop' : a.hand === 'off' ? 'Dualwield_Melee_Attack_Slice' : STABBERS.includes(model) ? '1H_Melee_Attack_Stab' : '1H_Melee_Attack_Slice_Diagonal';
    const end = this.start(clip, true, 0.1, 1.35);
    return { hit: end * 0.45, end };
  }
  cast(big: boolean): { hit: number; end: number } { this.setMood('attack'); const end = this.start(big ? 'Spellcast_Raise' : 'Spellcast_Shoot', true, 0.15, 1.3); return { hit: end * 0.5, end }; }
  once(clip: 'Hit_A' | 'Dodge_Backward' | 'Block_Hit' | 'Interact' | 'Use_Item' | 'Cheer' | 'Throw'): number { if (this.fallen) return 0; this.setMood(clip === 'Hit_A' ? 'hurt' : 'idle'); return this.start(clip, true, 0.08, clip === 'Cheer' ? 1 : 1.4); }
  fall() { if (this.fallen) return; this.fallen = true; this.setMood('dead'); this.start('Death_A', true, 0.1, 1.3); }
  getUp(): number { this.fallen = false; this.low = false; this.setMood('idle'); return this.start('Lie_StandUp', true, 0.15, 1.5); }

  dispose() { this.mixer?.stopAllAction(); this.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.skeleton.dispose(); }); this.root.removeFromParent(); }
}
