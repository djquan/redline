import * as THREE from 'three';
import type { Creature } from '../rules/creature';
import { type Pt, same } from '../rules/grid';
import type { Look } from '../rules/look';
import { type Placed, footprintOf, propDef } from '../world/props';
import type { Scene, TimeOfDay } from '../world/scenes';
import { arrangeMarkers, edgeButton } from './markers';
import { copperKettle, kettleNotice, savedSeat, stairwell, tollBell, watchRug } from './tollgate';
import { cryptDoors } from './crypt';
import { BOAT_BENCH } from '../world/ferry';
import { nightFerry, paperBoat } from './ferry';
import { redCollar } from './beasts';
import { taxiRadio } from './studio';
import { Actor, wardrobeOf } from './actor';
import { loadModel, release } from './assets';
import { Effects, cellCenter } from './fx';
import type { Signal } from '../rules/signals';
import { lantern } from './signals';
import { UNIT, buildGround } from './ground';
import { buildLandmark, departureBoard, wallRun } from './landmarks';

interface Mood { sky: string; fog: string; hemi: [string, string, number]; sun: [string, number, [number, number, number]]; lamps: number; exposure: number }
const OUTDOOR: Record<TimeOfDay, Mood> = {
  day: { sky: '#8fa9b8', fog: '#8fa9b8', hemi: ['#dcecf5', '#6b6a4e', 1.5], sun: ['#fff0d6', 3.1, [-14, 26, 10]], lamps: 0, exposure: 1 },
  dusk: { sky: '#3d3347', fog: '#4a3a4a', hemi: ['#c4aed8', '#7a5a4c', 2], sun: ['#ffab6c', 3.4, [-24, 13, 12]], lamps: 22, exposure: 1.05 },
  night: { sky: '#0d131f', fog: '#0d131f', hemi: ['#8ba6d8', '#3a4358', 1.7], sun: ['#a8c2f2', 1.7, [12, 24, -4]], lamps: 46, exposure: 1.15 },
};
const INDOOR: Record<string, Mood> = {
  tavern: { sky: '#120c09', fog: '#120c09', hemi: ['#ffe2bf', '#5e3f2b', 1.35], sun: ['#ffd2a0', 1.2, [8, 24, 14]], lamps: 34, exposure: 1.1 },
  hall: { sky: '#120a0a', fog: '#120a0a', hemi: ['#ffe6c4', '#5c3a34', 1.45], sun: ['#ffd9a0', 1.3, [8, 24, 14]], lamps: 34, exposure: 1.1 },
  studio: { sky: '#100d1c', fog: '#191025', hemi: ['#e1d0ff', '#64352c', 1.5], sun: ['#cde4ff', 1.15, [14, 22, 11]], lamps: 38, exposure: 1.15 },
  window: { sky: '#0a1118', fog: '#0e1c21', hemi: ['#c0e6e6', '#655140', 1.35], sun: ['#cde9ff', 1.15, [12, 24, 11]], lamps: 38, exposure: 1.12 },
  lecture: { sky: '#0c0d14', fog: '#0c0d14', hemi: ['#c9cfe8', '#4c3b33', 1.35], sun: ['#aebfe8', 0.9, [8, 24, 14]], lamps: 34, exposure: 1.12 },
  crypt: { sky: '#07090d', fog: '#07090d', hemi: ['#a3b6dc', '#363d50', 1.5], sun: ['#8fa8d8', 0.75, [8, 24, 12]], lamps: 40, exposure: 1.2 },
  metro: { sky: '#0f0d0c', fog: '#0f0d0c', hemi: ['#ffeeda', '#6e5344', 1.6], sun: ['#ffe4bf', 1.3, [7, 26, 16]], lamps: 30, exposure: 1.08 },
};
const RIFT: Mood = { sky: '#120a1e', fog: '#1a0f2a', hemi: ['#bba6ec', '#453560', 1.8], sun: ['#b9a0ff', 1.3, [-10, 24, 14]], lamps: 46, exposure: 1.15 };

export type Tint = 'move' | 'far' | 'reach' | 'danger' | 'aid' | 'path' | 'hover';
const SLICK_MOST = 160;
const TINTS: Record<Tint, [string, number]> = { move: ['#5fb4ff', 0.24], far: ['#ffd27a', 0.17], reach: ['#ffd27a', 0.26], danger: ['#ff4b4b', 0.36], aid: ['#7be0a0', 0.32], path: ['#cfe4ff', 0.42], hover: ['#ffffff', 0.2] };

/** A landing square that stays legible beside the red express lane and behind a pillar. */
function landingSquare() {
  const tile = new THREE.Group();
  tile.name = 'track-exit';
  tile.visible = false;
  const layer = (geometry: THREE.BufferGeometry, color: string, order: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    mesh.renderOrder = order;
    tile.add(mesh);
    return mesh;
  };
  layer(new THREE.PlaneGeometry(UNIT * 0.95, UNIT * 0.95), '#a4ffdf', 5);
  layer(new THREE.PlaneGeometry(UNIT * 0.81, UNIT * 0.81), '#096856', 6);
  // Face the check toward the camera on the isometric grid.
  const tick = new THREE.Shape();
  tick.moveTo(-0.58, 0); tick.lineTo(-0.38, 0.2); tick.lineTo(-0.12, -0.07);
  tick.lineTo(0.39, 0.46); tick.lineTo(0.59, 0.26); tick.lineTo(-0.12, -0.47);
  tick.closePath();
  layer(new THREE.ShapeGeometry(tick), '#ffffff', 7).rotation.z = Math.PI / 4;
  tile.rotation.x = -Math.PI / 2;
  return tile;
}

interface Unit { actor: Actor; ring: THREE.Mesh; proxy: THREE.Mesh; plate: HTMLElement; fill: HTMLElement; pointer: HTMLElement; range: (feet?: number) => void; space: number; side: 'party' | 'foe' }
interface Tall { object: THREE.Object3D; materials: THREE.Material[]; x: number; z: number; reach: number; wide: number; opacity: number }

type Body = Pick<Creature, 'id' | 'name' | 'look' | 'pos' | 'size' | 'side' | 'hp' | 'maxHp' | 'attacks' | 'shield' | 'guest' | 'duty'>;
export interface StageOptions { reduceMotion?: boolean; quality: 'high' | 'low'; pace: number }
/** `sill` is how high a passing note reaches from the bottom. Arrows stay above it, and the camera ignores it so nothing moves under a finger. */
export interface Insets { top: number; right: number; bottom: number; left: number; sill?: number; covered?: number; log?: Pick<DOMRect, 'left' | 'top' | 'bottom'> }
/** Where the player is pointing. `named` means they picked the unit by its portrait, so nothing else can be meant. */
export interface Aimed { cell: Pt | null; unit: string | null; x: number; y: number; touch: boolean; named?: boolean }

