import * as THREE from 'three';
import type { Maneuver } from '../rules/encounter';
import { Lasso } from './lasso';
import { discharge, loadBolt, loose, RELEASE_AT } from './archery';
import { brace, crawl, duck, hurdle, leftThrow, maneuvers, retch, shieldDrive, toast } from './footwork';
import type { Degree } from '../rules/core';
import { type Lunge, driveInto, stepInto, weaponStroke } from './melee';
import { shackles, warCrown } from './giants';
import { burialCloth, lurk, stalker } from './undead';
import { naturalStrike } from './unarmed';
import type { Stamps } from '../rules/stamps';
import { lastingMoves, type LastingMove, pin } from './signatures';
import { type Attack, type Creature, type Effect, shieldBroken } from '../rules/creature';
import { usesRig, type Look } from '../rules/look';
import type { Bystander } from '../story/director';
import { sneaker } from './last-car';
import { loadBody, loadClips, release } from './assets';
import { type Beast, type DogCue, type Mood, POUNCE, buildBeast } from './beasts';
import { captainsHarness, pipPockets, scholarsHat, sidePlaits, smithsBeard, trackersMantle, travellingLute } from './companions';
import { redScarf } from './bridge';
import { borrowedCoat, heraldTrumpet } from './coronation';
import { winterWraps } from './creek';
import { academicStole, apron, boxingBand, commuterKit, cookHat, lockCrown, driverJacket, hardHat, instantCamera, mailCap, oilskin, postCoat, radioVest, rainHat, spareCoat, yellowMitten } from './wardrobe';
import { operatorCap, pinRelief, pocketWatch, serviceBadge, stationCoat } from './uniform';
import { sixpence } from './sixpence';
import { fitFinds } from './worn';
import { buildGear } from './gear';
import { glassWard, guardLink, scar, type Wear } from './shields';

const DODGE_LEAD = 0.134;

export interface Wardrobe { main?: string; off?: string; shield?: string; wear?: Wear; unloaded?: true }
export const wardrobeOf = (c: Pick<Creature, 'attacks' | 'shield'> & Partial<Pick<Creature, 'loaded'>>): Wardrobe => {
  const weapon = c.attacks.find(a => a.hand === 'main' && a.model), main = weapon?.model;
  const off = c.attacks.find(a => a.hand === 'off' && a.model)?.model;
  const unloaded = weapon?.model === 'crossbow' && c.loaded?.[weapon.id] === false;
  const s = c.shield;
  const wear: Wear | undefined = !s || s.hp === s.maxHp ? undefined : s.hp === 0 ? 'shattered' : shieldBroken(s) ? 'broken' : 'dented';
  return { ...(unloaded && { unloaded: true }), ...(wear && { wear }), ...(main ? { main } : {}), ...(off ? { off } : {}), ...(c.shield ? { shield: c.shield.id } : {}) };
};