/** Owns the canvas: camera, lights, props, bodies, highlights. Knows nothing about rules or turns. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly overlay = document.createElement('div');
  readonly effects = new Effects();
  readonly units = new Map<string, Unit>();
  private readonly arriving = new Map<string, symbol>();
  onHover: (p: Aimed) => void = () => {};
  onClick: (p: Aimed, button: number) => void = () => {};

  readonly world = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260);
  private readonly set = new THREE.Group();
  private readonly cells = new Map<Tint, THREE.InstancedMesh>();
  private readonly target = new THREE.Vector3();
  private readonly goal = new THREE.Vector3();
  private frozen = 0;
  /** Above 1 while the player is hurrying the foes along. */
  haste = 1;
  private zoom = 11.5;
  /** A zoom the camera is easing toward, until it arrives or the player zooms by hand. */
  private zoomTo: number | null = null;
  private rested = 11.5;
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
  /** Where the camera's center sits on screen, in pixels from the middle. Eases toward the middle of the uncovered part. */
  private readonly shift = { x: 0, y: 0 };
  private bubble: { el: HTMLElement; id: string } | null = null;
  private bounds = { w: 20, h: 16 };
  private talls: Tall[] = [];
  private featured?: Tall;
  private flicker: { light: THREE.PointLight; base: number; seed: number }[] = [];
  private movers: { o: THREE.Object3D; y: number; seed: number }[] = [];
  private waits: { left: number; done: () => void }[] = [];
  private readonly keys = new Set<string>();
  private readonly timer = new THREE.Timer();
  private chests: { at: Pt; body: THREE.Object3D; lid: THREE.Object3D }[] = [];
  private markers: { el: HTMLElement; at: THREE.Vector3 }[] = [];
  private grid?: THREE.LineSegments;
  private stopped = false;
  private drawn = 0;
  /** When the player last did something. */
  private touched = 0;
  private tremor = 0;
  private readonly water = pools(puddleTexture('#e6eef250', '#d3dde240', '#ffffff70', '#ffffffd0'));
  private readonly oil = pools(puddleTexture('#120d08d8', '#1c130ad0', '#5a3a1690', '#f0b45ae0'));
  private bell?: { body: THREE.Group; swing: number };
  private readonly fires = new THREE.Group();
  private crossing?: ReturnType<typeof nightFerry>;
  private readonly landing = landingSquare();
  private readonly signals = new THREE.Group();
  private readonly wires = new THREE.Group();
  private readonly track = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3b52', transparent: true, depthWrite: false }));
  private readonly rails = [-0.5, 0.5].map((z) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.07).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5b6e', transparent: true, depthWrite: false, toneMapped: false })); r.position.set(0, 0.03, z); r.renderOrder = 3; return r; });
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private generation = 0;

  constructor(private readonly host: HTMLElement, readonly options: StageOptions) {
    this.track.name = 'express-warning';
    this.renderer = new THREE.WebGLRenderer({ antialias: options.quality === 'high', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(options.quality === 'high' ? Math.min(2, devicePixelRatio) : 0.75);
    this.renderer.shadowMap.enabled = options.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.append(this.renderer.domElement, this.overlay);
    this.overlay.className = 'stage-overlay';
    this.track.renderOrder = 1; this.track.visible = false; this.track.add(...this.rails);
    this.world.add(this.set, this.effects.root, this.signals, this.wires, this.track, this.landing);
    for (const t of Object.keys(TINTS) as Tint[]) {
      const [color, opacity] = TINTS[t];
      const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(UNIT * 0.93, UNIT * 0.93).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }), 600);
      mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2;
      this.cells.set(t, mesh); this.world.add(mesh);
    }
    this.world.add(this.water, this.oil, this.fires);
    this.bindInput();
    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  // ---- scene ----

  /** `dark` puts the lamps out. */
  async load(scene: Scene, time: TimeOfDay, dark = false) {
    const mine = ++this.generation;
    this.clear();
    this.bounds = { w: scene.map[0]!.length, h: scene.map.length };
    const mood = scene.world === 'rift' ? RIFT : scene.indoor ? INDOOR[scene.id] ?? OUTDOOR.night : OUTDOOR[time];
    this.world.background = new THREE.Color(mood.sky);
    this.renderer.toneMappingExposure = mood.exposure;
    const sky = new THREE.HemisphereLight(...mood.hemi); this.set.add(sky);
    const sun = new THREE.DirectionalLight(mood.sun[0], mood.sun[1]);
    const cx = this.bounds.w * UNIT / 2, cz = this.bounds.h * UNIT / 2;
    sun.position.set(cx + mood.sun[2][0], mood.sun[2][1], cz + mood.sun[2][2]); sun.target.position.set(cx, 0, cz);
    if (dark) { sky.intensity *= 0.5; sun.intensity *= 0.35; sun.color.lerp(new THREE.Color('#7f9bd8'), 0.6); }
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    const s = Math.max(cx, cz) * 1.25; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 90 });
    this.set.add(sun, sun.target);
    if (mood.lamps && !dark) for (const [i, l] of scene.lamps.entries()) {
      const light = new THREE.PointLight(l.color, mood.lamps * l.power, 15, 1.7);
      light.position.set(l.x * UNIT, l.height, l.y * UNIT); this.set.add(light);
      this.flicker.push({ light, base: light.intensity, seed: i * 1.7 });
      if (!scene.indoor || l.height < 2) { const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: l.color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, map: haloTexture() })); halo.scale.setScalar(3.4 * l.power); halo.position.copy(light.position); this.set.add(halo); }
    }
    this.set.add(buildGround(scene));
    this.drawGrid(scene);
    const placed = [...scene.props.map((p) => ({ p, back: false })), ...(scene.backdrop ?? []).map((p) => ({ p, back: true }))];
    const built = await Promise.all([...placed.map(async ({ p, back }) => ({ p, back, o: await this.build(p) })), ...(scene.walls ? [this.walls(scene)] : [])]);
    if (mine !== this.generation) return false;
    for (const b of built) {
      if (b instanceof THREE.Group) { this.set.add(b); continue; }
      this.set.add(b.o);
      if (scene.id === 'tavern') {
        if (b.p.prop === 'hearth') b.o.add(copperKettle());
        if (b.p.prop === 'rug') b.o.add(watchRug());
        if (b.p.prop === 'chair' && b.p.x === 8) b.o.add(savedSeat());
      }
      if (scene.id === 'ruin' && b.p.prop === 'arch') {
        this.bell = { body: tollBell(), swing: 0 };
        b.o.add(this.bell.body);
        const stairs = stairwell();
        stairs.position.copy(b.o.position);
        this.set.add(stairs);
      }
      if (scene.id === 'metro' && b.p.prop === 'granite-bench' && b.p.x === 7) {
        const collar = redCollar();
        collar.name = 'lost-collar';
        collar.visible = false;
        collar.rotation.x = -Math.PI / 2;
        collar.position.set(0.75, 1.02, 0);
        b.o.add(collar);
      }
      if (scene.id === 'metro' && b.p.prop === 'granite-bench' && b.p.x === BOAT_BENCH.x && b.p.y === BOAT_BENCH.y) {
        const boat = paperBoat();
        boat.name = 'paper-boat';
        boat.visible = false;
        boat.position.set(-0.75, 1.03, 0);
        b.o.add(boat);
      }
      if (scene.id === 'siding' && b.p.prop === 'taxi') {
        const radio = taxiRadio();
        radio.position.add(b.o.position);
        this.set.add(radio);
      }
      if (b.p.prop === 'chest' || b.p.prop === 'chest-gold' || b.p.prop === 'bell-trunk') {
        const lid = b.o.getObjectByName(b.p.prop === 'chest-gold' ? 'chest_gold_lid' : 'chest_lid');
        if (lid) this.chests.push({ at: { x: b.p.x, y: b.p.y }, body: b.o, lid });
      }
      const view = b.o.getObjectByName('city-lights');
      if (view instanceof THREE.Mesh && view.material instanceof THREE.MeshBasicMaterial) this.windows = view.material.map;
      b.o.traverse((o) => { if (o.name === 'floating' || o.name === 'flame' || o.name === 'tear') this.movers.push({ o, y: o.name === 'flame' ? o.scale.y : o.position.y, seed: this.movers.length }); });
      if (propDef(b.p.prop).tall && !b.back) this.makeTall(b.o);
    }
    this.zoom = this.rested = this.restZoom(); this.zoomTo = null;
    this.resize();
    this.look({ x: this.bounds.w / 2, y: this.bounds.h / 2 }, true);
    return true;
  }

  private windows: THREE.Texture | null = null;

  private async build(p: Placed): Promise<THREE.Object3D> {
    const def = propDef(p.prop), [w, h] = footprintOf(p);
    const o = def.model ? await loadModel(def.model) : buildLandmark(def.build!, p.variant ?? (p.prop === 'pylon' ? 0 : p.x));
    o.scale.setScalar((def.scale ?? 1) * (p.scale ?? 1));
    o.rotation.y = -(p.turn ?? 0) * (Math.PI / 2);
    o.position.set((p.x + w / 2) * UNIT, def.lift ?? 0, (p.y + h / 2) * UNIT);
    if (p.tint) o.traverse((m) => { if (m instanceof THREE.Mesh) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); m.material.color.lerp(new THREE.Color(p.tint), 0.75); } });
    return o;
  }

  private async walls(scene: Scene): Promise<THREE.Group> {
    const g = new THREE.Group(), kinds = scene.walls === 'plaster' ? ['wall', 'wall_archedwindow_open', 'wall_shelves', 'wall'] : ['wall', 'wall_cracked', 'wall', 'wall_arched'];
    const banners = scene.walls === 'plaster' ? ['banner_red', 'banner_green'] : ['banner_blue', 'banner_patternA_red'];
    let i = 0;
    for (const [length, horizontal] of [[this.bounds.w, true], [this.bounds.h, false]] as const) for (const at of wallRun(length, horizontal)) {
      const wall = scene.id === 'crypt' && horizontal && at.x === this.bounds.w * UNIT / 2
        ? cryptDoors() : await loadModel(`dungeon/${kinds[i % kinds.length]}`);
      wall.position.set(at.x, 0, at.z); wall.rotation.y = at.turn; g.add(wall);
      if (scene.id === 'tavern' && horizontal && i === 8) {
        const door = kettleNotice();
        door.position.set(at.x, 0, at.z + 0.68);
        g.add(door);
      } else if (i % 4 === 0) { const b = await loadModel(`dungeon/${banners[(i / 4) % banners.length]}`); b.position.set(at.x + (horizontal ? 0 : 0.62), 0.6, at.z + (horizontal ? 0.62 : 0)); b.rotation.y = at.turn; g.add(b); }
      i++;
    }
    const corner = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.1, 1.1), new THREE.MeshStandardMaterial({ color: '#5b5550', roughness: 0.9 })); corner.position.set(-0.5, 2.05, -0.5); g.add(corner);
    return g;
  }

  private makeTall(object: THREE.Object3D) {
    const materials: THREE.Material[] = [];
    object.traverse((o) => { if (o instanceof THREE.Mesh) { const m = (o.material as THREE.Material).clone(); m.transparent = true; o.material = m; materials.push(m); } });
    const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3());
    this.talls.push({ object, materials, x: object.position.x, z: object.position.z, reach: size.y * 1.35, wide: Math.max(size.x, size.z) / 2 + 0.5, opacity: 1 });
  }

  private drawGrid(scene: Scene) {
    const pts: number[] = [];
    scene.map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'x' || ch === '#') return; const [a, b] = [x * UNIT, y * UNIT]; pts.push(a, 0.03, b, a + UNIT, 0.03, b, a, 0.03, b, a, 0.03, b + UNIT); }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.grid = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }));
    this.grid.visible = false; this.set.add(this.grid);
  }
  /** The grid and health bars belong to fights. */
  tactical(on: boolean) {
    if (this.grid) this.grid.visible = on;
    if (!on) this.track.visible = false;
    this.overlay.classList.toggle('calm', !on);
  }

  /** Brake on the way in, accelerate on the way out. The track stays in place. */
  async moveTrain(arriving: boolean) {
    const cars = this.set.getObjectByName('train-cars');
    if (!cars || cars.visible === arriving) return;
    cars.position.x = arriving ? 52 : 0;
    cars.visible = true;
    await this.transition(!this.reduced, 2.5, t => {
      cars.position.x = arriving ? 52 * (1 - t) ** 2 : -52 * t * t;
    });
    cars.visible = arriving;
  }

  async trainDoors(open: boolean, animate: boolean) {
    const left = this.set.getObjectByName('train-left'), right = this.set.getObjectByName('train-right');
    if (!left || !right) return;
    const from = right.position.x, to = open ? 0.93 : 0;
    await this.transition(animate, 0.75, t => {
      right.position.x = from + (to - from) * t;
      left.position.x = -right.position.x;
    });
  }

  departures(destination: string, stops: string[] = []) {
    const post = this.set.getObjectByName('station-pylon');
    if (!post) return;
    const old = post.getObjectByName('departures');
    if (old) { release(old); post.remove(old); }
    post.add(departureBoard(destination, stops));
  }

  showSignals(lamps: readonly Signal[]) {
    if (this.signals.children.length) { release(this.signals); this.signals.clear(); }
    for (const lamp of lamps) this.signals.add(lantern(lamp));
  }

  private clear() {
    this.windows = null;
    this.crossing = undefined;
    this.showSignals([]);
    this.arriving.clear();
    release(this.set);
    for (const id of [...this.units.keys()]) this.removeUnit(id);
    this.returnTo = undefined;
    this.clearMarkers(); this.chests = []; this.bell = undefined; this.set.clear(); this.talls = []; this.flicker = []; this.movers = []; this.paint({}); this.slicken([], []); this.burn([]); this.wire([]); this.track.visible = false;
    this.overlay.replaceChildren(); this.tactical(false);
  }

  // ---- units ----

  async addUnit(c: Body, wardrobe = wardrobeOf(c)) {
    // Waves reuse foe ids. A slow model must never replace a later arrival or outlive its scene.
    const mine = Symbol();
    this.arriving.set(c.id, mine);
    const space = c.size === 'large' ? 2 : 1;
    const actor = await Actor.create(c.look, wardrobe, space === 2);
    if (this.arriving.get(c.id) !== mine) { actor.dispose(); return; }
    this.removeUnit(c.id);
    actor.root.position.copy(cellCenter(c.pos, 0, space));
    const color = c.guest ? '#9be08a' : c.side === 'party' ? '#7fd6ff' : '#ff5b55';
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.74 * space, 0.86 * space, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
    ring.position.y = 0.05; ring.renderOrder = 3; actor.root.add(ring);
    const through = new THREE.Mesh(ring.geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false })); through.renderOrder = 4; through.visible = false; ring.add(through);
    const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * space, 0.75 * space, actor.height, 8), new THREE.MeshBasicMaterial({ visible: false })); proxy.position.y = actor.height / 2; proxy.userData.unit = c.id; actor.root.add(proxy);
    const plate = document.createElement('div'); plate.className = `plate ${c.side}`; const fill = document.createElement('i'); plate.append(fill);
    const { button: pointer, range } = edgeButton(c.name, c.side === 'party' && !c.duty, () => this.lookAtUnit(c.id));
    this.overlay.append(plate, pointer);
    this.units.set(c.id, { actor, ring, proxy, plate, fill, pointer, range, space, side: c.side });
    this.world.add(actor.root);
    this.setHealth(c.id, c.hp / c.maxHp);
    return this.units.get(c.id);
  }
  /** Someone who isn't part of the fight. */
  async addFigure(id: string, look: Look, pos: Pt, facing: Pt, lift = 0) {
    const u = await this.addUnit({ id, name: id, look, pos, size: 'medium', side: 'party', hp: 1, maxHp: 1, attacks: [] });
    if (!u) return;
    u.actor.root.position.y = lift;
    u.plate.hidden = true; u.ring.visible = false;
    const to = cellCenter(facing); u.actor.face(to.x, to.z, true);
  }

  async ferry(count: number | null, animate = true) {
    if (count === null) {
      if (this.crossing) this.crossing.group.visible = false;
      return;
    }
    if (!this.crossing) {
      this.crossing = nightFerry();
      this.set.add(this.crossing.group);
    }
    this.crossing.group.visible = true;
    await this.transition(animate && count > 0, 1.45, this.crossing.sail(count));
  }

  ringBell() {
    if (this.bell && !this.reduced) this.bell.swing = 1;
  }

  showObject(name: string, visible: boolean) {
    const item = this.set.getObjectByName(name);
    if (item) item.visible = visible;
  }

  async lid(at: Pt, open: boolean, animate: boolean) {
    const chest = this.chests.find(c => same(c.at, at));
    if (!chest) return;
    const from = chest.lid.rotation.x, to = open ? -Math.PI * 0.6 : 0;
    await this.transition(animate, 0.4, t => { chest.lid.rotation.x = from + t * (to - from); });
  }

  async openExit(animate: boolean) {
    const hatch = this.set.getObjectByName('toll-hatch');
    if (hatch) {
      await this.transition(animate, 1, t => { hatch.position.z = -3.2 * t; });
      hatch.visible = false;
      return;
    }
    const left = this.set.getObjectByName('doors-left'), right = this.set.getObjectByName('doors-right');
    const light = this.set.getObjectByName('gate-light'), arm = this.set.getObjectByName('gate-arm');
    if (light instanceof THREE.Mesh && light.material instanceof THREE.MeshStandardMaterial) {
      light.material.color.set('#42ef9c'); light.material.emissive.copy(light.material.color);
    }
    const crypt = this.set.getObjectByName('crypt-gap');
    if (crypt) {
      const a = this.set.getObjectByName('crypt-left')!, b = this.set.getObjectByName('crypt-right')!;
      const west = this.set.getObjectByName('altar-left')!, east = this.set.getObjectByName('altar-right')!;
      crypt.visible = true;
      await this.transition(animate, 1.4, t => {
        a.position.z = b.position.z = 0.42 + Math.min(0.55, t * 3);
        a.position.x = -(1 + Math.max(0, t - 0.2) * 2.4);
        b.position.x = -a.position.x;
        west.position.x = a.position.x + 1;
        east.position.x = -west.position.x;
      });
      return;
    }
    const gap = this.set.getObjectByName('lecture-gap');
    if (gap) {
      const a = this.set.getObjectByName('chalk-left')!, b = this.set.getObjectByName('chalk-right')!;
      gap.visible = true;
      await this.transition(animate, 0.85, t => {
        a.position.x = -(2.1 + t * 1.65);
        b.position.x = -a.position.x;
      });
      return;
    }
    if (!arm && !left) return;
    const lightOnFloor = this.set.getObjectsByProperty('name', 'platform-light');
    const move = (t: number) => {
      if (arm) arm.rotation.z = Math.PI / 2 * t;
      if (left && right) {
        left.position.x = -1.65 * t;
        right.position.x = 1.65 * t;
        for (const beam of lightOnFloor) { beam.visible = t > 0; beam.scale.x = t; }
        // Pull clear of the frame before sliding along the carriage.
        left.position.z = right.position.z = Math.min(0.3, t * 3);
      }
    };
    await this.transition(animate, arm ? 0.65 : 1.1, move);
  }

  private async transition(animate: boolean, duration: number, move: (fraction: number) => void) {
    if (animate && !this.reduced) {
      for (let t = 0; t < 1;) {
        t = Math.min(1, t + await this.nextFrame() * this.pace / duration);
        move(t * t * (3 - 2 * t));
      }
    } else move(1);
  }

  /** A clickable label pinned over a square. */
  addMarker(label: string, pos: Pt, height: number, onClick: () => void) {
    const el = document.createElement('button'); el.className = 'marker'; el.textContent = label; el.addEventListener('click', onClick);
    this.overlay.append(el); this.markers.push({ el, at: cellCenter(pos, height) });
    return el;
  }

  positionMarkers() {
    if (!this.markers.length) return;
    const bounds = this.host.getBoundingClientRect();
    const spots = this.markers.map(({ el, at }) => {
      const p = this.project(at.clone(), bounds);
      // Reserve the 22px direction arrow even before a pin is displaced, so it cannot move its neighbors back and forth.
      const half = (el.offsetWidth + (el.classList.contains('away') ? 0 : 22)) / 2;
      return { el, p, x: p.x, y: p.y, half, height: el.offsetHeight };
    });
    arrangeMarkers(spots, bounds.width, bounds.height);
    for (const { el, p, x, y, height } of spots) {
      const away = x !== p.x || y !== p.y;
      el.classList.toggle('away', away);
      if (away) el.style.setProperty('--way', `${Math.atan2(p.y - y + height / 2, p.x - x).toFixed(2)}rad`);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  clearMarkers() { for (const m of this.markers) m.el.remove(); this.markers = []; }

  removeUnit(id: string) {
    this.arriving.delete(id);
    const u = this.units.get(id);
    if (!u) return;
    if (u === this.leader) this.leader = undefined;
    if (u === this.returnTo) this.returnTo = undefined;
    u.actor.dispose(); u.plate.remove(); u.pointer.remove(); this.units.delete(id);
  }
  setHealth(id: string, share: number) { const u = this.units.get(id); if (u) { u.fill.style.width = `${share * 100}%`; u.plate.classList.toggle('low', share < 0.35); u.plate.classList.toggle('gone', share <= 0 && u.side === 'foe'); } }
  private returnTo?: Unit;
  private leader?: Unit;
  setActive(id: string | null) {
    const unit = id ? this.units.get(id) : undefined;
    if (this.returnTo && this.returnTo !== unit) this.returnTo.pointer.hidden = true;
    this.returnTo = unit?.side === 'party' ? unit : undefined;
    for (const u of this.units.values()) if (u.side === 'foe') u.range();
    for (const [k, u] of this.units) { const on = k === id; (u.ring.material as THREE.MeshBasicMaterial).opacity = on ? 1 : 0.5; u.ring.userData.active = on; u.ring.children[0]!.visible = on && u.side === 'party'; if (!on) u.ring.scale.setScalar(1); }
  }
  hideRing(id: string) { const u = this.units.get(id); if (u) { u.ring.visible = false; } }
  showRing(id: string) { const u = this.units.get(id); if (u) { u.ring.visible = true; } }
  middle(id: string): THREE.Vector3 { const u = this.units.get(id); return u ? u.actor.root.position.clone().setY(u.actor.height * 0.55) : new THREE.Vector3(); }
  place(id: string, p: Pt) { const u = this.units.get(id); if (u) u.actor.root.position.copy(cellCenter(p, 0, u.space)); }

  async glide(id: string, to: Pt, seconds: number, turn = true) {
    const u = this.units.get(id);
    if (!u) return;
    const from = u.actor.root.position.clone(), end = cellCenter(to, 0, u.space);
    if (turn) u.actor.face(end.x, end.z);
    const total = seconds / this.pace;
    let t = 0;
    while (t < total) { t += await this.nextFrame(); u.actor.root.position.lerpVectors(from, end, Math.min(1, t / total)); }
    u.actor.root.position.copy(end);
  }

  /** Marks the one the party came for. */
  crown(id: string, name: string) {
    const u = this.units.get(id);
    if (!u) return;
    this.leader = u;
    (u.ring.material as THREE.MeshBasicMaterial).color.set('#ffc34a');
    u.pointer.classList.add('leader');
    const label = document.createElement('span');
    label.className = 'target-name';
    label.textContent = name;
    u.plate.replaceChildren(u.fill, label);
  }

  /** Shows which ground is slippery. */
  slicken(water: Pt[], oil: Pt[]) {
    const m = new THREE.Matrix4();
    for (const [mesh, cells] of [[this.water, water], [this.oil, oil]] as const) {
      cells.slice(0, SLICK_MOST).forEach((p, i) => { m.setPosition((p.x + 0.5) * UNIT, 0.035, (p.y + 0.5) * UNIT); mesh.setMatrixAt(i, m); });
      mesh.count = Math.min(SLICK_MOST, cells.length); mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Sets these squares on fire, and puts everything else out. */
  burn(cells: Pt[]) {
    release(this.fires); this.fires.clear();
    const [glow, outer, inner] = ['#ff5a1a', '#ff8a2a', '#ffd060'].map((color, i) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: [0.5, 0.75, 0.8][i]!, depthWrite: false, blending: i ? THREE.AdditiveBlending : THREE.NormalBlending }));
    for (const p of cells) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(UNIT, UNIT).rotateX(-Math.PI / 2), glow);
      bed.position.set((p.x + 0.5) * UNIT, 0.04, (p.y + 0.5) * UNIT); this.fires.add(bed);
      for (let i = 0; i < 4; i++) {
        const r = Math.sin(p.x * 12.9 + p.y * 78.2 + i * 37.7) * 0.5 + 0.5, tongue = new THREE.Mesh(new THREE.ConeGeometry(0.24 + r * 0.16, 0.8 + r * 0.8, 7).translate(0, 0.4 + r * 0.4, 0), i % 2 ? inner : outer);
        tongue.position.set((p.x + 0.28 + (i % 2) * 0.44) * UNIT, 0.04, (p.y + 0.28 + (i >> 1) * 0.44) * UNIT); tongue.name = 'tongue'; this.fires.add(tongue);
      }
    }
  }

  /** Lays live cables on the floor: a loose coil, a torn end, and a glow that spits. */
  wire(cells: Pt[]) {
    release(this.wires); this.wires.clear();
    const rubber = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.7 }), bare = new THREE.MeshBasicMaterial({ color: '#bdf3ff' });
    for (const p of cells) {
      const coil = new THREE.Group();
      for (const [r, x, z] of [[0.52, 0, 0], [0.4, 0.16, 0.1]] as const) { const loop = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 28).rotateX(Math.PI / 2), rubber); loop.position.set(x, 0.08, z); coil.add(loop); }
      const end = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 6).rotateZ(1), rubber), tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bare);
      end.position.set(-0.3, 0.27, -0.2); tip.position.set(-0.62, 0.48, -0.2);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(UNIT * 0.48, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2fc4ff', transparent: true, depthWrite: false }));
      glow.position.y = 0.04; glow.name = 'glow'; glow.renderOrder = 1;
      const arcs = new THREE.Group(); arcs.name = 'arcs';
      for (let k = 0; k < 4; k++) {
        const points = [0, 1, 2, 3, 4].map((s) => new THREE.Vector3(-0.62 + Math.cos(k * 1.7) * s * 0.24 + (s % 2 ? 0.12 : -0.08), Math.max(0.05, 0.48 + (s % 2 ? 0.3 : 0) - s * 0.12), -0.2 + Math.sin(k * 1.7) * s * 0.24));
        arcs.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0), 16, 0.035, 4), bare));
      }
      coil.add(end, tip, glow, arcs); coil.position.set((p.x + 0.5) * UNIT, 0, (p.y + 0.5) * UNIT); coil.rotation.y = p.x * 2.4 + p.y;
      this.wires.add(coil);
    }
  }

  /** Lights the lane an express is about to come down, or puts it out. */
  light(row: number | null, rows: number, width: number) {
    this.track.visible = row !== null;
    if (row === null) return;
    this.track.scale.set(width * UNIT, 1, rows * UNIT); this.track.position.set((width * UNIT) / 2, 0.042, (row + rows / 2) * UNIT);
  }

  /** Runs for the far edge and is gone. */
  async flee(id: string) {
    const u = this.units.get(id);
    if (!u) return;
    const { position } = u.actor.root, to = position.clone().add(new THREE.Vector3(1, 0, -1).multiplyScalar(5)), from = position.clone();
    u.actor.face(to.x, to.z); u.actor.walk();
    const total = 0.8 / this.pace;
    for (let t = 0; t < total;) { t += await this.nextFrame(); position.lerpVectors(from, to, t / total); u.actor.root.scale.setScalar(Math.max(0.01, 1 - Math.max(0, t / total - 0.6) * 2.5)); }
    this.removeUnit(id);
  }

  /** Over an edge, out of sight, and back up onto it. */
  async drop(id: string, over: Pt, edge: Pt, flat: boolean) {
    const u = this.units.get(id);
    if (!u) return;
    await this.glide(id, over, 0.16, false);
    const total = 0.34 / this.pace;
    for (let t = 0; t < total;) { t += await this.nextFrame(); u.actor.root.position.y = flat ? 0 : -2.6 * Math.min(1, t / total) ** 2; }
    this.shake(0.2);
    await this.wait(0.35);
    u.actor.root.position.y = 0;
    this.place(id, edge);
  }

  // ---- time ----

  get reduced() { return this.options.reduceMotion || this.still.matches; }
  private get pace() { return this.options.pace * this.haste; }
  private frameWaiters: ((dt: number) => void)[] = [];
  private nextFrame() { return new Promise<number>((r) => this.frameWaiters.push(r)); }
  /** Waits on the stage clock, scaled by the player's pace setting. */
  wait(seconds: number) { return new Promise<void>((done) => { if (seconds <= 0) done(); else this.waits.push({ left: seconds, done }); }); }

  // ---- highlights, text, camera ----

  paint(groups: Partial<Record<Tint, Iterable<Pt>>>, landing?: Pt) {
    this.landing.visible = !!landing;
    if (landing) this.landing.position.copy(cellCenter(landing, 0.06));
    const m = new THREE.Matrix4();
    for (const [tint, mesh] of this.cells) {
      let n = 0;
      for (const p of groups[tint] ?? []) { if (n >= 600) break; m.setPosition((p.x + 0.5) * UNIT, 0.045 + (tint === 'hover' || tint === 'path' ? 0.01 : 0), (p.y + 0.5) * UNIT); mesh.setMatrixAt(n++, m); }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  float(id: string, text: string, tone: string) {
    const u = this.units.get(id);
    if (!u) return;
    const el = document.createElement('div');
    el.className = `float ${tone}`; el.textContent = text;
    const at = this.project(u.actor.root.position.clone().setY(u.actor.height + 0.3));
    const stacked = this.overlay.querySelectorAll(`.float[data-for="${id}"]`).length;
    el.dataset.for = id; el.style.left = `${at.x}px`; el.style.top = `${at.y - stacked * 20}px`;
    this.overlay.append(el);
    setTimeout(() => el.remove(), 1500 / Math.min(3, this.pace));
  }

  /** Words over somebody's head, kept on the uncovered part of the map. */
  say(id: string, text: string, speaker = false) {
    if (!this.units.has(id)) return;
    const el = document.createElement('div');
    el.className = 'bubble'; el.textContent = text;
    this.bubble?.el.remove(); this.overlay.append(el);
    const bubble = { el, id }; this.bubble = bubble; this.follow();
    if (speaker) el.classList.add('speaker-name');
    else setTimeout(() => { el.remove(); if (this.bubble === bubble) this.bubble = null; }, 1200 + text.length * 45);
  }
  /** Turn the people in a conversation toward each other without moving their feet. */
  converse(speaker: string, listener: string, name: string) {
    const talker = this.units.get(speaker)?.actor, other = this.units.get(listener)?.actor;
    if (!talker) return;
    if (other && other !== talker) {
      const a = talker.root.position, b = other.root.position;
      talker.face(b.x, b.z);
      other.face(a.x, a.z);
    }
    this.lookAtUnit(speaker);
    this.goal.y = talker.root.position.y;
    this.say(speaker, name, true);
  }
  clearSpeaker() {
    if (!this.bubble?.el.classList.contains('speaker-name')) return;
    this.bubble.el.remove(); this.bubble = null;
  }
  /** Keeps what somebody is saying over their head while either of them moves. */
  private follow() {
    const u = this.bubble && this.units.get(this.bubble.id);
    if (!this.bubble || !u) return;
    const { el } = this.bubble, at = this.project(u.actor.root.position.clone().setY(u.actor.root.position.y + u.actor.height + 0.5)), i = this.insets, half = el.offsetWidth / 2 + 8;
    el.style.left = `${Math.max(i.left + half, Math.min(this.host.clientWidth - i.right - half, at.x))}px`; el.style.top = `${Math.max(i.top + el.offsetHeight + 8, at.y - 14)}px`;
  }

  project(v: THREE.Vector3, r = this.host.getBoundingClientRect()): { x: number; y: number } { const p = v.project(this.camera); return { x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * r.height }; }
  screenOf(p: Pt) { return this.project(cellCenter(p)); }

  /** Jolts the camera. Strength is in world units. */
  shake(strength: number) { if (!this.reduced) this.tremor = Math.max(this.tremor, strength); }

  look(p: Pt, now = false) { this.featured = undefined; this.goal.set(p.x * UNIT, 0, p.y * UNIT); if (now) this.target.copy(this.goal); }
  /** Turns the camera to something the story is talking about. `wide` above 1 pulls back to fit more in. */
  survey(p: Pt, wide = 1) {
    this.look(p);
    this.zoomTo = this.rested * wide;
    // A close-up should keep its subject solid even when a hero stands behind it.
    if (wide < 1) this.featured = this.talls.find(t => t.x === this.goal.x && t.z === this.goal.z);
  }
  lookAtUnit(id: string) {
    this.featured = undefined;
    const u = this.units.get(id);
    if (!u) return;
    this.goal.copy(u.actor.root.position).setY(0);
    if (u.pointer.classList.contains('leader')) {
      // On a short screen, centering the feet can put the name behind the combat log.
      const height = this.host.clientHeight;
      const above = (height - this.insets.top - this.insets.bottom) / 2;
      const plate = (u.actor.height + 0.25) * Math.cos(PITCH) * height / (2 * this.zoom);
      if (above < plate + 32) this.pan(0, above - plate - 32);
    }
  }

  /** Recenters only when someone has wandered toward the edge or behind a panel. */
  keepInView(id: string) {
    const u = this.units.get(id);
    if (!u) return;
    const { x, y } = this.across(u.actor.root.position.clone().sub(this.goal)), room = this.room();
    if (Math.abs(x) > room.x || y < -room.y || y > room.y * 1.15) this.lookAtUnit(id);
  }
  /** Shows two people at once, or as much of the way to the second as keeps the first on screen. */
  showBoth(id: string, other: string) {
    const a = this.units.get(id)?.actor.root.position, b = this.units.get(other)?.actor.root.position;
    if (!a || !b) return;
    const room = this.room(), fits = (p: THREE.Vector3) => { const { x, y } = this.across(p.clone().sub(this.goal)); return Math.abs(x) <= room.x && Math.abs(y) <= room.y; };
    if (fits(a) && fits(b)) return;
    const gap = this.across(b.clone().sub(a)), lean = (d: number, most: number) => Math.max(-most, Math.min(most, d / 2));
    this.goal.copy(a).setY(0); this.pan(lean(gap.x, room.x), lean(gap.y, room.y));
  }
  /** Slides the map just far enough that no panel or note covers these squares. If they can't all fit, the ones furthest up win. */
  uncover(cells: Pt[]) {
    if (!cells.length) return;
    const i = this.insets, ys = cells.map((p) => this.screenOf(p).y), half = this.host.clientHeight / (this.zoom * 2) * UNIT * 0.6;
    const hidden = Math.max(...ys) + half - (this.host.clientHeight - Math.max(i.bottom, i.sill ?? 0)), spare = Math.min(...ys) - half - i.top;
    if (hidden > 0 && spare > 0) this.pan(0, Math.min(hidden, spare));
  }
  /** How far someone can stand from the middle of the uncovered map, in pixels, before they count as off to the side. */
  private room() {
    const i = this.insets;
    return { x: (this.host.clientWidth - i.left - i.right) * 0.3, y: (this.host.clientHeight - i.top - Math.max(i.bottom, i.sill ?? 0)) * 0.3 };
  }
  /** A distance along the ground, in pixels across and down the screen. The opposite of `pan`. */
  private across(d: THREE.Vector3) {
    const k = this.host.clientHeight / (this.zoom * 2);
    return { x: (d.x - d.z) * Math.SQRT1_2 * k, y: (d.x + d.z) * Math.SQRT1_2 * Math.sin(PITCH) * k };
  }

  private bindInput() {
    const el = this.renderer.domElement, fingers = new Map<number, { x: number; y: number }>();
    for (const kind of ['pointerdown', 'pointermove', 'wheel', 'keydown']) addEventListener(kind, () => { this.touched = performance.now(); }, { passive: true });
    let drag: { x: number; y: number; moved: boolean } | null = null, pinch: { gap: number; zoom: number } | null = null;
    const spread = () => { const [p, q] = [...fingers.values()]; return { gap: Math.hypot(p!.x - q!.x, p!.y - q!.y), x: (p!.x + q!.x) / 2, y: (p!.y + q!.y) / 2 }; };
    el.addEventListener('pointerdown', (e) => {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false };
      else if (fingers.size === 2) { const s = spread(); pinch = { gap: s.gap, zoom: this.zoom }; drag = { x: s.x, y: s.y, moved: true }; }
    });
    addEventListener('pointermove', (e) => {
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const at = pinch && fingers.size === 2 ? spread() : { x: e.clientX, y: e.clientY, gap: 0 };
      if (pinch && at.gap) this.setZoom(pinch.zoom * (pinch.gap / at.gap));
      if (drag && fingers.size && (drag.moved || Math.hypot(at.x - drag.x, at.y - drag.y) > (e.pointerType === 'touch' ? 12 : 7))) { drag.moved = true; this.pan(-(at.x - drag.x), -(at.y - drag.y)); this.target.copy(this.goal); drag.x = at.x; drag.y = at.y; }
      else if (e.target === el && e.pointerType !== 'touch') this.onHover(this.pick(e));
    });
    const lift = (e: PointerEvent, tap: boolean) => {
      if (!fingers.delete(e.pointerId)) return;
      if (tap && drag && !drag.moved) this.onClick(this.pick(e), e.button);
      pinch = null;
      const left = [...fingers.values()][0];
      drag = left ? { ...left, moved: true } : null;
    };
    addEventListener('pointerup', (e) => lift(e, e.target === el));
    addEventListener('pointercancel', (e) => lift(e, false));
    /** Otherwise the browser follows a tap with a click, which lands on whatever the tap just opened. */
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.setZoom(this.zoom * (1 + Math.sign(e.deltaY) * 0.09)); }, { passive: false });
    addEventListener('keydown', (e) => { if (!e.defaultPrevented && !document.querySelector('.modal') && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) this.keys.add(e.key.toLowerCase()); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.keys.clear(); fingers.clear(); drag = null; pinch = null; });
  }

  /** The creature drawn closest to a point on screen, for fingers that land just beside one. */
  nearest(at: { x: number; y: number }, within: number, ok: (id: string) => boolean): string | null {
    let best: string | null = null, gap = within;
    for (const [id, u] of this.units) {
      if (!ok(id)) continue;
      const p = this.project(u.actor.root.position.clone().setY(u.actor.root.position.y + 1)), d = Math.hypot(p.x - at.x, p.y - at.y);
      if (d < gap) { gap = d; best = id; }
    }
    return best;
  }

  /** Whether a point on screen is closer to the middle of a square than to the body standing in front of it. */
  behind(at: { x: number; y: number }, cell: Pt, id: string) {
    const p = this.screenOf(cell), q = this.project(this.middle(id));
    return Math.hypot(p.x - at.x, p.y - at.y) < Math.hypot(q.x - at.x, q.y - at.y);
  }

  private setZoom(z: number) { this.zoomTo = null; this.zoom = Math.min(26, Math.max(6, z)); this.frameCamera(); }
  /** Narrow screens start further out, so a turn's worth of movement still fits across them. */
  private restZoom() { return 11.5 * Math.min(1.5, Math.max(1, Math.sqrt(1.15 / (this.host.clientWidth / Math.max(1, this.host.clientHeight))))); }

  private pan(dx: number, dy: number) {
    const k = (this.zoom * 2) / this.host.clientHeight, right = dx * k * Math.SQRT1_2, down = (dy * k * Math.SQRT1_2) / Math.sin(PITCH);
    this.goal.x = Math.min(this.bounds.w * UNIT, Math.max(0, this.goal.x + right + down));
    this.goal.z = Math.min(this.bounds.h * UNIT, Math.max(0, this.goal.z - right + down));
  }

  private pick(e: PointerEvent): Aimed {
    const r = this.host.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.intersectObjects([...this.units.values()].filter((u) => u.proxy.visible).map((u) => u.proxy), false)[0];
    // A tap on the lid projects onto the ground behind the chest.
    if (this.markers.length) {
      const chest = this.chests.find(c => !c.lid.rotation.x && ray.intersectObject(c.body).length);
      if (chest) return { cell: chest.at, unit: null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    }
    const ground = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    const cell = ground ? { x: Math.floor(ground.x / UNIT), y: Math.floor(ground.z / UNIT) } : null;
    const inside = cell && cell.x >= 0 && cell.y >= 0 && cell.x < this.bounds.w && cell.y < this.bounds.h;
    return { cell: inside ? cell : null, unit: (hit?.object.userData.unit as string | undefined) ?? null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
  }

  /** Pixels at each edge that panels cover. The camera centers on what is left. */
  setInsets(i: Insets) { this.insets = i; }

  /** Runs on every size change, including a phone being unfolded, which can also change the pixel density. */
  private resize() {
    const rest = this.restZoom();
    this.zoom *= rest / this.rested; this.rested = rest;
    this.renderer.setPixelRatio(this.options.quality === 'high' ? Math.min(2, devicePixelRatio) : 0.75);
    this.renderer.setSize(Math.max(1, this.host.clientWidth), Math.max(1, this.host.clientHeight), false);
    this.frameCamera();
  }
  private frameCamera() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight), unit = (2 * this.zoom) / h;
    const dx = this.shift.x * unit, dy = this.shift.y * unit;
    Object.assign(this.camera, { left: (-this.zoom * w) / h - dx, right: (this.zoom * w) / h - dx, top: this.zoom + dy, bottom: -this.zoom + dy });
    this.camera.updateProjectionMatrix();
  }

  // ---- loop ----

  /** Stops drawing while a full-screen menu covers the canvas. */
  pause(on: boolean) { this.stopped = on; }

  /** Freezes everyone for a moment, so a heavy blow lands. */
  hold(seconds: number) { if (!this.reduced) this.frozen = seconds / this.pace; }

  /** Whether anything is happening that needs every frame. Breathing and flickering lamps don't. */
  private busy() {
    return !!this.bell?.swing || this.frozen > 0 || this.waits.length > 0 || this.frameWaiters.length > 0 || this.effects.root.children.length > 0 || this.tremor > 0.005 || this.keys.size > 0
      || this.target.distanceToSquared(this.goal) > 0.0005 || performance.now() - this.touched < 700;
  }

  private frame(now: number) {
    if (!this.busy() && now - this.drawn < IDLE_FRAME) return;
    this.drawn = now;
    this.timer.update(now);
    const passed = Math.min(0.1, this.timer.getDelta()), dt = this.frozen > 0 ? 0 : passed;
    this.frozen = Math.max(0, this.frozen - passed);
    if (this.stopped) return;
    const t = this.timer.getElapsed();
    const waiters = this.frameWaiters; this.frameWaiters = [];
    for (const w of waiters) w(dt);
    this.waits = this.waits.filter((w) => { w.left -= dt * this.pace; if (w.left > 0) return true; w.done(); return false; });

    const k = 14 * dt * (this.host.clientHeight / 26), on = (...x: string[]) => x.some((q) => this.keys.has(q));
    const dx = (on('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') ? 1 : 0), dy = (on('s', 'arrowdown') ? 1 : 0) - (on('w', 'arrowup') ? 1 : 0);
    if (dx || dy) this.pan(dx * k, dy * k);
    const instant = this.reduced, ease = instant ? 1 : 1 - Math.exp(-dt * 7);
    if (instant) this.tremor = 0;
    this.target.lerp(this.goal, ease);
    const want = { x: (this.insets.left - this.insets.right) / 2, y: (this.insets.top - this.insets.bottom) / 2 };
    // Leave room for the speaker’s face and name even when the choices fill most of the screen.
    if (this.bubble?.el.classList.contains('speaker-name')) {
      const actor = this.units.get(this.bubble.id)?.actor;
      if (actor) {
        const room = this.host.clientHeight - this.insets.top - this.insets.bottom;
        const head = (actor.height + 0.5) * Math.cos(PITCH) * this.host.clientHeight / (2 * this.zoom);
        const above = this.bubble.el.offsetHeight + head + 22;
        want.y += Math.max(0, Math.min(room - 10, above) - room / 2);
      }
    }
    if (Math.abs(want.x - this.shift.x) + Math.abs(want.y - this.shift.y) > 0.5) { this.shift.x += (want.x - this.shift.x) * ease; this.shift.y += (want.y - this.shift.y) * ease; this.frameCamera(); }
    if (this.zoomTo !== null) { this.zoom += (this.zoomTo - this.zoom) * (instant ? 1 : 1 - Math.exp(-dt * 3)); if (Math.abs(this.zoom - this.zoomTo) < 0.02) this.zoomTo = null; this.frameCamera(); }
    this.camera.position.copy(this.target).add(CAMERA_OFFSET);
    this.camera.lookAt(this.target);
    if (this.tremor > 0.005) { this.camera.position.x += Math.sin(t * 71) * this.tremor; this.camera.position.y += Math.sin(t * 93) * this.tremor; this.tremor *= Math.exp(-dt * 9); }
    this.camera.updateMatrixWorld();
    this.follow();

    // Read the viewport once before writing any transforms. Health bars are hidden outside combat.
    const bounds = this.grid?.visible ? this.host.getBoundingClientRect() : null;
    const arrows: Pt[] = [];
    // Reserve space for the active hero and the objective regardless of model load order.
    if (bounds && this.returnTo) this.point(this.returnTo, arrows, bounds);
    if (bounds && this.leader && this.leader !== this.returnTo && !this.leader.plate.hidden) this.point(this.leader, arrows, bounds);
    for (const u of this.units.values()) {
      u.actor.tick(dt * Math.min(4, this.pace));
      if (u.ring.userData.active) u.ring.scale.setScalar(instant ? 1.08 : 1.08 + Math.sin(t * 4) * 0.06);
      if (!bounds || u.plate.hidden) continue;
      const p = this.project(u.actor.root.position.clone().setY(u.actor.height + 0.25), bounds);
      u.plate.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      if (u.side === 'foe' && u !== this.leader) this.point(u, arrows, bounds);
    }
    this.positionMarkers();
    this.wires.children.forEach((w, i) => { const glow = w.getObjectByName('glow') as THREE.Mesh<THREE.BufferGeometry, THREE.Material>; const spit = this.reduced ? 0 : Math.max(0, Math.sin(t * 5 + i * 2) * Math.sin(t * 13 + i)); glow.material.opacity = 0.4 + spit * 0.4; w.getObjectByName('arcs')!.children.forEach((a, k) => { a.visible = this.reduced ? k === 0 : Math.floor(t * 11 + i * 3) % 6 === k; }); });
    if (!this.reduced) this.fires.children.forEach((f, i) => { if (f.name === 'tongue') f.scale.y = 0.8 + Math.sin(t * 11 + i * 1.9) * 0.3; });
    if (!this.reduced) this.track.material.opacity = 0.28 + Math.sin(t * 5) * 0.1;
    for (const f of this.flicker) f.light.intensity = instant ? f.base : f.base * (0.93 + Math.sin(t * 7 + f.seed) * 0.04 + Math.sin(t * 17 + f.seed * 3) * 0.03);
    if (!instant && this.windows) this.windows.offset.x = (this.windows.offset.x + dt * 0.028) % 1;
    if (!instant) for (const m of this.movers) { if (m.o.name === 'flame') m.o.scale.y = 0.85 + Math.sin(t * 13 + m.seed * 2) * 0.22; else if (m.o.name === 'tear') m.o.scale.set(1 + Math.sin(t * 2.1 + m.seed) * 0.09, 1 + Math.sin(t * 1.3 + m.seed) * 0.03, 1); else { m.o.position.y = m.y + Math.sin(t * 0.8 + m.seed) * 0.22; m.o.rotation.y = t * 0.12 + m.seed; } }
    this.fadeTalls(dt);
    if (this.bell?.swing) {
      const bell = this.bell;
      bell.swing = this.reduced ? 0 : Math.max(0, bell.swing - dt * 0.38 * Math.min(2, this.pace));
      bell.body.rotation.z = 0.72 * bell.swing * Math.sin((1 - bell.swing) * 4 * Math.PI);
    }
    this.effects.tick(dt * this.pace);
    this.renderer.render(this.world, this.camera);
  }

  /** The return trip gets first choice of space on a crowded edge. */
  private point(u: Unit, arrows: Pt[], bounds: DOMRect) {
    const p = this.project(u.actor.root.position.clone().setY(0.8), bounds), i = this.insets;
    // The camera reserves room for a potential preview. Arrows need only clear panels already on screen.
    const left = i.left + 26, edge = bounds.width - i.right - 26;
    const bottom = bounds.height - Math.max(i.covered ?? i.bottom, i.sill ?? 0) - 26;
    const top = i.top + (bottom - i.top < 180 ? 26 : 62);
    // The desktop log covers only part of the right edge. Keep the camera clear
    // of this calculation so a new line in the log never pans the map.
    const limit = (y: number) => i.log && y + 26 > i.log.top && y - 26 < i.log.bottom ? i.log.left - 26 : edge;
    const y = Math.max(top, Math.min(bottom, p.y)), right = limit(y);
    const x = Math.max(left, Math.min(right, p.x)), away = Math.hypot(p.x - x, p.y - y) > 20;
    if (!away || !u.ring.visible || u.plate.classList.contains('gone')) {
      if (!u.pointer.hidden) u.pointer.hidden = true;
      return;
    }
    // Keep the full 44px tap area clear of neighboring arrows, even when enemies line up.
    const vertical = x === left || x === right;
    const slot = (row: number) => ({ x: x === left ? left : limit(row), y: row });
    const choices = [{ x, y }, ...arrows.flatMap(a => vertical ? [slot(a.y - 45), slot(a.y + 45)] : [{ x: a.x - 45, y }, { x: a.x + 45, y }])];
    // Equal slots can differ by a floating-point rounding error as the camera settles.
    // Rank at the same precision as the rendered transform so ties keep insertion order.
    const distance = (q: Pt) => Math.round((Math.abs(q.x - x) + Math.abs(q.y - y)) * 10);
    const at = choices.sort((a, b) => distance(a) - distance(b)).find(q =>
      q.x >= left && q.x <= limit(q.y) && q.y >= top && q.y <= bottom &&
      arrows.every(a => Math.abs(a.x - q.x) >= 44 || Math.abs(a.y - q.y) >= 44));
    const hidden = !at;
    if (u.pointer.hidden !== hidden) u.pointer.hidden = hidden;
    if (!at) return;
    arrows.push(at);
    u.pointer.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
    u.pointer.style.setProperty('--bearing', `${Math.atan2(p.y - at.y, p.x - at.x).toFixed(2)}rad`);
  }

  /** Anything tall that stands between the camera and a body goes glassy. */
  private fadeTalls(dt: number) {
    for (const p of this.talls) {
      const hiding = [...this.units.values()].some((u) => { const dx = p.x - u.actor.root.position.x, dz = p.z - u.actor.root.position.z, along = (dx + dz) * Math.SQRT1_2, across = Math.abs(dx - dz) * Math.SQRT1_2; return along > 0.2 && along < p.reach && across < p.wide; });
      const want = hiding && p !== this.featured ? 0.28 : 1;
      if (Math.abs(p.opacity - want) < 0.01) continue;
      p.opacity += (want - p.opacity) * Math.min(1, dt * 8);
      for (const m of p.materials) { m.opacity = p.opacity; m.depthWrite = p.opacity > 0.6; }
    }
  }

}

/** Milliseconds between frames while the player is thinking. Phones get hot otherwise. */
const IDLE_FRAME = 1000 / 31;
const PITCH = 0.66;
const CAMERA_OFFSET = new THREE.Vector3(Math.cos(PITCH) * Math.SQRT1_2, Math.sin(PITCH), Math.cos(PITCH) * Math.SQRT1_2).multiplyScalar(90);

let halo: THREE.Texture | undefined;
const pools = (map: THREE.Texture) => {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(UNIT * 1.2, UNIT * 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), SLICK_MOST);
  mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 1;
  return mesh;
};
/** A shiny spill. Neither kind looks like a square to move to. */
function puddleTexture(middle: string, body: string, edge: string, shine: string) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, pool = g.createRadialGradient(64, 64, 10, 64, 64, 62);
  pool.addColorStop(0, middle); pool.addColorStop(0.78, body); pool.addColorStop(0.9, edge); pool.addColorStop(1, `${edge.slice(0, 7)}00`);
  g.fillStyle = pool; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = shine; g.lineWidth = 4; g.lineCap = 'round';
  for (const [x, y, r] of [[52, 58, 26], [78, 80, 18]] as const) { g.beginPath(); g.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.55); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function haloTexture() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#ffff'); grad.addColorStop(0.3, '#fff6'); grad.addColorStop(1, '#fff0');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
}