const TWO_HANDED = ['greatsword', 'greataxe', 'maul', 'glaive', 'staff'];
const STABBERS = ['dagger', 'shortsword', 'rapier', 'spear'];
const isBeast = (l: Look) => !usesRig(l.body);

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
  if (kind === 'glasses') {
    g.name = 'spectacles';
    const frame = new THREE.MeshStandardMaterial({ color: '#603836', roughness: 0.38 });
    for (const side of [-1, 1]) {
      put(new THREE.TorusGeometry(0.134, 0.021, 5, 14), frame, side * 0.207, 0.398, 0.502, 0, side * 0.22);
      put(new THREE.BoxGeometry(0.031, 0.038, 0.42), frame, side * 0.425, 0.42, 0.28, 0, -side * 0.46);
    }
    put(new THREE.BoxGeometry(0.15, 0.034, 0.04), frame, 0, 0.43, 0.536);
  }
  if (kind === 'beard') { put(new THREE.SphereGeometry(0.34, 10, 8), hair, 0, 0.1, 0.33, 0, 0, 0, [1, 1, 0.55]); put(new THREE.ConeGeometry(0.27, 0.62, 8), hair, 0, -0.24, 0.36, Math.PI - 0.12); }
  if (kind === 'tie') { const silk = new THREE.MeshStandardMaterial({ color: look.accent }); put(new THREE.BoxGeometry(0.13, 0.5, 0.04), silk, 0, 0.1, 0.36); put(new THREE.BoxGeometry(0.16, 0.12, 0.06), silk, 0, 0.36, 0.33); }
  if (kind === 'satchel') put(new THREE.BoxGeometry(0.2, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#4a2c1a' }), -0.48, -0.25, 0);
  if (kind === 'glow') put(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshBasicMaterial({ color: look.accent, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.4, 0, 0, 0, 0, [1.4, 1.4, 1.4]);
  return g;
}

/** In this rig the two eyes share the third swatch in the first row of
 * the face atlas. Fold their vertices down to the lid line on a private
 * copy, so the other people in the same scene keep their eyes open. */
export function shutEyes(actor: Actor) {
  const head = actor.root.getObjectByName(actor.look.body + '_Head');
  if (!(head instanceof THREE.SkinnedMesh)) return;
  const original = head.geometry, copy = original.clone();
  const uv = copy.getAttribute('uv'), p = copy.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    if (uv.getY(i) > 0.25 || Math.floor(uv.getX(i) * 8) !== 2) continue;
    const edge = (Math.abs(p.getX(i)) - 0.205) / 0.062;
    p.setY(i, 1.596 + (p.getY(i) - 1.606) * 0.14 + 0.017 * edge * edge);
  }
  copy.computeVertexNormals();
  head.geometry = copy;
  return () => { head.geometry = original; copy.dispose(); };
}

/** Anyone standing on the stage. Rigged people use shared clips, beasts animate themselves. */
export class Actor {
  readonly root = new THREE.Group();
  readonly height: number;
  readonly labelHeight: number;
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
  private worn = '';
  private finds?: ReturnType<typeof fitFinds>;
  private heading = 0;
  private fallen = false;
  private guarding = false;
  private sheltered = false;
  private link?: THREE.Group;
  private ward?: THREE.Group;
  private seated?: THREE.Group;
  private watch?: THREE.Group;
  private pail?: THREE.Object3D;
  private strumming?: THREE.Object3D;
  private strumTime = 0;
  private trick?: DogCue;
  private lunge?: Lunge;
  private aiming?: { draw?: (t: number) => void };
  private dodgeAt = Infinity;
  private restAt = Infinity;

  private constructor(readonly look: Look, readonly large: boolean) {
    // Stable idle phase for this appearance, independent of loading order.
    this.time = [...JSON.stringify(look)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 1000, 0) / 100;
    this.spin.name = 'actor-body';
    this.root.add(this.spin);
    this.spin.scale.setScalar(look.scale);
    this.height = (look.body === 'receiver' ? 2.99 : look.body === 'rat' ? 0.9 : look.body === 'wolf' || look.body === 'ooze' ? 1.5 : 2.25) * look.scale;
    const tall = look.features.includes('war-crown') || (look.headgear && look.features.includes('scholar-hat'));
    this.labelHeight = this.height + (tall ? 1.39 : 0.5);
  }

  get standing() { return !this.fallen && !this.low; }

  wind(active: boolean, wide = false) { this.beast?.wind?.(active, wide); }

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
      if (/_(Helmet|Hat)$/.test(o.name)) o.visible = look.headgear && !look.features.includes('scholar-hat');
      if (/_(Cape|Cloak)$/.test(o.name)) o.visible = look.cape;
    });
    a.hands = { ...(bones.get('handslotr') ? { r: bones.get('handslotr')! } : {}), ...(bones.get('handslotl') ? { l: bones.get('handslotl')! } : {}) };
    const head = bones.get('head'), chest = bones.get('chest');
    for (const f of look.features) {
      if (f === 'harness') chest?.add(captainsHarness());
      else if (f === 'war-crown') head?.add(warCrown());
      else if (f === 'shackles') shackles(bones);
      else if (f === 'pockets') chest?.add(pipPockets());
      else if (f === 'braids') head?.add(look.features.includes('beard') ? smithsBeard() : sidePlaits(look));
      else if (f === 'scholar-hat') { if (look.headgear) head?.add(scholarsHat(look)); }
      else if (f === 'mantle') chest?.add(trackersMantle());
      else if (f === 'lute') chest?.add(travellingLute());
      else if (f === 'winter-wraps') winterWraps(bones);
      else if (f === 'red-scarf') chest?.add(redScarf());
      else if (f === 'tin-relief') { if (chest) pinRelief(chest); }
      else if (f === 'station-coat') stationCoat(bones, look);
      else if (f === 'shroud') burialCloth(bones);
      else if (f === 'stalker') stalker(bones);
      else if (f === 'rush-hour') {
        const { headphones, bag } = commuterKit(look.accent);
        head?.add(headphones);
        chest?.add(bag);
      }
      else if (f === 'mittens') {
        for (const hand of Object.values(a.hands)) hand.add(yellowMitten());
      }
      else if (f === 'red-sneakers' || f === 'green-boots') {
        for (const foot of ['footr', 'footl']) {
          const shoe = sneaker(f === 'green-boots' ? 'green-boot' : 'red-sneaker');
          shoe.rotation.x = -2.374;
          bones.get(foot)?.add(shoe);
        }
      }
      else if (f === 'instant-camera') chest?.add(instantCamera());
      else if (f === 'radio-vest') chest?.add(radioVest());
      else if (f === 'spare-coat') {
        const coat = spareCoat();
        coat.scale.setScalar(Math.min(1.09, 1 / look.scale));
        chest?.add(coat);
      }
      else if (f === 'post-coat') chest?.add(postCoat());
      else if (f === 'cap') {
        head?.add(operatorCap(look));
        if (look.features.includes('tie')) chest?.add(serviceBadge());
      }
      else if (f === 'hard-hat') head?.add(hardHat());
      else if (f === 'lock-crown') head?.add(lockCrown());
      else if (f === 'cook-hat') head?.add(cookHat());
      else if (f === 'mail-cap') head?.add(mailCap(look.cloth));
      else if (f === 'driver-jacket') {
        chest?.add(driverJacket());
        // The pupils wear the full uniform, right down to the navy shoes.
        if (look.features.includes('cap')) for (const foot of ['footr', 'footl']) {
          const shoe = sneaker('school-shoe', '#263951');
          shoe.rotation.x = -2.374;
          bones.get(foot)?.add(shoe);
        }
      }
      else if (f === 'racing-pigeon') chest?.add(sixpence());
      else if (f === 'boxing-band') head?.add(boxingBand(look.hair, look.cloth));
      else if (f === 'kettle-apron' || f === 'market-apron') chest?.add(apron(f));
      else if (f === 'academy-stole') chest?.add(academicStole());
      else if (f === 'wet-hat') head?.add(rainHat());
      else if (f === 'oilskin' || f === 'inked-oilskin') chest?.add(oilskin(f === 'inked-oilskin'));
      else (f === 'tie' || f === 'satchel' ? chest : head)?.add(feature(f, look));
    }
    await a.equip(gear);
    a.rest();
    return a;
  }

  dress(ids: readonly string[], stamps?: Stamps) {
    const key = ids.map(id => stamps?.[id] ? id + ':' + stamps[id] : id).join(',');
    if (!this.mixer || key === this.worn) return;
    this.finds?.dispose();
    this.worn = key;
    this.finds = key ? fitFinds(this.root, ids, this.look.cloth, stamps) : undefined;
  }

  async equip(gear: Wardrobe) {
    if (!this.mixer) return;
    const same = (['main', 'off', 'shield', 'wear'] as const).every((k) => gear[k] === this.held[k]);
    if (same && Object.keys(this.held).length) {
      if (gear.main === 'crossbow') {
        const crossbow = this.hands.r?.children.find(c => c.userData.gear);
        const bolt = crossbow?.getObjectByName('quarrel');
        if (crossbow && !gear.unloaded) loadBolt(crossbow);
        else if (bolt) { bolt.removeFromParent(); release(bolt); }
      }
      return;
    }
    this.held = gear;
    const bow = gear.main === 'bow';
    const [r, l] = await Promise.all([gear.main && !bow ? buildGear(gear.main) : null, bow ? buildGear('bow') : gear.off ? buildGear(gear.off) : gear.shield ? buildGear(gear.shield) : null]);
    this.pail = l?.name === 'paste-pail' ? l : undefined;
    if (r && gear.main === 'crossbow' && !gear.unloaded) loadBolt(r);
    if (l && gear.shield && !gear.off && !bow) {
      if (gear.wear) scar(l, gear.wear, gear.shield === 'steel-shield');
      // Seat the strap in the fist, with the boss clear of the forearm.
      l.position.z = gear.wear === 'shattered' ? 0.09 : 0.196;
    }
    for (const [hand, thing] of [[this.hands.r, r], [this.hands.l, l]] as const) {
      hand?.children.filter((c) => c.userData.gear).forEach((c) => { release(c, true); hand.remove(c); });
      if (thing && hand) { thing.userData.gear = true; hand.add(thing); }
    }
    if (!this.fallen) this.rest();
  }

  dogCue(kind: DogCue['kind'], active: boolean, animate: boolean) {
    this.trick = active ? { kind, elapsed: animate ? 0 : 1 } : undefined;
  }

  private lasso?: Lasso;
  ropedBy(hunter?: Actor, flight = 1) {
    if (this.lasso && this.lasso.hunter !== hunter) {
      this.lasso.removeFromParent();
      release(this.lasso);
      this.lasso = undefined;
    }
    if (!hunter) return;
    if (!this.lasso) this.root.add(this.lasso = new Lasso(hunter));
    this.lasso.flight = flight;
    this.lasso.follow(this);
  }

  tick(dt: number, reduced = false, realSeconds = dt) {
    this.lasso?.follow(this);
    if (this.time + dt >= this.dodgeAt) {
      if (!reduced) this.dodge(this.dodgeAt);
      this.dodgeAt = Infinity;
    }
    // Always draw the actual contact pose once. A sword can cross the
    // entire target between two frames, particularly at double speed.
    const contact = this.aiming ? RELEASE_AT : !reduced && this.lunge?.hit;
    if (contact) {
      const left = contact - (this.time - this.moodAt);
      if (left > 0.00001 && left <= dt) {
        dt = left;
        this.spin.rotation.y = this.heading;
      }
    }
    this.time += dt;
    if (this.time > this.restAt && !this.fallen) this.rest();
    this.mixer?.update(dt);
    this.aiming?.draw?.(this.time - this.moodAt);
    this.finds?.flutter?.(realSeconds, this.mood === 'walk', reduced);
    if (this.lunge) {
      const { end } = this.lunge;
      const age = this.time - this.moodAt;
      if (reduced || age >= end) {
        this.spin.position.setScalar(0);
        this.lunge = undefined;
      } else stepInto(this.spin.position, this.lunge, age);
    }
    if (this.strumming) {
      this.strumTime += realSeconds;
      this.strumming.rotation.x = 0.79 + (reduced ? 0 : 0.259 * Math.sin(7 * this.strumTime));
    }
    if (this.watch?.visible && this.hands.r) {
      this.hands.r.getWorldPosition(this.watch.position);
      this.spin.worldToLocal(this.watch.position);
      this.watch.position.y += 0.105;
    }
    if (this.trick) this.trick.elapsed = reduced ? 1 : Math.min(1, this.trick.elapsed + realSeconds);
    if (this.beast) {
      const pose = this.low && this.mood === 'idle' ? 'prone' : this.mood;
      const still = reduced && pose !== 'walk';
      this.beast.tick(still ? 0.69 : this.time, pose, still ? 1 : this.time - this.moodAt, this.trick);
    }
    let turn = this.heading - this.spin.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.spin.rotation.y += turn * Math.min(1, dt * 12);
    // The bail pivots in the fist. Keep the paste level as the wrist turns.
    if (this.pail && this.hands.l) this.hands.l.getWorldQuaternion(this.pail.quaternion).invert().multiply(this.spin.quaternion);
  }

  face(x: number, z: number, now = false) {
    if (this.seated) return;
    const dx = x - this.root.position.x, dz = z - this.root.position.z;
    if (Math.abs(dx) + Math.abs(dz) < 0.01) return;
    this.heading = Math.atan2(dx, dz);
    if (now) this.spin.rotation.y = this.heading;
  }

  private setMood(m: Mood) {
    this.aiming = undefined;
    this.dodgeAt = Infinity;
    this.mood = m;
    this.moodAt = this.time;
    if (this.lunge) { this.lunge = undefined; this.spin.position.setScalar(0); }
  }

  /** Starts a clip and returns its length in seconds. One-shot clips fall back to idle when they finish. */
  private start(name: string | THREE.AnimationClip, once: boolean, fade = 0.15, speed = 1): number {
    let clip = typeof name === 'string' ? this.clips?.get(name) : name;
    if (clip && (name === 'Idle' || name === 'Running_A' || name === 'Walking_A')) {
      const gait = this.look.features.find(f => f === 'shroud' || f === 'stalker' || f === 'rush-hour');
      if (gait) clip = lurk(clip, gait);
    }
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

  rest() {
    this.fallen = false;
    this.setMood('idle');
    const name = this.low ? 'Lie_Idle' : this.guarding ? 'Blocking' : TWO_HANDED.includes(this.held.main ?? '') ? '2H_Melee_Idle' : 'Idle';
    const idle = this.sheltered && !this.low && this.clips?.get(name);
    this.start(idle ? duck(idle) : name, false, 0.2);
  }
  /** Knocked down but not out. They stay there between clips until they stand. */
  lie(low: boolean) { if (this.low === low) return; this.low = low; if (this.restAt === Infinity && !this.fallen) this.rest(); }
  /** Keep the breathing and weight shifts of a shared animation. Only
   * override the joints involved in this actor's gesture on a private clip. */
  private pose(base: string, joints: Record<string, THREE.Euler>) {
    const clip = this.clips?.get(base)?.clone();
    if (!clip || !this.mixer) return;
    for (const track of clip.tracks) {
      const rotation = joints[track.name];
      if (!rotation) continue;
      const q = new THREE.Quaternion().setFromEuler(rotation);
      for (let i = 0; i < track.values.length; i += 4) q.toArray(track.values, i);
    }
    this.current?.stop();
    this.current = this.mixer.clipAction(clip).play();
  }
  /** The wide mage brim normally hides the eyes when the camera looks down. */
  private tipBrim() {
    const hat = this.spin.getObjectByName('Mage_Hat');
    if (!hat?.visible) return;
    const position = hat.position.clone(), pitch = hat.rotation.x;
    hat.position.set(0, 0.68, -0.14);
    hat.rotation.x = -0.86;
    return () => { hat.position.copy(position); hat.rotation.x = pitch; };
  }

  /** A cutaway can borrow an idle actor without moving their game piece. */
  takeMark(x: number, z: number, angle: number, joints: Record<string, THREE.Euler>, base: 'Idle' | 'Sit_Chair_Idle' | 'Running_A' = 'Idle') {
    const origin = this.root.position.clone(), heading = this.heading, brim = this.tipBrim();
    this.root.position.set(x, 0, z);
    this.heading = this.spin.rotation.y = angle;
    this.pose(base, joints);
    const mark = this.current;
    this.mixer?.update(0);
    return () => {
      if (mark) {
        this.mixer?.uncacheAction(mark.getClip());
        if (mark === this.current) this.current = undefined;
      }
      brim?.();
      this.root.position.copy(origin);
      this.heading = this.spin.rotation.y = heading;
      if (this.seated) this.start('Sit_Chair_Idle', false, 0);
      else this.rest();
    };
  }

  feelRain(tilt = 0) {
    this.pose('Idle', {
      'head.quaternion': new THREE.Euler(-0.59 + tilt * 0.28, 0.08, -tilt * 0.3),
      'upperarmr.quaternion': new THREE.Euler(1.18 + tilt, 0.14, 0.78),
      'upperarml.quaternion': new THREE.Euler(1.35 - tilt * 0.72, -0.16, -0.96),
      'lowerarmr.quaternion': new THREE.Euler(-0.19, -0.51, -0.25),
      'lowerarml.quaternion': new THREE.Euler(-0.28, 0.61, 0.31),
    });
  }

  gesture(action: NonNullable<Bystander['gesture']> | 'bow' | 'reach' | 'surrender' | 'write' | 'pulse' | 'pockets') {
    if (action === 'fallen') return this.fall(true);
    if (action === 'buckle' || action === 'pocket') this.tipBrim();
    if (action === 'cap-off' || action === 'salute') {
      const doff = action === 'cap-off';
      const cap = this.spin.getObjectByName('mail-cap');
      const palm = this.spin.getObjectByName('handr');
      if (doff && cap && palm) {
        palm.add(cap);
        cap.rotation.x = -Math.PI / 2;
        cap.position.set(0, 0, 0.88);
      }
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(doff ? 0.22 : -0.1, -0.12, 0),
        'upperarmr.quaternion': doff ? new THREE.Euler(2.35, 0, 0.51) : new THREE.Euler(0.86, 0, 0.84),
        'lowerarmr.quaternion': doff ? new THREE.Euler(0.25, 0, -0.23) : new THREE.Euler(-0.7, 0, -0.74),
      });
      return;
    }
    if (action === 'write') {
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(0.06, 0.16, 0),
        'upperarmr.quaternion': new THREE.Euler(1.88, 0, 0.45),
        'lowerarmr.quaternion': new THREE.Euler(-0.08, 0, -0.12),
      });
      return;
    }
    if (action === 'inhale' || action === 'track' || action === 'wait') {
      const tilt = action === 'inhale' ? -0.38 : action === 'track' ? 0.61 : -0.08;
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(tilt, action === 'track' ? 0.13 : -0.25, action === 'wait' ? 0.35 : 0),
        'spine.quaternion': new THREE.Euler(tilt * 0.33, 0, 0),
      });
      return;
    }
    if (action === 'pulse' || action === 'buckle') {
      const angle = action === 'pulse' ? 1.68 : 1.97;
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(action === 'pulse' ? 0.46 : 0.36, -0.15, 0),
        'upperarmr.quaternion': new THREE.Euler(angle, -0.09, 0.25),
        'upperarml.quaternion': new THREE.Euler(angle - 0.05, 0.22, 0.21),
        'lowerarmr.quaternion': new THREE.Euler(0.43, 0, -1.19),
        'lowerarml.quaternion': new THREE.Euler(0.36, 0, 0.71),
      });
      return;
    }
    if (action === 'pockets' || action === 'pocket') {
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(action === 'pockets' ? 0.52 : 0.33, -0.16, 0.11),
        'spine.quaternion': new THREE.Euler(0.12, 0, 0),
        'upperarmr.quaternion': new THREE.Euler(2.89, 0.19, 0.70),
        'lowerarmr.quaternion': new THREE.Euler(-0.56, 0, -0.80),
        ...(action === 'pockets' && {
          'upperarml.quaternion': new THREE.Euler(2.94, 0, -0.53),
          'lowerarml.quaternion': new THREE.Euler(-0.67, 0, 0.63),
        }),
      });
      return;
    }
    if (action === 'surrender') {
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(0.26, 0, 0),
        'upperarmr.quaternion': new THREE.Euler(0.49, 0, 1.32),
        'upperarml.quaternion': new THREE.Euler(0.49, 0, -1.32),
        'lowerarmr.quaternion': new THREE.Euler(0.12, 0, -0.58),
        'lowerarml.quaternion': new THREE.Euler(0.12, 0, 0.58),
      });
      return;
    }
    if (action === 'vote') {
      this.pose('Idle', {
        'upperarmr.quaternion': new THREE.Euler(0.16, 0.1, 0.69),
        'lowerarmr.quaternion': new THREE.Euler(-0.07, 0, -0.38),
      });
      return;
    }
    if (action === 'halt') {
      this.pose('Idle', {
        'upperarmr.quaternion': new THREE.Euler(0.12, 0, 1.34),
        'lowerarmr.quaternion': new THREE.Euler(0.08, 0, -0.85),
      });
      return;
    }
    if (action === 'bow') {
      this.pose('Idle', {
        'spine.quaternion': new THREE.Euler(0.55, 0, 0),
        'head.quaternion': new THREE.Euler(0.26, 0, 0),
      });
      return;
    }
    if (action === 'reach') {
      this.pose('Idle', {
        'upperarmr.quaternion': new THREE.Euler(0.84, 0, -0.25),
        'upperarml.quaternion': new THREE.Euler(0.84, 0, 0.25),
      });
      return;
    }
    if (action === 'sing') {
      borrowedCoat(this.spin);
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(-0.26, 0, 0),
        'upperarmr.quaternion': new THREE.Euler(0.37, 0, 1.37),
        'upperarml.quaternion': new THREE.Euler(0.53, 0, -1.09),
        'lowerarmr.quaternion': new THREE.Euler(0.24, 0, -0.49),
        'lowerarml.quaternion': new THREE.Euler(0.34, 0, 0.28),
      });
      return;
    }
    const playing = action === 'trumpet';
    if (playing) this.spin.getObjectByName('head')?.add(heraldTrumpet());
    this.pose('Idle', {
      'upperarmr.quaternion': new THREE.Euler(playing ? 1.28 : 1.77, 0, 0.23),
      'upperarml.quaternion': new THREE.Euler(playing ? 1.28 : 1.77, 0, -0.23),
      'lowerarmr.quaternion': new THREE.Euler(playing ? -0.57 : -1.31, 0, -0.97),
      'lowerarml.quaternion': new THREE.Euler(playing ? -0.57 : -1.31, 0, 0.97),
    });
  }
  playLute(playing: boolean) {
    const instrument = this.spin.getObjectByName('travelling-lute');
    if (!instrument) return;
    for (const hand of [this.hands.r, this.hands.l]) {
      for (const item of hand?.children ?? []) if (item.userData.gear) item.visible = !playing;
    }
    if (!playing) {
      this.strumming = undefined;
      instrument.position.set(-0.222, -0.281, -0.599);
      instrument.rotation.set(0, 0, -0.786);
      this.rest();
      return;
    }
    instrument.position.set(-0.26, -0.106, 0.549);
    instrument.rotation.set(0, Math.PI, 1.27);
    this.strumming = this.spin.getObjectByName('upperarmr');
    this.pose('Idle', {
      'head.quaternion': new THREE.Euler(0.18, 0.22, 0.073),
      'upperarmr.quaternion': new THREE.Euler(0.79, 0, 0.18),
      'lowerarmr.quaternion': new THREE.Euler(0.14, 0, -0.85),
      'upperarml.quaternion': new THREE.Euler(1.2, 0, -0.4),
      'lowerarml.quaternion': new THREE.Euler(-0.15, 0, 0.13),
    });
  }

  showWatch(visible: boolean) {
    if (visible && !this.watch) {
      this.watch = pocketWatch();
      this.spin.add(this.watch);
    }
    if (this.watch) this.watch.visible = visible;
    for (const prop of this.hands.r?.children ?? []) if (prop.userData.gear) prop.visible = !visible;
  }

  checkTime(checking: boolean) {
    this.showWatch(checking);
    if (checking) {
      this.pose('Idle', {
        'head.quaternion': new THREE.Euler(0.06, -0.15, 0),
        'upperarmr.quaternion': new THREE.Euler(1.68, 0, 0.56),
        'lowerarmr.quaternion': new THREE.Euler(0.18, 0, -0.24),
      });
    } else this.rest();
  }
  lowerTrumpet() {
    const horn = this.spin.getObjectByName('herald-trumpet');
    if (!horn) return;
    this.rest();
    this.hands.r?.add(horn);
    horn.position.set(0, -0.27, 0);
    horn.rotation.set(-Math.PI / 2, 0, 0);
    horn.name = 'lowered-trumpet';
  }
  sit(seat: THREE.Group, exhausted = false) {
    this.seated = seat;
    this.spin.add(seat);
    if (exhausted) {
      this.pose('Sit_Chair_Idle', {
        'head.quaternion': new THREE.Euler(0.43, 0, 0),
        'upperarmr.quaternion': new THREE.Euler(1.78, 0, 0.18),
        'upperarml.quaternion': new THREE.Euler(1.78, 0, -0.18),
        'lowerarmr.quaternion': new THREE.Euler(-1.5, 0, -0.29),
        'lowerarml.quaternion': new THREE.Euler(-1.5, 0, 0.29),
      });
    } else if (this.look.features.includes('winter-wraps')) {
      this.pose('Sit_Chair_Idle', { 'lowerlegl.quaternion': new THREE.Euler(0, 0, 0) });
      for (const hand of [this.hands.l, this.hands.r]) {
        const blade = hand?.children.find(c => c.userData.gear);
        if (blade) blade.rotation.z = hand === this.hands.l ? -0.92 : 0.92;
      }
    } else this.start('Sit_Chair_Idle', false, 0);
  }
  doze() {
    if (this.seated) this.pose('Sit_Chair_Idle', { 'head.quaternion': new THREE.Euler(0.98, 0, -0.16) });
  }
  rise() {
    if (!this.seated) return;
    this.seated.removeFromParent();
    release(this.seated);
    this.seated = undefined;
    this.rest();
  }
  walk() { this.setMood('walk'); this.start('Running_A', false, 0.12, 1.15); }
  stroll() { this.setMood('walk'); this.start('Walking_A', false, 0.1); }
  retch() { return this.standing && this.clips ? this.start(retch, true, 0.05) : 0; }
  crawl() {
    const rise = this.clips?.get('Lie_StandUp');
    if (!rise || !this.clips) return 0.28;
    if (!this.clips.has('Crawl')) this.clips.set('Crawl', crawl(rise));
    this.setMood('idle');
    return this.start('Crawl', true, 0.05);
  }
  vault() {
    this.setMood('walk');
    this.start(hurdle, true, 0.05, hurdle.duration / 0.56);
  }
  step() {
    this.setMood('walk');
    const duration = this.clips?.get('Walking_A')?.duration ?? 0.56;
    this.start('Walking_A', true, 0.055, duration / 0.28);
    this.restAt = this.time + 0.28;
  }
  private readonly pins = new Map<LastingMove, THREE.Group>();
  mark(effects: readonly Effect[]) {
    if (!this.pins.size && !effects.length) return;
    for (const move of lastingMoves) {
      const badge = this.pins.get(move);
      if (effects.some(e => e.id === move)) {
        if (badge) continue;
        const stamp = pin(move);
        this.pins.set(move, stamp);
        this.root.add(stamp);
      } else if (badge) {
        badge.removeFromParent();
        release(badge);
        this.pins.delete(move);
      }
    }
    const edge = this.large ? 1.22 : 0.64;
    let offset = -0.24 * (this.pins.size - 1);
    for (const stamp of this.pins.values()) {
      stamp.position.set(edge + offset, 0.14, edge - offset);
      offset += 0.48;
    }
  }
  /** The idle pose is derived from live defenses. Moving or striking may
   * interrupt it without spending a reaction or lowering a raised shield. */
  defend(raised: boolean, spell: boolean, ally?: Actor, sheltered = false) {
    const ready = raised || !!ally;
    if (this.guarding !== ready || this.sheltered !== sheltered) {
      this.sheltered = sheltered;
      this.guarding = ready;
      if (this.mood === 'idle' && !this.fallen && this.restAt === Infinity) this.rest();
    }
    if (ally) {
      if (!this.link) this.root.add(this.link = guardLink());
      const delta = this.link.position.subVectors(ally.root.position, this.root.position).multiplyScalar(0.5).setY(0.09);
      this.link.rotation.y = Math.atan2(delta.x, delta.z);
      this.link.scale.z = Math.hypot(delta.x, delta.z);
    } else if (this.link) {
      this.link.removeFromParent(); release(this.link); this.link = undefined;
    }
    if (spell && !this.ward) this.spin.add(this.ward = glassWard());
    if (!spell && this.ward) {
      this.ward.removeFromParent(); release(this.ward); this.ward = undefined;
    }
  }

  intercept(ally: Actor, attacker: THREE.Vector3 | undefined, still: boolean) {
    if (still || this.fallen || this.low) return 0;
    const hit = 0.16;
    this.setMood('idle');
    this.start(shieldDrive, true, 0.055, 0.26 / hit);
    const stride = ally.root.position.clone().sub(this.root.position);
    if (attacker && ally !== this) {
      // Meet the line of attack beside the ally, without stepping through them.
      const forward = attacker.clone().sub(ally.root.position).setY(0).normalize();
      const side = new THREE.Vector3(forward.z, 0, -forward.x);
      const crossing = side.dot(stride);
      if (crossing > 0 || (Math.abs(crossing) < 0.01 && side.x + side.z < 0)) side.negate();
      stride.addScaledVector(forward, -0.4).addScaledVector(side, 0.97).clampLength(0, 1.95);
      this.heading = Math.atan2(forward.x, forward.z);
    } else stride.multiplyScalar(0.56);
    this.lunge = { stride, hit, end: 0.38 };
    this.restAt = this.time + 0.38;
    return hit;
  }

  blockPoint(magic: boolean) {
    const face = magic ? this.ward : this.hands.l?.children.find(o => o.userData.gear);
    return face?.getWorldPosition(new THREE.Vector3()) ?? this.root.position.clone().setY(this.height / 2);
  }

  /** Take the blade out of the attacker's face before the blow. On a
   * miss, the defender is already clear when the weapon gets there. */
  brace(contact: number, miss: boolean) {
    if (this.low || this.fallen) return;
    if (!this.beast && this.mood !== 'attack' && this.held.main && this.current?.getClip().name !== 'Blocking') {
      this.start(brace, true, 0.09, 0.26 / contact);
      this.restAt = this.time + contact + 0.14;
    }
    this.dodgeAt = miss ? this.time + Math.max(0, contact - DODGE_LEAD) : Infinity;
  }

  dodge(start = this.time) {
    if (this.fallen || this.low || this.current?.getClip().name === 'Dodge_Backward') return;
    if (this.beast) {
      if (this.lunge) return;
      this.setMood('hurt');
      // A long frame can straddle the cue. Peak at contact even if the frame started earlier.
      this.moodAt = start;
      this.restAt = start + 0.31;
      const stride = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading)).multiplyScalar(-0.46);
      this.lunge = { stride, hit: DODGE_LEAD, end: 0.31 };
    } else this.once('Dodge_Backward');
  }

  maneuver(move: Maneuver, target: THREE.Vector3, reduced: boolean) {
    this.setMood('attack');
    const hit = 0.26;
    const leadingShield = move === 'shove' && this.held.shield;
    this.start(leadingShield ? shieldDrive : maneuvers[move], true, 0.085);
    this.restAt = this.time + 0.56;
    if (!this.beast && !reduced && !this.low && !this.fallen) {
      const stride = target.clone().sub(this.root.position).setY(0);
      const reach = (move === 'trip' ? 0.985 : leadingShield ? 1.09 : move === 'shove' ? 1.18 : 1.11) * this.look.scale;
      stride.setLength(THREE.MathUtils.clamp(stride.length() - reach, 0.12, 2.06));
      this.lunge = { stride, hit, end: 0.55 };
    }
    return hit;
  }

  looseArrow() {
    if (!this.aiming) return;
    // Hurry and the fastest playback setting can outrun the animation cap.
    const left = RELEASE_AT - (this.time - this.moodAt);
    if (left > 0.00001) this.tick(left, true, 0);
    this.aiming = undefined;
  }
  grip(hand: 'main' | 'off') { return hand === 'off' ? this.hands.l : this.hands.r; }
  carries(model: string) { return this.held.main === model; }

  /** The contact frame differs by clip. Keep the targeting ring and collision
   * proxy on the tile while the model steps into a diagonal or reaching blow. */
  swing(a: Attack, target: THREE.Vector3, degree: Degree, reduced: boolean, draw?: (t: number) => void) {
    this.setMood('attack');
    if (this.beast) {
      this.restAt = this.time + POUNCE.end;
      if (!a.range && !reduced && !this.low && !this.fallen) {
        const stride = target.clone().sub(this.root.position).setY(0);
        stride.setLength(Math.max(0, stride.length() - this.beast.reach * this.look.scale - 0.36));
        this.lunge = { stride, ...POUNCE };
      }
      return { ...POUNCE };
    }
    const motion = naturalStrike(a, this.look, this.large, !!this.held.main);
    if (motion) {
      const { clip, hit, joint, offset, biting } = motion;
      const end = this.start(clip, true, 0.12);
      if (!reduced && !this.low && !this.fallen) {
        const point = this.spin.getObjectByName(joint);
        if (point) this.lunge = driveInto(point, this.spin, clip, hit, target.clone().sub(this.root.position).setY(0), degree < 2, offset);
      }
      return { hit, end, biting };
    }
    if (draw || a.model === 'crossbow') {
      this.aiming = { draw };
      const end = this.start(a.model === 'crossbow' ? discharge : loose, true, 0.115);
      return { hit: RELEASE_AT, end };
    }
    const model = a.model ?? '';
    const thrown = a.traits.includes('bomb') || (a.range && a.traits.some(t => t.startsWith('thrown')));
    const left = thrown && a.hand === 'off';
    const right = this.clips?.get('Throw');
    if (left && right && !this.clips?.has('Throw_Left')) this.clips?.set('Throw_Left', leftThrow(right));
    const [clip, contact] = thrown ? [left ? 'Throw_Left' : 'Throw', 0.54] as const
      : a.range ? ['2H_Ranged_Shoot', 0.45] as const
      : a.hand === 'body' || !this.held.main ? ['Unarmed_Melee_Attack_Punch_A', 0.45] as const
      : TWO_HANDED.includes(model) ? ['2H_Melee_Attack_Chop', this.large ? 0.51 : 0.5] as const
      : a.hand === 'off' ? ['Dualwield_Melee_Attack_Slice', 0.53] as const
      : STABBERS.includes(model) ? ['1H_Melee_Attack_Stab', 0.29] as const
      : ['1H_Melee_Attack_Slice_Diagonal', 0.4] as const;
    const end = this.start(clip, true, 0.1, 1.35), hit = end * contact;
    if (!reduced && !a.range && !this.low && !this.fallen) {
      const stride = target.clone().sub(this.root.position).setY(0);
      this.lunge = { stride, hit, end: hit + (end - hit) * 0.77 };
      const hand = a.hand !== 'body' && this.grip(a.hand), motion = this.clips?.get(clip);
      if (hand && motion) {
        const trail = weaponStroke(hand, this.spin, motion, this.root.position, this.lunge, end, degree, a.type === 'bludgeoning', a.reach > 5);
        if (trail) return { hit, end, trail };
      }
      stride.setLength(THREE.MathUtils.clamp(stride.length() - 1.21 * this.look.scale, 0.12, 1.05));
    }
    return { hit, end };
  }
  raiseCup() {
    this.setMood('idle');
    this.start(toast, true, 0.065);
  }

  cast(big: boolean) {
    this.setMood('attack');
    const end = this.start(big ? 'Spellcast_Raise' : 'Spellcast_Shoot', true, 0.15, 1.3);
    const hand = this.grip('main'), model = this.held.main;
    const gear = hand?.children.find(o => o.userData.gear && o.visible);
    // Model-local gem centres. Sample again at release, after the staff has turned.
    const focus = (out: THREE.Vector3) => {
      if (gear && model === 'staff') return gear.localToWorld(out.set(0, 1, 0));
      if (gear && model === 'wand') return gear.localToWorld(out.set(-0.04, 0.68, 0));
      return hand?.getWorldPosition(out) ?? out.copy(this.root.position).setY(this.height * 0.55);
    };
    return { hit: end * 0.5, focus, gear };
  }
  once(clip: 'Hit_A' | 'Dodge_Backward' | 'Block_Hit' | 'Interact' | 'Use_Item' | 'Cheer' | 'Throw'): number { if (this.fallen) return 0; this.setMood(clip === 'Hit_A' ? 'hurt' : 'idle'); return this.start(clip, true, 0.08, clip === 'Cheer' ? 1 : 1.4); }
  fall(instant = false) {
    if (this.fallen) return;
    this.fallen = true;
    this.setMood('dead');
    const duration = this.start('Death_A', true, 0.1, 1.3);
    if (instant) {
      this.mixer?.update(duration + 0.01);
      this.moodAt = this.time - 1;
      this.beast?.tick(this.time, 'dead', 1);
    }
  }
  getUp(): number { this.fallen = false; this.low = false; this.setMood('idle'); return this.start('Lie_StandUp', true, 0.15, 1.5); }

  dispose() { this.mixer?.stopAllAction(); release(this.root, true); this.root.removeFromParent(); }
}
