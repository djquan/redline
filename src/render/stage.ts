import { glassCord } from './glass-cord';
import { queensHem } from './queens-hem';
import { workCar } from '../story/work-car';
import { classDesks } from './school';
import { schoolRoll, showProof } from './proof';
import { permissionSlip } from './permission';
import { inHand, postalScale } from './postage';
import { cushion } from './lending-library';
import { paperBird } from './paper-birds';
import { whalePage } from './pearl';
import { CastSign, signCenters } from './class-magic';
import { post } from './sixpence';
import { cyl, glow } from './solids';
import { type Cab, dressCars, lendCarriage, seatDrivers, takingTheStrain } from './school-train';
import { caseMail, pocketFares, rollingRoad, transferSlip } from './depot';
import { RAIL_START, RAIL_END } from '../rules/trolley';
import { separateCopies } from './carbon';
import { compareForms, schoolThings, toothReceipt, underFlap } from './school-bag';
import { marketLift, matchingFives, schoolBag } from './market-lift';
import { flowersCase } from './flowers-case';
import { insoles, recordSleeve, shiftRack, timeCard } from './mornings';
import { lastPages } from './truck-book';
import { homeGlass, cakeNote } from './home-service';
import { otherPlatform } from './other-platform';
import { pilotBoat, tallyLights } from './pilot-boat';
import { outfielder, partyBreeze, toss } from './ball-field';
import { eveningService, porchlight, supperShelf } from './market';
import { littleField, lunchBag, seedPrint } from './barley';
import { rollBook } from './night-class';
import { followBell, hillLanding, lifeline, saucer } from './saucer';
import { lostMinutes } from './grandfather';
import { shedPlates } from './mudhook';
import { birthBook } from './common-green';
import { millCloth, millPurse } from './mill-bank';
import { millRace } from './low-fell';
import { luggageLock, trainKeepsake } from './luggage';
import { driversRule, fileCard, parcelTag, wetSign } from './file-room';
import { crackWheel, drivePress, inkGate } from './composing';
import { driversPin, shoePrint } from './chalk-railway';
import { winners } from './recess';
import { laundry, nameTape, signedStone } from './wash';
import { returnAddress } from './air-mail';
import { openDrawing, foxDrawer } from './fox-drawer';
import { thursdayPaper } from './thursday';
import { reversePhoto } from './instant';
import { spillways } from './spillways';
import { photoFloor, recordedFloor } from './playback';
import { longDistance } from './long-distance';
import { lockPath, signalBox } from './signal-box';
import { firstStation } from './first-station';
import { viaduct } from './mile-zero';
import { highRoad, highCoach, rollCoachWheels, trolleyTrack, brakeDrive } from './high-road';
import { welcomeBoard } from './welcome';
import { clockRoom } from './clock-room';
import { serviceBridge, leaveTrain } from './service-bridge';
import { SEAT_COUNT_SECONDS } from '../audio/knocks';
import { streetBrake } from './street-brake';
import { bellRooms, roadCut } from './plover';
import { blueHouse, chalkRoad, postAtSlate, turnSlate } from './blue-house';
import * as THREE from 'three';
import { sneaker } from './last-car';
import type { Stamp, Stamps } from '../rules/stamps';
import { brassPress } from './press';
import type { Attack, Creature } from '../rules/creature';
import type { Encounter, Maneuver } from '../rules/encounter';
import type { Degree } from '../rules/core';
import { impact } from './shields';
import { readyShot } from './stunts';
import { CAMERA_OFFSET, PITCH } from './projection';
import { liveCables } from './cables';
import { burningOil } from './spellfield';
import { spill } from './spills';
import { expressWarning } from './express';
import { type Pt, same } from '../rules/grid';
import type { Look } from '../rules/look';
import { greenMove, stormDrains } from './six-fifteen';
import { lunchLine } from './lunch-line';
import { exchange, exchangeProps, flowersEntry } from './call-book';
import { suds } from './suds';
import { tideCourt } from './tidecourt';
import type { PloverMove, BagLocation, RoofMove, SudsMove, BlueMove, GreenMove, SupperShot, Bystander, StoryShot } from '../story/director';
import { type Placed, footprintOf, propDef } from '../world/props';
import type { Scene, TimeOfDay } from '../world/scenes';
import { arrangeMarkers, edgeButton, explorationFrame, tipReaches } from './markers';
import { CombatText } from './combat-text';
import { blackGlass, looseStone, savedSeat, stairwell, tollBell, watchRug } from './tollgate';
import { firstWages } from './first-wages';
import { watchInHand } from './watch';
import { readParcel } from './helping';
import { readTicket } from './one-way';
import { inspectFind, signalLamp, teaCart } from './platform-finds';
import { showPrint, type Closeup } from './closeup';
import { registerPaper } from './street-register';
import { inspectEvidence } from './window-clues';
import { inspectPane, lostWindow } from './watchlight';
import { scorecard } from './scorecard';
import { chocolateCoin, delaySlip, rescueTicket, returnedFind } from './receipt';
import { inspectMail, paySlip } from './nell';
import { firstSnow } from './first-snow';
import { phoneInHand } from './phone';
import { atGate, type GateBeat } from './farewell';
import { emptySeat, reflection } from './reflection';
import { departure, driverShot, retirementCard, type Shift } from './last-shift';
import { markedSeat, openReward, pencilCase } from './autograph';
import type { Keepsake, Sitter } from './milo';
import { treasure } from './treasure';
import { lapBook, lectureDesk, rainWindows } from './lecture';
import { borrowedPencil, innWindow, kettleNotice, lastOrders, nightGlass } from './kettle';
import { woodland } from './woodland';
import { issueTicket } from './moon-ticket';
import { moonlight } from './moonlight';
import { nightPost } from './post';
import { cardCloth, kettlePatrons } from './patrons';
import { steamRibbon } from './steam';
import { carriageDraft, claimSlip, cryptDoors, markRegister } from './crypt';
import { bedroll, cookFire, ivy } from './thornwood';
import { BOAT_BENCH } from '../world/ferry';
import { nightFerry, paperBoat } from './ferry';
import { dogLead, redCollar } from './beasts';
import { taxiRadio } from './studio';
import { torchlight } from './bridge';
import { court } from './coronation';
import { reservedSeat } from './carriage';
import { braceDoors, cutPower, relieveDriver, takeSeats } from './passengers';
import { atTheFord, frostPine, rockCreek } from './creek';
import { river } from './rivers';
import { nationalMall } from './mall';
import { fadingSteps, mistedGlass, wetTrail } from './exchange';
import { platformLeak } from './leak';
import { platformLights, stairPosition } from './station';
import { stationSteps } from './station-steps';
import { byTheFire } from './camp-acting';
import { performanceFor } from './acting';
import type { Performance } from './performance';
import { morningGifts } from './gifts';
import { carryMotion, townHall } from './town-hall';
import { purchaseOrder } from './half-house';
import { clubMenu, supperBill } from './club';
import { threshold } from './threshold';
import { porchlightPacket } from './seed-library';
import { adasLunch, fourFares, paidFare, streetMap } from './fares';
import { nightRegister } from './night-register';
import { marketBoard } from './market-board';
import { notifyCars } from './stop-order';
import { flagmanPrint } from './flagman';
import { lastDrop, elevenSneezes } from './late-plates';
import { setBreakfast, cupInHand, passingTrain, wedgeInHand } from './bell-cup';
import { answerMila } from './car-thirty';
import { lunchTray, plateAddress, pressLocks, typeCase } from './type-case';
import { apprentices, filedLabel, printersMouse, setNotice } from './pica';
import { carolsKitchen } from './kitchen-photo';
import { guestList } from './supper-list';
import { charcoalDrawing, drawingTogether, supperChairs } from './charcoal';
import { bellRecording } from './bell-recording';
import { callerSlip, twoLines } from './two-lines';
import { cleaningBill, gloveExchange } from './six-fingers';
import { copyingPen, pinnedFish } from './first-catch';
import { twoLeft } from './two-left';
import { clinicCases } from './clinic';
import { snailBoard } from './snail-siding';
import { earlySunday } from './early-sunday';
import { paperBridge } from './paper-bridge';
import { hillMap } from './hill-map';
import { stationPrint } from './station-print';
import { clockwork } from './glass';
import { orchardDoor } from './orchard';
import { daybreak } from './dawn';
import type { CampDetail } from '../world/camp';
import { cabDetails, campKitchen, sockBoard, fillCookware, markTrunk, siding } from './siding';
import { curbSeat, droppedPermit, policeCar, roofRack } from './georgetown';
import { longbow } from './gear';
import { Actor, wardrobeOf } from './actor';
import { loadModel, release } from './assets';
import { Effects, cellCenter } from './fx';
import type { LightOrb } from '../rules/light';
import type { Signal } from '../rules/signals';
import { capstan, lantern, recordMarker, relayMarkers, winchFloor } from './signals';
import { UNIT, buildGround } from './ground';
import { buildLandmark, departureBoard, wallRun } from './landmarks';

interface Mood { sky: string; fog: string; hemi: [string, string, number]; sun: [string, number, [number, number, number]]; lamps: number; exposure: number }
const OUTDOOR: Record<TimeOfDay, Mood> = {
  day: { sky: '#8fa9b8', fog: '#8fa9b8', hemi: ['#dcecf5', '#6b6a4e', 1.5], sun: ['#fff0d6', 3.1, [-14, 26, 10]], lamps: 0, exposure: 1 },
  dusk: { sky: '#3d3347', fog: '#4a3a4a', hemi: ['#c4aed8', '#7a5a4c', 2], sun: ['#ffab6c', 3.4, [-24, 13, 12]], lamps: 22, exposure: 1.05 },
  night: { sky: '#0d131f', fog: '#0d131f', hemi: ['#8ba6d8', '#3a4358', 1.7], sun: ['#a8c2f2', 1.7, [12, 24, -4]], lamps: 46, exposure: 1.15 },
};
// Low October sun from the open side of the playground, under the cap brims.
const SCHOOLYARD: Mood = { ...OUTDOOR.day, hemi: ['#fff4ed', '#bea3a2', 1.85], sun: ['#ffedd2', 2.87, [15, 14, 19]] };
const INDOOR: Record<string, Mood> = {
  exchange: { sky: '#1a1528', fog: '#100b2e', hemi: ['#e1d0ff', '#693345', 1.64], sun: ['#ceb3fc', 1.61, [9, 18, 12]], lamps: 28, exposure: 1.08 },
  composing: { sky: '#191a25', fog: '#242845', hemi: ['#dcdffd', '#805545', 1.49], sun: ['#ffeabb', 2.12, [11, 17, 12]], lamps: 33, exposure: 1.08 },
  distance: { sky: '#121328', fog: '#271831', hemi: ['#f9f1ff', '#695693', 1.49], sun: ['#ffd9ab', 1.78, [-16, 21, 13]], lamps: 37, exposure: 1.08 },
  lock: { sky: '#081929', fog: '#0b3440', hemi: ['#d6fffa', '#8d779e', 1.33], sun: ['#a7e2ff', 1.74, [14, 22, 8]], lamps: 39, exposure: 1.09 },
  first: { sky: '#19172c', fog: '#532c42', hemi: ['#fff5e5', '#8976a9', 1.58], sun: ['#ffe1ab', 2.12, [7, 15, 9]], lamps: 24, exposure: 1.04 },
  bakery: { sky: '#20162f', fog: '#423743', hemi: ['#f8dcbf', '#7f524e', 1.46], sun: ['#ffddaf', 1.53, [-9, 15, -10]], lamps: 35, exposure: 1.09 },
  library: { sky: '#181333', fog: '#28213f', hemi: ['#c7d7ff', '#966c83', 1.21], sun: ['#c0daff', 1.28, [-6, 15, -10]], lamps: 38, exposure: 1.08 },
  school: { sky: '#191122', fog: '#37243a', hemi: ['#fff9ec', '#b07365', 1.69], sun: ['#ffebbb', 2.42, [-11, 18, -12]], lamps: 25, exposure: 1.07 },
  depot: { sky: '#141420', fog: '#10202c', hemi: ['#c2eafa', '#77464a', 1.52], sun: ['#d0efff', 1.84, [8, 13, 16]], lamps: 34, exposure: 1.09 },
  laundry: { sky: '#051423', fog: '#12383e', hemi: ['#bbe7ef', '#68958c', 1.9], sun: ['#d9f8fc', 2.14, [10, 17, 12]], lamps: 28, exposure: 1.06 },
  loft: { sky: '#15152c', fog: '#292542', hemi: ['#d0d5ff', '#75587b', 1.14], sun: ['#ffddaa', 1.56, [6, 15, 9]], lamps: 39, exposure: 1.03 },
  kitchen: { sky: '#180f16', fog: '#2d1b19', hemi: ['#fff4e1', '#976551', 1.65], sun: ['#ffd59a', 2.2, [-14, 15, -10]], lamps: 25, exposure: 1.1 },
  kiln: { sky: '#28100e', fog: '#341818', hemi: ['#d5ac92', '#782b22', 1.35], sun: ['#ffe0a3', 1.36, [10, 21, 8]], lamps: 34, exposure: 1.12 },
  annuity: { sky: '#0f1223', fog: '#242641', hemi: ['#dbe5ff', '#72524b', 1.7], sun: ['#feefe2', 1.9, [-12, 24, 8]], lamps: 39, exposure: 1.08 },
  tavern: { sky: '#120c09', fog: '#120c09', hemi: ['#e5defb', '#724333', 1.27], sun: ['#e5deff', 1.06, [8, 24, 14]], lamps: 34, exposure: 1.1 },
  hall: { sky: '#120a0a', fog: '#120a0a', hemi: ['#ffe6c4', '#5c3a34', 1.45], sun: ['#ffd9a0', 1.3, [8, 24, 14]], lamps: 34, exposure: 1.1 },
  studio: { sky: '#100d1c', fog: '#191025', hemi: ['#e1d0ff', '#64352c', 1.5], sun: ['#cde4ff', 1.15, [14, 22, 11]], lamps: 38, exposure: 1.15 },
  window: { sky: '#0a1118', fog: '#0e1c21', hemi: ['#c0e6e6', '#655140', 1.35], sun: ['#cde9ff', 1.15, [12, 24, 11]], lamps: 38, exposure: 1.12 },
  lecture: { sky: '#0c0d14', fog: '#0c0d14', hemi: ['#c9cfe8', '#4c3b33', 1.35], sun: ['#aebfe8', 0.9, [8, 24, 14]], lamps: 34, exposure: 1.12 },
  crypt: { sky: '#07090d', fog: '#07090d', hemi: ['#a3b6dc', '#363d50', 1.5], sun: ['#8fa8d8', 0.75, [8, 24, 12]], lamps: 40, exposure: 1.2 },
  metro: { sky: '#090a13', fog: '#090a13', hemi: ['#d8ddff', '#564654', 1.42], sun: ['#fbecd9', 1.12, [7, 26, 16]], lamps: 37, exposure: 1.08 },
};
const RIFT: Mood = { sky: '#120a1e', fog: '#1a0f2a', hemi: ['#bba6ec', '#453560', 1.8], sun: ['#b9a0ff', 1.3, [-10, 24, 14]], lamps: 46, exposure: 1.15 };

export type Tint = 'move' | 'far' | 'reach' | 'danger' | 'aid' | 'path' | 'hover';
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

interface Unit { name: string; actor: Actor; figure?: boolean; ring: THREE.Mesh; proxy: THREE.Mesh; plate: HTMLElement; fill: HTMLElement; pointer: HTMLElement; range: (feet?: number) => void; space: number; side: 'party' | 'foe' }
interface Tall { object: THREE.Object3D; materials: THREE.Material[]; x: number; z: number; reach: number; wide: number; opacity: number }

type Body = Pick<Creature, 'id' | 'name' | 'look' | 'pos' | 'size' | 'side' | 'hp' | 'maxHp' | 'attacks' | 'shield' | 'guest' | 'duty'> & { dead?: boolean };
export interface StageOptions { reduceMotion?: boolean; quality: 'high' | 'low'; pace: number }
/** `sill` is how high a passing note reaches from the bottom. Arrows stay above it, and the camera ignores it so nothing moves under a finger. */
export interface Insets { top: number; right: number; bottom: number; left: number; sill?: number; controls?: number; covered?: number; log?: Pick<DOMRect, 'left' | 'top' | 'bottom'> }
/** Where the player is pointing. `named` means they picked the unit by its portrait, so nothing else can be meant. */
export interface Aimed { cell: Pt | null; unit: string | null; x: number; y: number; touch: boolean; named?: boolean }

/** Owns the canvas: camera, lights, props, bodies, highlights. Knows nothing about rules or turns. */
export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly overlay = document.createElement('div');
  private readonly outcomes = new CombatText();
  readonly effects = new Effects(() => this.reduced);
  readonly units = new Map<string, Unit>();
  // Record fittings before loading the models. A companion can enter the
  // same scene first as a visitor, and later as a member of the party.
  private readonly outfits = new Map<string, { finds: readonly string[]; stamps?: Stamps }>();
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
  private leash?: ReturnType<typeof dogLead>;
  private mail?: ReturnType<typeof nightPost>;
  private patrons?: ReturnType<typeof kettlePatrons>;
  private woods?: ReturnType<typeof woodland>;
  private dust?: ReturnType<typeof moonlight>;
  private steam?: ReturnType<typeof steamRibbon>;
  private rain?: THREE.Texture;
  private ford?: ReturnType<typeof atTheFord>;
  private river?: ReturnType<typeof river>;
  private mall?: ReturnType<typeof nationalMall>;
  private mist?: ReturnType<typeof mistedGlass>;
  private leak?: ReturnType<typeof platformLeak>;
  private alertLights?: ReturnType<typeof platformLights>;
  private camp?: ReturnType<typeof siding>;
  private leaveLog?: () => void;
  private performance?: Performance;
  private cutCamera = false;
  private rooftop?: ReturnType<typeof lunchLine>;
  private crank?: ReturnType<typeof brakeDrive>;
  private fourth?: ReturnType<typeof brakeDrive>;
  private bridge?: ReturnType<typeof serviceBridge>;
  private hatch?: ReturnType<typeof streetBrake>;
  private satchel?: ReturnType<typeof schoolBag>;
  private calls?: ReturnType<typeof exchange>;
  private washers?: ReturnType<typeof suds>;
  private locks?: ReturnType<typeof tideCourt>;
  private orchard?: ReturnType<typeof orchardDoor>;
  private dawn?: ReturnType<typeof daybreak>;
  private flicker: { light: THREE.PointLight; base: number; seed: number }[] = [];
  private movers: { o: THREE.Object3D; y: number; seed: number }[] = [];
  private waits: { left: number; done: () => void }[] = [];
  private readonly keys = new Set<string>();
  private readonly timer = new THREE.Timer();
  private chests: { at: Pt; body: THREE.Object3D; lid: THREE.Object3D }[] = [];
  private markers: { el: HTMLElement; at: THREE.Vector3; cell: Pt; bounds?: THREE.Box3 }[] = [];
  private overview?: string;
  private grid?: THREE.LineSegments;
  private stopped = false;
  private drawn = 0;
  /** When the player last did something. */
  private touched = 0;
  private tremor = 0;
  private readonly water = spill('water');
  private readonly oil = spill('oil');
  private bell?: { body: THREE.Group; swing: number };
  private closeup?: Closeup;
  private street?: Awaited<ReturnType<typeof stationSteps>>;
  private readonly fires = new THREE.Group();
  private firelight?: ReturnType<typeof burningOil>;
  private barley?: ReturnType<typeof littleField>;
  private gate?: ReturnType<typeof inkGate>;
  private reflections?: THREE.Texture;
  private breeze?: ReturnType<typeof partyBreeze>;
  private terrapin?: { swim(t: number): void; light?(count: number): void; castOff?(actor: THREE.Group, fraction: number): void; readonly lit?: number };
  private brightTails?: (t: number) => void;
  private flood?: ReturnType<typeof millRace>;
  private printing?: ReturnType<typeof drivePress>;
  private longDistance?: ReturnType<typeof longDistance>;
  private glass?: ReturnType<typeof clockwork>;
  private rollers?: ReturnType<typeof rollingRoad>;
  private washing?: ReturnType<typeof laundry>;
  private crossing?: ReturnType<typeof nightFerry>;
  private readonly landing = landingSquare();
  private cable?: () => void;
  private records?: (dt: number, t: number, instant: boolean) => void;
  readonly recorded = recordedFloor();
  readonly photographs = photoFloor();
  private readonly orbs = new Map<LightOrb, THREE.Group>();
  private readonly signals = new THREE.Group();
  private cables?: ReturnType<typeof liveCables>;
  private readonly track = expressWarning();
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private generation = 0;

  constructor(private readonly host: HTMLElement, readonly options: StageOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: options.quality === 'high', powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(options.quality === 'high' ? Math.min(2, devicePixelRatio) : 0.75);
    this.renderer.shadowMap.enabled = options.quality === 'high';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.append(this.renderer.domElement, this.overlay);
    this.overlay.className = 'stage-overlay';
    this.world.add(this.set, this.effects.root, this.signals, this.recorded.root, this.photographs.root, this.track, this.landing);
    for (const t of Object.keys(TINTS) as Tint[]) {
      const [color, opacity] = TINTS[t];
      const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(UNIT * 0.93, UNIT * 0.93).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }), 600);
      mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2;
      this.cells.set(t, mesh); this.world.add(mesh);
    }
    this.world.add(this.water.surface, this.oil.surface, this.fires);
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
    const base = scene.world === 'rift' && scene.id !== 'creek' ? RIFT : OUTDOOR[scene.indoor ? 'night' : time];
    const mood = (scene.id === 'recess' || scene.id === 'birthday') && time === 'day' ? SCHOOLYARD : scene.indoor ? INDOOR[scene.id] ?? base : base;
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
    if (scene.id === 'composing') {
      this.gate = inkGate();
      this.set.add(this.gate.gate);
    }
    if (scene.id === 'recess') this.set.add(winners());
    if (scene.id === 'distance') {
      this.longDistance = longDistance();
      this.set.add(this.longDistance.root);
    }
    if (scene.id === 'lock') this.set.add(signalBox());
    if (scene.id === 'first') this.set.add(firstStation());
    if (scene.id === 'zero') this.set.add(viaduct(scene.map));
    if (scene.id === 'roofs') this.set.add(highRoad());
    if (scene.id === 'loft') this.set.add(clockRoom());
    if (scene.id === 'kitchen') this.set.add(bellRooms(), welcomeBoard(false));
    if (scene.id === 'plover') this.set.add(roadCut(scene.map));
    if (scene.id === 'yard') {
      this.mail = nightPost();
      this.set.add(this.mail.root);
    }
    if (scene.id === 'bridge') this.set.add(torchlight());
    if (scene.id === 'hall') this.set.add(court());
    if (scene.id === 'lecture') {
      const windows = rainWindows();
      this.rain = windows.rain;
      this.set.add(windows.group, lectureDesk());
    }
    if (scene.id === 'ruin' || scene.id === 'creek' || scene.id === 'orchard') {
      this.woods = woodland(scene, time, UNIT);
      this.set.add(this.woods.group);
    }
    if (scene.id === 'creek') this.set.add(rockCreek());
    if (scene.id === 'bridge' || scene.id === 'creek') {
      this.river = river(scene.id === 'bridge');
      this.set.add(this.river.group);
    }
    if (scene.id === 'mall') {
      this.mall = nationalMall(time, CAMERA_OFFSET, mood.sky, haloTexture());
      this.set.add(this.mall.group);
    }
    if (scene.id === 'metro') {
      this.alertLights = platformLights(haloTexture());
      this.set.add(this.alertLights);
    }
    if (scene.id === 'siding') {
      this.camp = siding(scene);
      this.dawn = daybreak(this.world.background, sky, sun, this.flicker);
      this.set.add(this.camp.group);
    }
    if (scene.id === 'tavern') this.set.add(lastOrders(scene.props), cardCloth());
    this.drawGrid(scene);
    const bank = (p: Placed) => scene.id === 'laundry' && p.prop === 'washer' && !p.tint && !p.scale;
    const pupilDesk = (p: Placed) => scene.id === 'school' && p.prop === 'desk-pair' && !p.turn && !p.tint && !p.scale;
    if (scene.id === 'school') this.set.add(classDesks(scene.props.filter(pupilDesk)));
    const placed = [...scene.props.filter(p => !bank(p) && !pupilDesk(p)).map((p) => ({ p, back: false })), ...(scene.backdrop ?? []).map((p) => ({ p, back: true }))];
    const booth = scene.id === 'exchange' ? exchangeProps() : undefined;
    const built = await Promise.all([...placed.map(async ({ p, back }) => ({ p, back, o: await this.build(p, booth?.(p)) })), ...(scene.walls ? [this.walls(scene)] : [])]);
    if (mine !== this.generation) return false;
    const motors = scene.id === 'runout' ? new THREE.Group() : undefined;
    if (motors) { motors.name = 'school-train'; this.set.add(motors); }
    for (const b of built) {
      if (b instanceof THREE.Group) { this.set.add(b); continue; }
      if (motors && b.p.prop === 'motor-car') motors.add(b.o);
      else if (this.camp && b.back) this.camp.pines.add(b.o);
      else this.set.add(b.o);
      if (b.p.prop === 'glass-clock') this.glass = clockwork(b.o);
      if (scene.id === 'kiln' && b.p.prop === 'drawers' && b.p.x === 19) b.o.add(shiftRack());
      if (b.p.prop === 'school-car') this.rollers = rollingRoad(b.o);
      if (scene.id === 'depot' && b.p.prop === 'switchboard') b.o.name = 'depot-exchange';
      if (scene.id === 'studio' && b.p.prop === 'parcel') b.o.name = 'dispatch-case';
      if (scene.id === 'market' && b.p.prop === 'streetlight' && b.p.x === 17) b.o.name = 'market-foreground-lamp';
      if (scene.id === 'market' && b.p.prop === 'suitcase' && b.p.y === 4) b.o.name = 'arrival-case';
      if (scene.id === 'market' && (b.p.prop === 'pylon' || b.p.prop === 'keg')) b.o.name = 'clear-for-lift';
      if (scene.id === 'creek' && b.p.y < 7 && b.p.prop.startsWith('pine')) frostPine(b.o);
      if (b.p.prop === 'ghost-tower') {
        const body = b.o.getObjectByName('thornwood-bell');
        if (body instanceof THREE.Group) this.bell = { body, swing: 0 };
      }
      if (scene.id === 'carriage' && b.p.prop === 'velvet-seat' && b.p.x === 5) {
        const seat = reservedSeat();
        b.o.add(seat);
        this.steam = steamRibbon(seat, 'coffee-steam', -1.78, 1.63, 0.38);
      }
      if (scene.id === 'tavern') {
        if (b.p.prop === 'hearth') this.steam = steamRibbon(b.o, 'kettle-steam', 0.9, 1.56, -0.56);
        if (b.p.prop === 'rug') b.o.add(watchRug());
        if (b.p.prop === 'chair' && b.p.x === 8) b.o.add(savedSeat());
      }
      if (scene.id === 'ruin') {
        if (b.p.prop === 'box') b.o.add(bedroll());
        if (b.p.prop === 'skull-post') {
          const pot = cookFire();
          b.o.add(pot);
          this.steam = steamRibbon(pot, 'cousins-steam', 0.04, 1.09, 0);
        }
        if (b.p.prop === 'wall-window' || b.p.prop === 'wall-cracked') b.o.add(ivy(b.p.prop === 'wall-window'));
      }
      if (scene.id === 'ruin' && b.p.prop === 'arch') {
        this.bell = { body: tollBell(), swing: 0 };
        b.o.add(this.bell.body, looseStone());
        const stairs = stairwell();
        stairs.position.copy(b.o.position);
        this.set.add(stairs);
      }
      if (scene.id === 'metro' && b.p.prop === 'pylon' && !b.p.variant && b.p.x === 5 && b.p.y === 6) {
        this.leak = platformLeak(b.o);
        this.set.add(this.leak.group);
      }
      if (scene.id === 'metro' && b.p.prop === 'granite-bench' && b.p.x === 14) b.o.name = 'milo-bench';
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
      if (b.p.prop === 'letterpress') this.printing = drivePress(b.o);
      if (this.camp && b.p.prop === 'brazier') this.steam = campKitchen(b.o);
      if (scene.id === 'georgetown' && b.p.prop === 'bollard' && b.p.x === 14) b.o.name = 'm-street-post';
      if (scene.id === 'georgetown' && b.p.prop === 'wagon') {
        const bags = roofRack();
        bags.position.copy(b.o.position);
        bags.rotation.copy(b.o.rotation);
        this.set.add(bags);
      }
      if (scene.id === 'georgetown' && b.p.prop === 'park-bench') {
        const roll = bedroll();
        roll.position.copy(b.o.position); roll.position.y += 0.5;
        this.set.add(roll);
      }
      if (scene.id === 'georgetown' && b.p.prop === 'police') {
        const passenger = policeCar();
        passenger.position.copy(b.o.position);
        this.set.add(passenger, droppedPermit());
      }
      if (scene.id === 'siding' && b.p.prop === 'taxi') {
        const cab = cabDetails();
        cab.position.copy(b.o.position);
        const radio = taxiRadio();
        radio.position.add(b.o.position);
        this.set.add(cab, radio);
      }
      if (b.p.prop === 'chest' || b.p.prop === 'chest-gold' || b.p.prop === 'bell-trunk') {
        if (scene.id === 'crypt' && b.p.prop === 'chest') b.o.add(claimSlip());
        const lid = b.o.getObjectByName(b.p.prop === 'chest-gold' ? 'chest_gold_lid' : 'chest_lid');
        if (lid) this.chests.push({ at: { x: b.p.x, y: b.p.y }, body: b.o, lid });
      }
      const view = b.o.getObjectByName('city-lights');
      if (view instanceof THREE.Mesh && view.material instanceof THREE.MeshBasicMaterial) this.windows = view.material.map;
      // The exchange board backs onto the wall. Fading the wide cabinet leaves its jacks floating.
      const wallBoard = scene.id === 'exchange' && b.p.prop === 'switchboard';
      if (propDef(b.p.prop).tall && !b.back && !wallBoard) this.makeTall(b.o);
    }
    if (scene.id === 'birthday') this.breeze = partyBreeze(this.set);
    if (scene.id === 'saucer') this.terrapin = saucer(this.set);
    if (scene.id === 'lowfell') this.flood = millRace(this.set, scene.map);
    if (scene.id === 'roofs') {
      this.rooftop = lunchLine(this.set);
      this.crank = brakeDrive(this.set, cellCenter({ x: 7, y: 7 }), 'west-crank');
    }
    if (scene.id === 'exchange') this.calls = exchange(this.set);
    if (scene.id === 'laundry') this.washers = suds(this.set, time === 'night', scene.props.filter(bank));
    if (scene.id === 'tidecourt') this.locks = tideCourt(this.set);
    if (scene.id === 'tavern') this.dust = moonlight(this.set);
    this.set.traverse(o => {
      if (o.name === 'water' && o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && o.material.map) this.reflections = o.material.map;
      if (o.name === 'floating' || o.name === 'flame' || o.name === 'tear') {
        this.movers.push({ o, y: o.position.y, seed: this.movers.length });
      }
    });
    this.zoom = this.rested = this.restZoom(); this.zoomTo = null;
    this.resize();
    this.look({ x: this.bounds.w / 2, y: this.bounds.h / 2 }, true);
    return true;
  }

  private pull?: ReturnType<typeof braceDoors>;
  private windows: THREE.Texture | null = null;

  private async build(p: Placed, prefab?: THREE.Object3D): Promise<THREE.Object3D> {
    const def = propDef(p.prop), [w, h] = footprintOf(p);
    const o = prefab ?? (def.model ? await loadModel(def.model) : buildLandmark(def.build!, p.variant ?? (p.prop === 'pylon' ? 0 : p.x)));
    o.scale.setScalar((def.scale ?? 1) * (p.scale ?? 1));
    o.rotation.y = -(p.turn ?? 0) * (Math.PI / 2);
    o.position.set((p.x + w / 2) * UNIT, def.lift ?? 0, (p.y + h / 2) * UNIT);
    if (p.tint) o.traverse((m) => { if (m instanceof THREE.Mesh) { m.material = (m.material as THREE.MeshStandardMaterial).clone(); m.material.color.lerp(new THREE.Color(p.tint), 0.75); } });
    return o;
  }

  private async walls(scene: Scene): Promise<THREE.Group> {
    const g = new THREE.Group(), kinds = scene.walls === 'plaster' ? ['wall', 'wall_archedwindow_open', 'wall_shelves', 'wall'] : ['wall', 'wall_cracked', 'wall', 'wall_arched'];
    const banners = scene.walls === 'plaster' ? ['banner_red', 'banner_green'] : ['banner_blue', 'banner_patternA_red'];
    const panes = scene.id === 'tavern' ? nightGlass(false) : null;
    let i = 0;
    for (const [length, horizontal] of [[this.bounds.w, true], [this.bounds.h, false]] as const) for (const at of wallRun(length, horizontal)) {
      const kind = scene.id === 'lecture' && horizontal ? 'wall' : kinds[i % kinds.length];
      const wall = scene.id === 'crypt' && horizontal && at.x === this.bounds.w * UNIT / 2
        ? cryptDoors() : await loadModel(`dungeon/${kind}`);
      wall.position.set(at.x, 0, at.z); wall.rotation.y = at.turn; g.add(wall);
      if (panes && kind === 'wall_archedwindow_open') {
        wall.add(innWindow(horizontal && i === 9 ? nightGlass(true) : panes));
      }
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
  showLights(lights: readonly LightOrb[]) {
    for (const [orb, group] of this.orbs) if (!lights.includes(orb)) {
      group.removeFromParent();
      release(group);
      this.orbs.delete(orb);
    }
    for (const orb of lights) {
      const actor = orb.carrier && this.units.get(orb.carrier.id)?.actor;
      const parent = actor?.root ?? this.world;
      let group = this.orbs.get(orb);
      if (!group) {
        group = lightOrb();
        this.orbs.set(orb, group);
      }
      if (group.parent !== parent) parent.add(group);
      if (actor) group.position.copy(LIGHT_OFFSET);
      else group.position.copy(cellCenter(orb.carrier?.pos ?? orb.at));
    }
  }

  async moveLight(owner: string, slot: number, to?: Pt, carrier?: string) {
    if (this.reduced) return;
    for (const [orb, group] of this.orbs) if (orb.owner === owner && orb.slot === slot) {
      if (!to) return this.transition(true, 0.18, t => group.scale.setScalar(1 - t));
      this.world.attach(group);
      const start = group.position.clone(), end = cellCenter(to);
      if (carrier) end.add(LIGHT_OFFSET);
      return this.transition(true, 0.25 + start.distanceTo(end) * 0.012, t => group.position.lerpVectors(start, end, t));
    }
  }

  pointsAtLight(orb: LightOrb, at: Aimed) {
    const core = this.orbs.get(orb)?.getObjectByName('light-core');
    if (!core) return false;
    const p = this.project(core.getWorldPosition(new THREE.Vector3()));
    return Math.hypot(p.x - at.x, p.y - at.y) <= (at.touch ? 14 : 10);
  }

  /** The grid and health bars belong to fights. */
  tactical(on: boolean) {
    const blind = this.set.getObjectByName('telephone-blind');
    if (blind) blind.visible = on;
    if (this.grid) this.grid.visible = on;
    if (!on) {
      this.clearCombatText();
      this.showLights([]);
      this.photographs.show([]);
      this.track.visible = false;
      for (const unit of this.units.values()) {
        unit.actor.defend(false, false);
        unit.actor.mark([]);
      }
    }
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

  boardTrain(crew: Cab[]) {
    const train = this.set.getObjectByName('school-train');
    if (train) seatDrivers(train, crew);
  }

  /** One car length past the board, then cut to the valley. */
  async schoolRun(moving: boolean, animate: boolean) {
    const cars = this.set.getObjectByName('school-train');
    if (!cars) return;
    const length = propDef('motor-car').foot[0] * UNIT;
    const lean = takingTheStrain(cars);
    await this.transition(animate, 2.1, t => {
      cars.position.x = moving ? length * t * t : 0;
      lean(moving ? t : 0);
    });
  }

  async sealGate(closed: boolean, animate: boolean) {
    const gate = this.set.getObjectByName('lock-gate');
    if (!gate) return;
    const from = gate.position.y, to = closed ? 0 : -4.5;
    await this.transition(animate, 1.72, t => { gate.position.y = from + (to - from) * t; });
  }

  async openSix(open: boolean, animate: boolean) {
    const hinge = this.set.getObjectByName('first-hinge');
    if (!hinge) return;
    const cat = this.set.getObjectByName('six-cat');
    const from = hinge.rotation.y, to = open ? -1.32 : 0;
    await this.transition(animate, 1.2, t => {
      hinge.rotation.y = from + (to - from) * t;
      if (!cat) return;
      const leap = Math.min(1, -hinge.rotation.y / 0.87);
      cat.position.z = -0.17 + leap * 1.24;
      cat.position.x = hinge.position.x + 0.94 + leap * 0.83;
      cat.position.y = 0.11 + Math.sin(leap * Math.PI) * 0.29;
      cat.rotation.y = 0.63 - leap * 0.29;
      cat.scale.setScalar(0.56 + 0.39 * leap);
    });
  }

  /** One at a time, with room for Anchovy to slip back in ahead of them. */
  async throughNumberSix() {
    const hinge = this.set.getObjectByName('first-hinge');
    if (!hinge || this.reduced) return;
    const cat = this.set.getObjectByName('six-cat');
    const threshold = new THREE.Vector3(hinge.position.x + 1.14, 0, 0.61);
    const riders = ['driver', 'ada', 'niles', 'sylvie'].map((id, i) => {
      const actor = this.units.get('extra-' + id)?.actor;
      if (!actor) return;
      const from = actor.root.position.clone();
      const approach = from.distanceTo(threshold);
      // Stagger arrivals at the door, even for the two adults farther back.
      const duration = (approach + 1.76) / 3.27;
      return { actor, from, start: 1.99 + i * 0.74 - duration, approach, moving: false };
    });
    await this.transition(true, 4.63, t => {
      const seconds = t * 4.63;
      if (cat) {
        const p = Math.min(1, seconds / 0.94);
        cat.position.set(threshold.x + (1 - p) * 0.63, 0.11 + 0.17 * Math.sin(p * Math.PI), 1.07 - 2.04 * p);
        cat.rotation.y = -2.8;
      }
      for (const ride of riders) {
        if (!ride || seconds <= ride.start) continue;
        const { actor, from, approach } = ride;
        if (!ride.moving) { actor.stroll(); ride.moving = true; }
        const distance = (seconds - ride.start) * 3.27;
        if (distance < approach) {
          actor.face(threshold.x, threshold.z);
          actor.root.position.lerpVectors(from, threshold, distance / approach);
        } else {
          actor.face(threshold.x, -2);
          actor.root.position.copy(threshold);
          actor.root.position.z -= distance - approach;
        }
      }
    });
  }

  async pitchRing(name: string, animate: boolean) {
    const flight = toss(this.set, name);
    if (!flight) return;
    const shot = animate ? this.perform({ birthday: 'flight' }, 'you') : undefined;
    try { await this.transition(animate, 0.79, flight); }
    finally { shot?.dispose(); }
  }

  async firstMinute(passed: boolean, animate: boolean) {
    const minute = this.set.getObjectByName('school-minute'), seconds = this.set.getObjectByName('school-second');
    if (!minute || !seconds) return;
    const shot = animate && passed ? this.perform({ dismissal: 'clock' }, 'you') : undefined;
    try {
      await this.transition(animate && passed, 1.85, t => {
        const progress = passed ? t : 0;
        seconds.rotation.z = -2 * Math.PI * progress;
        minute.rotation.z = -(10 + progress) * Math.PI / 30;
      });
    } finally { shot?.dispose(); }
  }

  async lineClear(clear: boolean, animate: boolean) {
    const arm = this.set.getObjectByName('zero-arm');
    if (!arm) return;
    const from = arm.rotation.z, to = clear ? -1.02 : 0;
    await this.transition(animate, 0.67, t => {
      arm.rotation.z = from + (to - from) * t;
      arm.getObjectByName('zero-red')!.visible = arm.rotation.z > -0.6;
      arm.getObjectByName('zero-green')!.visible = arm.rotation.z <= -0.6;
    });
  }

  async millGate(open: boolean, animate: boolean) {
    const gate = this.set.getObjectByName('mill-gate');
    if (!gate) return;
    const from = gate.position.y, to = open ? 2.96 : 0;
    await this.transition(animate, 1.35, t => { gate.position.y = from + (to - from) * t; });
  }

  async trainDoors(open: boolean, animate: boolean, pair: 'train' | 'rescue' = 'train') {
    const left = this.set.getObjectByName(`${pair}-left`), right = this.set.getObjectByName(`${pair}-right`);
    if (!left || !right) return;
    const from = right.position.x, to = open ? 0.93 : 0;
    await this.transition(animate, 0.75, t => {
      right.position.x = from + (to - from) * t;
      left.position.x = -right.position.x;
    });
  }

  departures(destination: string, stops: string[] = []) {
    let post = this.set.getObjectByName('station-pylon');
    if (!post) {
      // After the standoff the waist-high post becomes a station. Keep the street clear in combat.
      const curb = this.set.getObjectByName('m-street-post');
      if (!curb) return;
      post = buildLandmark('pylon', 1);
      post.position.copy(curb.position);
      curb.visible = false;
      this.set.add(post);
    }
    const old = post.getObjectByName('departures');
    if (old) { release(old); post.remove(old); }
    post.add(departureBoard(destination, stops));
  }

  showSignals(lamps: readonly Signal[], scene?: Pick<Encounter, 'winch' | 'pulls' | 'relay' | 'belt' | 'trolley' | 'round'>) {
    const { winch = [], pulls = 0, relay, belt } = scene ?? {};
    const sleeves = belt?.records.map(({ id, at }) => ({
      ...recordMarker(id), to: cellCenter(at), from: this.signals.getObjectByName('record-' + id)?.position.clone(),
    }));
    this.records = undefined;
    this.cable = undefined;
    if (this.signals.children.length) { release(this.signals); this.signals.clear(); }
    if (scene?.trolley) {
      const cart = scene.trolley, track = trolleyTrack(cart.pushes, cart.ready(scene));
      track.position.copy(cellCenter(cart.start));
      track.position.x += UNIT / 2;
      this.signals.add(track);
    }
    if (sleeves?.length) {
      for (const { marker, to } of sleeves) {
        marker.position.copy(to);
        this.signals.add(marker);
      }
      let elapsed = 0;
      this.records = (dt, t, instant) => {
        elapsed = instant ? 1 : Math.min(1, elapsed + dt * 1.75);
        for (const { marker, vinyl, disk, from, to } of sleeves) {
          if (from) marker.position.lerpVectors(from, to, elapsed * elapsed * (3 - 2 * elapsed));
          vinyl.position.y = 1.12 + (instant ? 0 : 0.09 * Math.sin(t * 3));
          disk.rotation.y = instant ? 0 : t * 1.5;
        }
      };
    }
    if (relay) this.cable = relayMarkers(this.signals, relay, id => this.units.get(id)?.actor.root.position);
    for (const lamp of lamps) this.signals.add(lantern(lamp));
    for (const at of winch) this.signals.add(winchFloor(at, pulls));
    if (winch.length === 4) this.signals.add(capstan(winch[0]!, pulls));
  }

  private clear() {
    this.effects.clear();
    this.windows = null;
    this.pull = undefined;
    this.mail = undefined;
    this.patrons = undefined;
    this.steam = undefined;
    this.dust = undefined;
    this.woods = undefined;
    this.leaveLog?.();
    this.leaveLog = undefined;
    this.camp = undefined;
    this.bridge = undefined;
    this.hatch = undefined;
    this.satchel = undefined;
    this.calls = undefined;
    this.rooftop = undefined;
    this.crank = undefined;
    this.fourth = undefined;
    this.washers = undefined;
    this.locks = undefined;
    this.orchard = undefined;
    this.dawn = undefined;
    this.cutCamera = false;
    this.performance?.dispose();
    this.performance = undefined;
    this.mall = undefined;
    this.river = undefined;
    this.rain = undefined;
    this.ford = undefined;
    this.alertLights = undefined;
    this.mist = undefined;
    this.leak = undefined;
    this.barley = undefined;
    this.gate = undefined;
    this.breeze = undefined;
    this.terrapin = undefined;
    this.brightTails = undefined;
    this.flood = undefined;
    this.reflections = undefined;
    this.printing = undefined;
    this.longDistance = undefined;
    this.glass = undefined;
    this.rollers = undefined;
    this.washing = undefined;
    this.crossing = undefined;
    this.showSignals([]);
    this.arriving.clear();
    this.outfits.clear();
    this.dismissCloseup();
    this.street?.dispose();
    release(this.set);
    for (const id of [...this.units.keys()]) this.removeUnit(id);
    this.returnTo = undefined;
    this.clearMarkers(); this.chests = []; this.bell = undefined; this.set.clear(); this.talls = []; this.flicker = []; this.movers = []; this.paint({}); this.slicken([], []); this.burn([]); this.wire([]); this.recorded.show([]); this.track.visible = false;
    this.overlay.replaceChildren(); this.tactical(false);
  }

  // ---- units ----

  dress(id: string, finds: readonly string[], stamps?: Stamps) {
    if (finds.length) this.outfits.set(id, { finds, stamps });
    else this.outfits.delete(id);
    this.units.get(id)?.actor.dress(finds, stamps);
  }

  async addUnit(c: Body, wardrobe = wardrobeOf(c)) {
    // Waves reuse foe ids. A slow model must never replace a later arrival or outlive its scene.
    const mine = Symbol();
    this.arriving.set(c.id, mine);
    const space = c.size === 'large' ? 2 : 1;
    const actor = await Actor.create(c.look, wardrobe, space === 2);
    if (this.arriving.get(c.id) !== mine) { actor.dispose(); return; }
    this.removeUnit(c.id);
    const outfit = this.outfits.get(c.id);
    if (outfit) actor.dress(outfit.finds, outfit.stamps);
    if (c.id === 'foe-0' && this.terrapin?.lit) shedPlates(actor.root, this.terrapin.lit)(1);
    actor.root.position.copy(cellCenter(c.pos, 0, space));
    const color = c.guest ? '#9be08a' : c.side === 'party' ? '#7fd6ff' : '#ff5b55';
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.74 * space, 0.86 * space, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }));
    ring.position.y = 0.05; ring.renderOrder = 3; actor.root.add(ring);
    const through = new THREE.Mesh(ring.geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false })); through.renderOrder = 4; through.visible = false; ring.add(through);
    const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * space, 0.75 * space, actor.height, 8), new THREE.MeshBasicMaterial({ visible: false })); proxy.position.y = actor.height / 2; proxy.userData.unit = c.id; actor.root.add(proxy);
    const plate = document.createElement('div'); plate.className = `plate ${c.side}`; const fill = document.createElement('i'); plate.append(fill);
    const { button: pointer, range } = edgeButton(c.name, c.side === 'party' && !c.duty, () => this.lookAtUnit(c.id));
    this.overlay.append(plate, pointer);
    this.units.set(c.id, { name: c.name, actor, ring, proxy, plate, fill, pointer, range, space, side: c.side });
    this.world.add(actor.root);
    if (this.crank && (c.duty || c.id === 'extra-kavi') && c.pos.x === 7 && c.pos.y === 7) this.crank.take(actor);
    this.setHealth(c);
    return this.units.get(c.id);
  }
  /** Someone who isn't part of the fight. */
  async addFigure(id: string, look: Look, pos: Pt, facing: Pt, options: Pick<Bystander, 'lift' | 'holding' | 'seated' | 'gesture' | 'offset'> = {}) {
    const { lift = 0, holding, seated } = options;
    const u = await this.addUnit({ id, name: id, look, pos, size: 'medium', side: 'party', hp: 1, maxHp: 1, attacks: [] }, seated ? {} : holding);
    if (!u) return;
    u.actor.root.position.y = lift;
    if (options.offset) {
      u.actor.root.position.x += UNIT * options.offset.x;
      u.actor.root.position.z += UNIT * options.offset.y;
    }
    u.figure = true; u.plate.hidden = true; u.ring.visible = false;
    const to = cellCenter(facing); u.actor.face(to.x, to.z, true);
    if (holding?.main === 'lit-phone' || holding?.off === 'lit-phone') {
      const phone = u.actor.root.getObjectByName('lit-phone');
      const lens = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#d1fdff', map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false }));
      lens.name = 'torch-beam';
      lens.position.y = 0.42;
      lens.scale.setScalar(1.68);
      phone?.add(lens);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.29), new THREE.MeshBasicMaterial({
        color: '#b9ffff', map: haloTexture(), transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(holding.off ? 1.18 : -0.88, 0.064, 0);
      u.actor.root.add(pool);
    }
    if (id === 'extra-pilot') {
      u.actor.root.add(pilotBoat());
      u.proxy.visible = false;
    }
    if (id === 'extra-biscuit') {
      const milo = this.units.get('extra-milo');
      if (milo) this.leash = dogLead(milo.actor.root, u.actor.root);
    }
    if (options.gesture) u.actor.gesture(options.gesture);
    if (seated === 'curb') u.actor.sit(curbSeat(holding?.off === 'permit-sign'));
    else if (seated) {
      // The chair animation puts the hips behind the actor's origin.
      const feet = u.actor.root.position;
      feet.addScaledVector(to.sub(feet).normalize(), 0.59 * look.scale);
      const seat = lapBook(seated === 'reading-cushion' ? 'reader' : seated === 'cushion' ? 'bench' : seated, look.cloth);
      if (seated === 'reading-cushion' || seated === 'cushion') seat.add(cushion(look.accent));
      u.actor.sit(seat);
    }
  }

  async skipStone(hero: string, back: boolean, animate: boolean) {
    const line = this.washing, actor = this.units.get(hero)?.actor;
    if (!actor || !line?.group.visible) return;
    const p = actor.root.position;
    actor.face(15.65, 9.42, true);
    if (!back && animate && !this.reduced) {
      const duration = actor.once('Throw');
      await this.wait(duration * 0.4);
    }
    await this.transition(animate, back ? 1.86 : 1.55, line.flight(p, back));
  }

  async ferry(count: number | null, animate = true) {
    if (this.terrapin?.light) {
      this.terrapin.light(count ?? 0);
      const anchor = this.units.get('foe-0');
      if (anchor && count && count <= 2) await this.transition(animate, 0.87, shedPlates(anchor.actor.root, count));
      const castOff = this.terrapin.castOff;
      if (anchor && count === 3 && castOff) {
        anchor.actor.walk();
        await this.transition(animate, 2.4, t => castOff(anchor.actor.root, t));
      }
      return;
    }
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

  knock() { this.patrons?.knock(); }

  addressTrunk(owner: string) {
    const lid = this.set.getObjectByName('chest_lid');
    if (this.camp && lid) markTrunk(lid, owner);
  }

  async feedPack(animate: boolean) {
    if (this.ford) await this.transition(animate, 2.06, this.ford.feed);
  }

  async crossCreek(escort: boolean, animate: boolean) {
    const ford = this.ford;
    if (!ford) return;
    if (escort) this.ford = undefined;
    await this.transition(animate, escort ? 1.9 : 1.08, escort ? ford.escort() : ford.approach());
  }

  async lowerGate(animate: boolean) {
    const gate = this.set.getObjectByName('portcullis');
    if (!gate || gate.position.y === 0) return;
    this.units.get('extra-0')?.actor.rest();
    const start = gate.position.y;
    await this.transition(animate, 1.68, t => { gate.position.y = start * (1 - t * t); });
    if (animate) this.shake(0.1);
  }

  async moveTollDoor(open: boolean) {
    const door = this.mall?.door;
    if (!door || door.frame.visible === open) return;
    if (open) this.units.get('foe-0')?.actor.face(22, 19, true);
    await this.transition(true, 0.85, t => door.open(open ? t : 1 - t));
  }

  brace(ids: string[]) {
    const frame = this.set.getObjectByName('doors-right');
    if (!frame) return;
    const view = this.set.getObjectByName('platform-sky');
    if (view instanceof THREE.Mesh) view.material.color.set('#8284cc');
    this.pull = braceDoors(this.units, ids);
    this.pull(frame.position.x / 1.65);
  }

  async blackout(animate: boolean) {
    if (!this.windows) return;
    this.windows = null;
    await this.transition(animate, 1.48, cutPower(this.set, this.flicker));
  }

  stampPress(id: string, visible: boolean, stamp: Stamp | undefined, animate: boolean) {
    // Replaying a cancelled choice must not dismiss a later item in the press.
    if (!visible && this.closeup?.group.userData.item !== id) return;
    this.dismissCloseup();
    if (visible) {
      this.closeup = brassPress(id, stamp, animate);
      if (this.closeup) this.set.add(this.closeup.group);
    }
  }

  private dismissCloseup() {
    if (!this.closeup) return;
    this.closeup.restore?.();
    this.closeup.group.removeFromParent();
    release(this.closeup.group);
    this.closeup = undefined;
  }

  async prepareStreet(lead: { id: string; look: Look }) {
    const mine = this.generation;
    const street = await stationSteps(lead.look, this.units.get(lead.id)?.actor.root, () => { if (this.street === street) this.street = undefined; });
    if (mine !== this.generation) { street.dispose(); return; }
    this.street = street;
    return street;
  }

  miloReward(kind: Keepsake, visible: boolean, hero: Sitter, animate: boolean) {
    this.dismissCloseup();
    if (!visible) return;
    this.closeup = openReward(kind, hero, animate);
    this.set.add(this.closeup.group);
  }

  showTreasure(visible: boolean, label: string | undefined, animate: boolean, stamp?: Stamp) {
    this.dismissCloseup();
    const chest = this.chests.find(c => c.lid.rotation.x < -1)?.body;
    if (!chest) return;
    if (!visible) {
      const slip = chest.getObjectByName('fare-slip');
      if (slip) slip.visible = false;
      return;
    }
    this.closeup = treasure(chest, label, animate, stamp);
    this.set.add(this.closeup.group);
  }

  presentKeepsakes(mates: Parameters<typeof morningGifts>[0]) {
    return this.present(morningGifts(mates, id => this.units.get(id)?.actor));
  }

  private insert(view: Closeup, page?: (line: number) => void) {
    this.dismissCloseup();
    // The dialogue already names the reader. Their floating tag would cover the page.
    this.clearSpeaker();
    this.closeup = view;
    this.set.add(view.group);
    return { page, dispose: () => { if (this.closeup === view) this.dismissCloseup(); } };
  }

  perform(shot: StoryShot | { print: HTMLCanvasElement }, hero: string) {
    if (shot === 'borrowed-pencil') return this.insert(borrowedPencil());
    if (typeof shot === 'object' && 'underTable' in shot) return this.insert(passingTrain(shot.underTable));
    if (typeof shot === 'object' && 'bellCup' in shot) return this.insert(cupInHand(shot.bellCup, !!shot.picnic));
    if (typeof shot === 'object' && 'mileSignal' in shot) {
      const mila = this.units.get('extra-mila'), rider = this.units.get(hero);
      if (mila && rider) return this.insert(answerMila(shot.mileSignal, mila.actor.look, rider.actor.look));
      return;
    }
    if (typeof shot === 'object' && 'bird' in shot) return this.insert(paperBird(shot.bird));
    if (typeof shot === 'object' && 'whale' in shot) return this.insert(whalePage(shot.whale));
    if (shot === 'sylvie-label' || shot === 'sylvie-tape' || shot === 'call-received') return this.insert(bellRecording(shot));
    if (shot === 'last-drop' || shot === 'blue-sailboat') return this.insert(lastDrop(shot === 'last-drop'));
    if (shot === 'eleven-sneezes') return this.insert(elevenSneezes());
    if (shot === 'shift-insoles') return this.insert(insoles());
    if (typeof shot === 'object' && 'nightRegister' in shot) return this.insert(nightRegister(shot.nightRegister, shot.borrowed));
    if (shot === 'school-roll' || shot === 'school-names') return this.insert(schoolRoll(shot === 'school-roll'));
    if (shot === 'flowers-ledger' || shot === 'flowers-ticket') return this.insert(flowersEntry(shot));
    if (typeof shot === 'object' && 'shiftBoard' in shot) return this.insert(marketBoard(shot.shiftBoard));
    if (shot === 'notify-cars') return this.insert(notifyCars());
    if (typeof shot === 'object' && 'flagman' in shot) return this.insert(showPrint(flagmanPrint(shot.flagman === 'empty-print'), shot.flagman, 3.85).view);
    if (typeof shot === 'object' && 'mail' in shot) return this.insert(inHand(shot.mail));
    if (typeof shot === 'object' && 'reliefRule' in shot) return this.insert(driversRule(shot.reliefRule));
    if (shot === 'w-index' || shot === 'fee-note') return this.insert(fileCard(shot === 'fee-note'));
    if (typeof shot === 'object' && 'luggageLock' in shot) return this.insert(luggageLock(shot.luggageLock));
    if (typeof shot === 'object' && 'trainKeepsake' in shot) return this.insert(trainKeepsake(shot.trainKeepsake));
    if (shot === 'printers-cuff') return this.insert(apprentices());
    if (typeof shot === 'object' && 'typeNotice' in shot) return this.insert(setNotice(shot.typeNotice === 'bike'));
    if (shot === 'parcel-tag') return this.insert(parcelTag());
    if (shot === 'birth-book') return this.insert(birthBook());
    if (shot === 'mill-purse') return this.insert(millPurse());
    if (shot === 'sela-stitches' || shot === 'mill-silk') return this.insert(millCloth(shot === 'sela-stitches'));
    if (shot === 'paper-bridge') return this.insert(paperBridge());
    if (shot === 'kitchen-picture') return this.insert(carolsKitchen());
    if (typeof shot === 'object' && 'filedLabel' in shot) return this.insert(filedLabel(shot.filedLabel));
    if (shot === 'low-fell-board') return this.insert(wetSign());
    if (shot === 'press-locks' || shot === 'unlock-lid' || shot === 'press-brake') return this.insert(pressLocks(shot));
    if (shot === 'type-case' || shot === 'lift-rack') return this.insert(typeCase(shot === 'lift-rack'));
    if (shot === 'plate-address') return this.insert(plateAddress());
    if (shot === 'lunch-tray') return this.insert(lunchTray());
    if (typeof shot === 'object' && 'pica' in shot) return this.insert(printersMouse(shot.pica, this.set.getObjectByName('press-wheel')));
    if (typeof shot === 'object' && 'proof' in shot) return this.insert(showProof(shot.proof));
    if (typeof shot === 'object' && 'permission' in shot) {
      const name = (shot.permission.answered ? 'answered-' : 'slip-') + shot.permission.kind;
      return this.insert(showPrint(permissionSlip(shot.permission), name, 3.81).view);
    }
    if (typeof shot === 'object' && 'invitation' in shot) return this.insert(showPrint(guestList(shot.invitation), 'em-invitation', 3.86).view);
    if (typeof shot === 'object' && 'chairs' in shot) return this.insert(showPrint(supperChairs(shot.chairs), 'supper-chairs', 3.86).view);
    if (typeof shot === 'object' && 'windowSign' in shot) return this.insert(drawingTogether(shot.windowSign, shot.complete));
    if (typeof shot === 'object' && 'charcoal' in shot) return this.insert(charcoalDrawing(shot));
    if (typeof shot === 'object' && 'callerSlip' in shot) return this.insert(callerSlip(shot.callerSlip));
    if (shot === 'two-lines' || shot === 'picked-line' || shot === 'first-caller') return this.insert(twoLines(shot));
    if (shot === 'six-fingers' || shot === 'five-back') return this.insert(gloveExchange(shot === 'five-back'));
    if (shot === 'cleaning-bill') return this.insert(showPrint(cleaningBill(true), shot, 3.9).view);
    if (shot === 'first-catch' || shot === 'weighed-fish') return this.insert(copyingPen(shot === 'weighed-fish'));
    if (shot === 'tram-pass') return this.insert(driversPin());
    if (shot === 'shoe-type' || shot === 'shoe-clay') return this.insert(shoePrint(shot === 'shoe-clay'));
    if (typeof shot === 'object' && 'shoes' in shot) return this.insert(twoLeft(shot.shoes));
    if (typeof shot === 'object' && 'luggage' in shot) return this.insert(clinicCases(shot));
    if (typeof shot === 'object' && 'snails' in shot) return this.insert(snailBoard(shot));
    if (typeof shot === 'object' && 'earlySunday' in shot) return this.insert(earlySunday(shot.earlySunday));
    if (typeof shot === 'object' && 'hillMap' in shot) return this.insert(hillMap(shot.hillMap));
    if (typeof shot === 'object' && 'stationPrint' in shot) return this.insert(stationPrint(shot.stationPrint));
    if (typeof shot === 'object' && 'survey' in shot) return this.insert(purchaseOrder(shot.survey, shot.reading));
    if (typeof shot === 'object' && 'penny' in shot) {
      const rider = this.units.get(hero);
      return rider && this.insert(firstWages(rider.actor.look, shot.penny));
    }
    if (shot === 'sylvie-wedge') return this.insert(wedgeInHand());
    if (typeof shot === 'object' && 'supperBill' in shot) return this.insert(supperBill(shot.supperBill, shot.paid));
    if (shot === 'club-menu') return this.insert(clubMenu());
    if (shot === 'porchlight-packet') return this.insert(porchlightPacket());
    if (shot === 'adas-lunch') return this.insert(adasLunch());
    if (typeof shot === 'object' && 'paidFare' in shot) return this.insert(paidFare(shot.paidFare));
    if (typeof shot === 'object' && 'threshold' in shot) return this.insert(threshold(shot.threshold));
    if (shot === 'four-fares') return this.insert(fourFares());
    if (typeof shot === 'object' && 'hem' in shot) return this.insert(queensHem(shot.hem, shot.sewn));
    if (shot === 'tooth-receipt') return this.insert(toothReceipt());
    if (shot === 'bag-contents') return this.insert(schoolThings());
    if (shot === 'bag-corner' || shot === 'bag-signed') return this.insert(underFlap(shot === 'bag-signed'));
    if (shot === 'separate-copies') return this.insert(separateCopies());
    if (shot === 'claim-37' || shot === 'postman-letter') return this.insert(caseMail(shot === 'claim-37'));
    if (shot === 'pocket-fares') return this.insert(pocketFares());
    if (shot === 'both-forms') return this.insert(compareForms());
    if (shot === 'matching-fives') return this.insert(matchingFives());
    if (shot === 'street-map') return this.insert(streetMap());
    if (shot === 'noon-card') return this.insert(timeCard());
    if (typeof shot === 'object' && 'sleeve' in shot) return this.insert(recordSleeve(shot.sleeve));
    if (shot === 'truck-book') { const { view, page } = lastPages(); return this.insert(view, page); }
    if (typeof shot === 'object' && 'toy' in shot) return this.insert(scorecard(shot));
    if (typeof shot === 'object' && 'cakeNote' in shot) return this.insert(cakeNote(shot.signed, shot.cakeNote, shot.mark).view);
    if (typeof shot === 'object' && 'homeGlass' in shot) { const { view, page } = homeGlass(shot.homeGlass, shot.mark); return this.insert(view, page); }
    if (typeof shot === 'object' && 'barley' in shot) return this.insert(seedPrint(shot.barley));
    if (typeof shot === 'object' && 'paySlip' in shot) return this.insert(paySlip(shot));
    if (typeof shot === 'object' && 'rollBook' in shot) return this.insert(rollBook(shot.rollBook));
    if (typeof shot === 'object' && 'nameTape' in shot) return this.insert(nameTape(shot.nameTape));
    if (typeof shot === 'object' && 'stone' in shot) return this.insert(signedStone(shot.stone));
    if (typeof shot === 'object' && 'airMail' in shot) return this.insert(returnAddress(shot.airMail, shot.from));
    if (typeof shot === 'object' && 'palm' in shot) return this.insert(openDrawing(shot.palm));
    // The newspaper also arrives at the Kettle in endings where the hero is absent.
    if (shot === 'window-note' || (typeof shot === 'object' && ('thursday' in shot || 'latePaper' in shot))) return this.insert(thursdayPaper(shot));
    const reverse = typeof shot === 'object' && 'photoBack' in shot;
    const photo = typeof shot === 'object' && 'print' in shot;
    const street = typeof shot === 'object' && 'register' in shot;
    const ticket = typeof shot === 'object' && 'request' in shot;
    const lamp = typeof shot === 'object' && 'lamp' in shot;
    const rescue = typeof shot === 'object' && 'rescueTicket' in shot;
    const crossword = typeof shot === 'object' && 'crossword' in shot;
    const delay = typeof shot === 'object' && 'delaySlip' in shot;
    const receipt = typeof shot === 'object' && 'receipt' in shot;
    const parcel = shot === 'for-denise' || shot === 'for-marcus';
    const bench = shot === 'collar-tag' || shot === 'timetable';
    const evidence = shot === 'lunch-note' || shot === 'phone-plate' || shot === 'claim-form' || shot === 'matched-claim' || shot === 'dance-card' || shot === 'orchard-envelope' || shot === 'orchard-note';
    const mail = shot === 'nell-envelope' || shot === 'pencil-rubbing' || shot === 'found-tag';
    const returning = shot === 'returned-phone' || shot === 'voice-note';
    if (reverse || photo || street || ticket || lamp || receipt || rescue || crossword || delay || shot === 'chocolate-coin' || parcel || bench || mail || evidence || shot === 'first-snow' || returning || shot === 'call-back' || shot === 'glass' || shot === 'chip' || shot === 'one-way') {
      const owner = this.units.get(shot === 'chip' ? 'foe-1' : returning ? 'extra-denise' : hero);
      if (!owner) return;
      const { view, page } = reverse ? showPrint(reversePhoto(shot.photoBack), 'photo-message', 3.65)
        : photo ? showPrint(shot.print, shot.print.dataset.location === 'ada' ? 'ada-photograph'
          : shot.print.dataset.location === 'school' ? 'class-photograph'
          : shot.print.dataset.location === 'birthday' ? 'ball-photograph' : 'mall-photograph', 3.65)
        : street ? showPrint(registerPaper(shot.register), 'street-register', 3.9)
        : ticket ? issueTicket(shot.request)
        : lamp ? signalLamp(shot.stamp)
        : receipt ? returnedFind(shot)
        : rescue ? rescueTicket(shot.rescueTicket)
        : crossword ? inspectPane(shot.crossword)
        : delay ? delaySlip(shot.delaySlip)
        : shot === 'chocolate-coin' ? chocolateCoin()
        : bench ? inspectFind(shot)
        : mail ? inspectMail(shot)
        : evidence ? inspectEvidence(shot)
        : parcel ? readParcel(shot === 'for-denise' ? 'DENISE' : 'MARCUS')
        : shot === 'first-snow' ? firstSnow()
        : shot === 'one-way' ? readTicket() : phoneInHand(owner.actor.look, shot);
      return this.insert(view, page);
    }
    const act = performanceFor(shot, this.goal, this.units, hero, this.set);
    if (!act) return;
    this.cutCamera = true;
    if (shot === 'six-wardens' || shot === 'third-track' || shot === 'other-half') return this.bounceLight(act, new THREE.Vector3(0.3, 1.8, 2.62));
    if (shot === 'through-the-slate') return this.bounceLight(act, new THREE.Vector3(0.81, 3.82, 2.66));
    if (shot === 'by-the-rail' || shot === 'on-the-stairs' || shot === 'vell-writing') return this.bounceLight(act, new THREE.Vector3(1.62, 3.27, 2.67));
    if (shot === 'supper-list' || shot === 'round-window') return this.bounceLight(act, new THREE.Vector3(1.8, 1.9, 2.14));
    if (typeof shot === 'object' && 'movingDay' in shot) return this.bounceLight(act, new THREE.Vector3(1.54, 1.7, 3.72));
    if (typeof shot === 'object' && ('concourse' in shot || 'dismissal' in shot)) return this.bounceLight(act, new THREE.Vector3(1.73, 1.82, 2.31));
    if (typeof shot === 'object' && 'stepDown' in shot) return this.bounceLight(act, new THREE.Vector3(1.71, 1.84, 2.08));
    if (typeof shot === 'object' && 'salt' in shot) return this.bounceLight(act, new THREE.Vector3(2.94, 2.61, 3.17));
    if (typeof shot === 'object' && ('common' in shot || 'hill' in shot)) return this.bounceLight(act, new THREE.Vector3(1.63, 1.38, 2.14));
    if (typeof shot === 'object' && 'millYard' in shot && shot.millYard !== 'rope' && shot.millYard !== 'hook') return this.bounceLight(act, new THREE.Vector3(1.9, 2.15, 2.1));
    if (typeof shot === 'object' && 'bank' in shot && shot.bank !== 'water') return this.bounceLight(act, new THREE.Vector3(1.82, 1.35, 2.42));
    if (shot === 'ease-off' || shot === 'look-down') return this.bounceLight(act, new THREE.Vector3(1.82, 1.52, 2.16));
    if (shot === 'two-coats' || (typeof shot === 'object' && 'driving' in shot)) return this.bounceLight(act, new THREE.Vector3(1.43, 1.67, 2.61));
    if (shot === 'slick-stairs') return this.bounceLight(act, new THREE.Vector3(0.83, 3.9, 3.56));
    if (shot === 'rude-bits' || shot === 'clay-trail' || (typeof shot === 'object' && 'lift' in shot)) return this.bounceLight(act, new THREE.Vector3(1.61, 1.28, 2.35));
    if (typeof shot === 'object' && 'appointment' in shot) return this.bounceLight(act, new THREE.Vector3(1.8, 2.15, 2.7));
    if (typeof shot === 'object' && 'rig' in shot) return this.bounceLight(act, new THREE.Vector3(1.5, 2.6, 2.5));
    if (typeof shot === 'object' && 'pulling' in shot) return this.bounceLight(act, new THREE.Vector3(0.45, 3.15, 0.4));
    if ((shot === 'hatch-keys' || (typeof shot === 'object' && 'schoolBell' in shot)) && this.flicker[0]?.base === 0) {
      // Adapt to the dark on Plover without switching the streetlights back on.
      const sky = this.set.children.find(o => o instanceof THREE.HemisphereLight);
      if (sky) {
        const before = sky.intensity;
        sky.intensity *= 2.45;
        return this.present({ ...act, dispose() { sky.intensity = before; act.dispose(); } });
      }
    }
    if (typeof shot === 'object' && ('homecoming' in shot || 'bells' in shot || 'schoolBell' in shot)) return this.bounceLight(act, new THREE.Vector3(1.37, 1.99, 2.48));
    if (shot === 'excuse-me' || shot === 'ada-found' || shot === 'nurse-chair') return this.bounceLight(act, new THREE.Vector3(1.64, 1.7, 2.25));
    if (shot === 'meet-luz' || shot === 'meet-may' || shot === 'may-list' || shot === 'bag-may') return this.bounceLight(act, new THREE.Vector3(1.7, 1.76, 2.2));
    if (shot === 'clancy-home' || shot === 'clancy-lead' || (typeof shot === 'object' && 'pedalBlocks' in shot)) return this.bounceLight(act, new THREE.Vector3(1.56, 1.97, 2.47));
    if (shot === 'matching-hands' || shot === 'bag-luz' || shot === 'bag-sylvie' || shot === 'cat-shoes' || shot === 'joes-fork' || shot === 'still-hot') return this.bounceLight(act, new THREE.Vector3(1.7, 1.4, 2.25));
    if (shot === 'loose-wire' || shot === 'market-call' || shot === 'market-plug' || shot === 'market-father') return this.bounceLight(act, new THREE.Vector3(1.74, 1.81, 2.1));
    if (shot === 'show-of-hands') return this.bounceLight(act, new THREE.Vector3(-1.4, 2.3, 1.94));
    if (shot === 'floorboards' || shot === 'house-price' || shot === 'hearing-bell' || shot === 'twelve-lines' || shot === 'read-back') return this.bounceLight(act, new THREE.Vector3(0.5, 1.3, 2.4));
    if (shot === 'violet-reads') return this.bounceLight(act, new THREE.Vector3(1.35, 1.6, 3.3));
    if (shot === 'fox-glove' || shot === 'tap-reply' || shot === 'star-reply') return this.bounceLight(act, new THREE.Vector3(1.2, 1.56, 2.36));
    if (shot === 'pike' || shot === 'pike-lit' || shot === 'pike-oil') return this.bounceLight(act, new THREE.Vector3(1.4, 1.8, 2.9));
    if (shot === 'rosas-maps' || shot === 'last-crumb' || shot === 'breakfast-sleeve') return this.bounceLight(act, new THREE.Vector3(1.8, 1.54, 3.82));
    if (shot === 'snagged-hem' || shot === 'ward-pressure' || shot === 'night-clerk' || shot === 'adas-bench' || shot === 'pear-key') return this.bounceLight(act, new THREE.Vector3(1.35, 1.89, 2.61));
    if (shot === 'gray-coat' || shot === 'hand-crank' || shot === 'gate-up' || shot === 'at-the-gate' || shot === 'plate-message' || shot === 'lend-phone' || shot === 'empty-cup') return this.bounceLight(act, new THREE.Vector3(1.45, 1.72, 2.92));
    if (shot === 'first-bed' || shot === 'bed-asleep') return this.bounceLight(act, new THREE.Vector3(1.7, 2.25, 3.75));
    if (shot === 'bell-ready' || shot === 'bell-pull') return this.bounceLight(act, new THREE.Vector3(1.6, 0.68, 2.3));
    if (shot === 'first-archer' || shot === 'chalk-road' || shot === 'on-three') return this.bounceLight(act, new THREE.Vector3(1.5, 2.1, 2.4));
    return this.present(act);
  }

  reflection(hero: string, echo: string) {
    const rider = this.units.get(hero), double = this.units.get(echo);
    if (!rider || !double) return;
    this.cutCamera = true;
    const shot = this.present(reflection(this.goal, this.units, rider.actor, double.actor, 'meeting'));
    return {
      page: shot.page,
      speak: (name: string) => {
        shot.page?.(3);
        this.cutCamera = true;
        this.say(echo, name, true);
      },
      dispose: () => {
        this.clearSpeaker();
        shot.dispose();
        this.cutCamera = true;
      },
    };
  }

  halfTicket(hero: string, echo?: string) {
    const rider = this.units.get(hero)?.actor, double = echo && this.units.get(echo)?.actor;
    if (!rider) return;
    this.endBattleShot();
    return this.present(double ? reflection(this.goal, this.units, rider, double, 'handoff') : emptySeat(this.goal, this.units, rider));
  }

  private endBattleShot() {
    this.clearCombatText();
    this.cutCamera = true;
  }

  private clearCombatText() {
    // Barks and damage numbers were projected against the combat camera.
    this.outcomes.clear();
    if (this.bubble && !this.bubble.el.classList.contains('speaker-name')) {
      this.bubble.el.remove();
      this.bubble = null;
    }
  }

  driverShot(shift: Shift) {
    const driver = this.units.get('foe-0');
    if (!driver) return;
    this.endBattleShot();
    return this.present(driverShot(shift, this.goal, driver.actor, this.units));
  }

  atGate(beat: GateBeat, id?: string) {
    const cap = this.set.getObjectByName('driver-cap');
    if (!cap) return;
    this.cutCamera = true;
    return this.bounceLight(atGate(beat, this.goal, this.units, cap, id), new THREE.Vector3(1.1, 2.2, 5.9));
  }

  /** Borrow a lamp for the faces without adding another shader variant. */
  private bounceLight(shot: Performance, offset: THREE.Vector3) {
    const lamp = this.flicker[0]?.light, before = lamp?.position.clone();
    lamp?.position.copy(this.goal).add(offset);
    return this.present({ ...shot, dispose() {
      if (lamp && before) lamp.position.copy(before);
      shot.dispose();
    } });
  }

  lastDeparture() {
    this.cutCamera = true;
    return this.present(departure(this.goal, this.units.get('foe-0')?.actor));
  }

  retirementCard(signatures: readonly number[]) {
    this.dismissCloseup();
    const card = retirementCard(signatures);
    this.closeup = card;
    this.set.add(card.group);
    return { fold: card.fold, dispose: () => { if (this.closeup === card) this.dismissCloseup(); } };
  }

  private present(act: Performance) {
    const returnZoom = (this.zoomTo ?? this.zoom) / this.rested;
    this.performance = act;
    this.framePerformance();
    return { page: act.page, dispose: () => {
      if (this.performance !== act) return;
      act.dispose();
      this.performance = undefined;
      this.zoomTo = this.rested * returnZoom;
    } };
  }

  cook(vessel: 'supper-pot' | 'bread-pan', visible: boolean, meal: SupperShot['meal']) {
    fillCookware(this.set, vessel, visible, meal);
  }

  campDetail(item: CampDetail, visible: boolean, hero: string) {
    this.camp?.detail(item, visible, hero);
  }

  async roofMove(name: RoofMove, animate: boolean) {
    const roof = this.rooftop;
    if (name === 'roof-walkers' || name === 'roof-last' || name === 'roof-cooks') {
      const cooks = name === 'roof-cooks';
      const ids = cooks ? ['sanjay', 'soup', 'chop'] : name === 'roof-last' ? ['walker-1'] : ['walker-1', 'walker-2', 'walker-3'];
      const line = ids.map(id => this.units.get('extra-' + id)?.actor);
      // Earlier movements replay only when their actors are still on stage.
      if (!line.every(a => !!a)) return;
      if (animate && !this.reduced) for (const actor of line) cooks ? actor.walk() : actor.stroll();
      await this.transition(animate, cooks ? 1.33 : 2.38, t => {
        for (const [i, actor] of line.entries()) {
          const finish = cooks ? [31.3, 33, 34.35][i]! : name === 'roof-last' ? 14.79 : 19.02 + i * 2.93;
          const start = (cooks ? 37 : 27) + i * 2;
          actor.root.position.x = start + (finish - start) * t;
        }
      });
      for (const [i, actor] of line.entries()) {
        actor.rest();
        const { x, z } = actor.root.position;
        const lookBack = name === 'roof-last' || (!cooks && i === 0);
        actor.face(x + (lookBack ? 1 : -0.3), z + (lookBack ? 0.7 : 1), !animate || this.reduced);
      }
      return;
    }
    if (roof) await this.transition(animate, name === 'roof-hot' || name === 'roof-bandstand' || name === 'roof-change' ? 1.65 : 0.75, t => roof.move(name, t));
  }

  async crossPit(name: 'pit-bridge' | 'cross-pit', animate: boolean) {
    const { span } = this.bridge ??= serviceBridge(this.set);
    if (name === 'pit-bridge') return this.transition(animate, 1.18, t => { span.scale.x = t; });
    const walk = leaveTrain(this.units);
    walk(0);
    await this.transition(animate, 4.8, walk);
  }

  async ploverMove(name: PloverMove, animate: boolean) {
    const hatch = this.hatch ??= streetBrake(this.set, this.flicker);
    if (name === 'street-ready') return;
    if (name === 'street-tap' && animate && !this.reduced) {
      // Count with the sound even if the player has sped up the dialogue.
      for (let seconds = 0; seconds < SEAT_COUNT_SECONDS;) {
        seconds += await this.nextFrame();
        hatch.move(name, Math.min(1, seconds / SEAT_COUNT_SECONDS));
      }
      return;
    }
    await this.transition(animate, name === 'street-stop' ? 1.5 : 1.04, t => hatch.move(name, t));
  }

  async liftMarketTrain(animate: boolean) {
    if (this.set.getObjectByName('market-lift')) return;
    const move = marketLift(this.set, this.units);
    move(0);
    await this.transition(animate, 3.5, move);
  }

  async schoolBag(location: BagLocation, visible: boolean, animate: boolean) {
    this.satchel ??= schoolBag(this.set, this.units);
    const move = this.satchel.place(location, visible);
    if (move) await this.transition(animate, 0.58, move);
  }

  async openFlowers(animate: boolean) {
    const lid = this.set.getObjectByName('red-lid');
    if (lid) await this.transition(animate, 0.76, t => { lid.rotation.x = -1.95 * t; });
  }

  async raiseMicrophone() {
    const stand = this.set.getObjectByName('distance-mic');
    if (!stand) return;
    stand.visible = true;
    const top = stand.position.y;
    stand.position.y -= 2.18;
    await this.transition(true, 0.55, t => { stand.position.y = top - 2.18 * (1 - t); });
  }

  async switchboard(name: 'call-lamps' | 'call-receiver', animate: boolean) {
    if (!this.calls) return;
    if (name === 'call-lamps') return this.transition(animate, 1.47, this.calls.lights);
    const lift = this.calls.answer(this.units.get('extra-luz')?.actor);
    if (lift) await this.transition(animate, 0.67, lift);
  }

  async laundryMove(name: SudsMove, animate: boolean) {
    const room = this.washers;
    const duration = name === 'eighth-train' ? 2.44 : name === 'snail-reward' ? 1.64 : name === 'found-socks' ? 1.25 : 0.78;
    if (room) await this.transition(animate, duration, t => room.move(name, t));
  }

  async courtMove(cue: BlueMove, animate: boolean) {
    const locks = this.locks;
    const duration = cue === 'pump-on' ? 1.75 : cue === 'chair-afloat' ? 1.35 : cue === 'choir-rest' ? 0.34 : 0.93;
    if (locks) await this.transition(animate, duration, t => locks.move(cue, t));
  }

  async orchardMove(route: GreenMove, animate: boolean) {
    const move = greenMove(this.set, route);
    const duration = route.startsWith('drawer-') ? 0.52 : route === 'floor-home' || route === 'pear-sips' ? 1.46 : 2.4;
    if (move) await this.transition(animate, duration, move);
  }

  hearing(hasKeys: boolean, connected: boolean) {
    if (this.set.getObjectByName('town-hall')) return;
    const pole = this.set.getObjectByName('market-foreground-lamp');
    if (pole) pole.visible = false;
    this.set.add(townHall(hasKeys, connected));
  }

  async carryVote(animate: boolean) {
    const slide = carryMotion(this.set);
    if (slide) await this.transition(animate, 0.78, slide);
  }

  showObject(name: string, visible: boolean, lead?: string, animate = true) {
    if (name === 'press-cracked') { crackWheel(this.set, visible); return; }
    if (visible && name === 'sock-board' && !this.set.getObjectByName(name)) this.set.getObjectByName('cab-details')?.add(sockBoard());
    if (visible && name === 'postal-scale' && !this.set.getObjectByName(name)) this.set.add(postalScale());
    if (name.startsWith('welcome-')) {
      const board = this.set.getObjectByName('shopping-list');
      if (board) board.visible = !visible;
      if (visible && !this.set.getObjectByName(name)) this.set.add(welcomeBoard(!board, name));
    }
    if (visible && name === 'bike-path' && !this.set.getObjectByName(name)) this.set.add(stormDrains());
    if (visible && name === 'motion-carried') { void this.carryVote(animate); return; }
    if (name.startsWith('quoit-') && visible) { void this.pitchRing(name, false); return; }
    if (name === 'birthday-pear' && visible && !this.set.getObjectByName(name)) {
      const tree = outfielder('pear');
      tree.position.set(5, 0, 5);
      this.set.add(tree);
      this.makeTall(tree);
      return;
    }
    if (visible && (name === 'flowers-case' || name === 'porter-case') && !this.set.getObjectByName(name)) {
      if (name === 'flowers-case') {
        const parcel = this.set.getObjectByName('lunch-tin');
        if (parcel) parcel.visible = false;
      }
      this.set.add(flowersCase(name === 'flowers-case'));
      return;
    }
    if (name === 'flowers-open') { void this.openFlowers(false); return; }
    if (visible && name.startsWith('car-')) {
      const use = workCar(name);
      if (use) {
        const car = this.set.getObjectByName('motor-2');
        if (car) lendCarriage(car, use);
        return;
      }
    }
    if (visible && (name === 'adult-board' || name === 'dashboard-pears')) {
      const train = this.set.getObjectByName('school-train');
      if (train) dressCars(train, name);
      return;
    }
    if (name === 'home-board') {
      this.set.traverse(o => { if (o.name === 'home-board') o.visible = visible; });
      return;
    }
    if (visible && name === 'other-platform' && !this.set.getObjectByName(name)) this.set.add(otherPlatform());
    if (visible && name.startsWith('porchlight-') && !this.set.getObjectByName(name)) this.set.add(porchlight(name));
    if (visible && name === 'glass-cord' && !this.set.getObjectByName(name)) this.set.add(glassCord());
    if (visible && (name === 'counter-tea' || name === 'counter-road' || name === 'counter-soup') && !this.set.getObjectByName(name)) this.set.add(supperShelf(name));
    if (visible && name === 'stall-fish' && !this.set.getObjectByName(name)) this.set.add(pinnedFish());
    if (visible && name.startsWith('service-') && !this.set.getObjectByName(name)) this.set.add(eveningService(name));
    if (name === 'first-controls' && visible && !this.set.getObjectByName(name)) this.set.add(spillways());
    if (name === 'lock-closed') { void this.sealGate(visible, false); return; }
    if (visible && name === 'lost-minutes' && !this.set.getObjectByName(name)) {
      const joe = this.units.get('extra-joe')?.actor;
      if (!joe) return;
      this.removeUnit('foe-0');
      const { coins, fall } = lostMinutes(joe.root.position);
      this.set.add(coins);
      void this.transition(animate, 1.82, fall);
      return;
    }
    if (visible && name === 'fell-landing' && !this.set.getObjectByName(name)) this.terrapin = hillLanding(this.set);
    if (visible && name === 'lock-buoy' && !this.set.getObjectByName(name)) this.set.add(lifeline());
    if (visible && name === 'lock-floating') this.brightTails ??= followBell(this.set);
    if (visible && name.startsWith('lock-') && !this.set.getObjectByName(name)) this.set.add(lockPath(name));
    if (name === 'first-open') { void this.openSix(visible, false); return; }
    if (name === 'school-minute') { void this.firstMinute(visible, false); return; }
    if (name === 'zero-clear') { void this.lineClear(visible, false); return; }
    if (name === 'stalled-train') { this.bridge ??= serviceBridge(this.set); return; }
    if (name === 'pit-bridge' || name === 'cross-pit') { void this.crossPit(name, false); return; }
    if (name === 'depot-case' && this.bridge) { this.bridge.bag.visible = visible; return; }
    if (name === 'exit-lights' && this.bridge) { this.bridge.lights.visible = visible; return; }
    if (name === 'tram-stopped') { this.rollers?.brake(visible ? 1 : 0); return; }
    if (name === 'fourth-brake' && lead && this.crank) {
      const actor = this.units.get(lead)?.actor;
      if (!actor) return;
      this.fourth ??= brakeDrive(this.set, cellCenter({ x: 12, y: 9 }), 'fourth-crank');
      if (visible) this.fourth.take(actor);
      else this.fourth.leave(actor);
      return;
    }
    if (name === 'roof-clear') {
      for (const id of this.units.keys()) if (id.startsWith('foe-') && id !== 'foe-0') this.removeUnit(id);
      return;
    }
    if (name === 'stove-empty') {
      const pan = this.set.getObjectByName('onion-pan');
      if (pan) pan.visible = !visible;
      return;
    }
    if (name === 'roof-brakes') { void this.setBrakes(visible ? 4 : 0, false); return; }
    if (name === 'roof-passengers') { void this.highTrain(visible, false); return; }
    if (name === 'roof-crossed') { void this.rollTrolley(visible ? RAIL_END : RAIL_START.x, false); return; }
    if (name === 'mill-open') { void this.millGate(visible, false); return; }
    if (name === 'school-run') { void this.schoolRun(visible, false); return; }
    if (name === 'sisters-aboard') {
      for (const id of ['extra-sister-ten', 'extra-sister-eleven']) {
        const actor = this.units.get(id)?.actor;
        if (actor) actor.root.visible = visible;
      }
      return;
    }
    if (visible && name.startsWith('orchard-')) {
      const bank = this.set.getObjectByName('orchard-bank');
      if (bank) (this.orchard ??= orchardDoor(bank)).show(name, animate && !this.reduced);
      return;
    }
    if (name.startsWith('blue-house:') && visible) {
      if (!this.set.getObjectByName('blue-house')) this.set.add(blueHouse(name.split(':').slice(1)));
      return;
    }
    if (name === 'house-path') {
      const stick = this.set.getObjectByName('slate-chalk');
      if (stick) stick.visible = !visible;
    }
    if (visible && (name === 'house-note' || name.startsWith('house-address:'))) {
      postAtSlate(this.set, name === 'house-note' ? undefined : name.slice('house-address:'.length));
      return;
    }
    if (name === 'fourth-chair' && visible && lead) {
      const hero = this.units.get(lead);
      if (!hero) return;
      const { actor, ring } = hero;
      const scale = actor.look.scale;
      ring.visible = false;
      actor.root.position.set(19, Math.max(0, 0.54 - 0.5 * scale), 13 - 0.59 * scale);
      actor.face(19, 11, true);
      actor.sit(lapBook('bench', actor.look.cloth));
      return;
    }
    if (name === 'breakfast-cup' && visible && !this.set.getObjectByName(name)) {
      this.set.add(setBreakfast());
      return;
    }
    if (name === 'chalk-road' && visible && !this.set.getObjectByName(name)) {
      this.set.add(chalkRoad());
      return;
    }
    if ((name === 'bed-wolf' || name === 'bed-trees') && visible) {
      turnSlate(this.set, name);
      return;
    }
    if (name === 'sleeping-archer' && visible) {
      this.units.get('extra-aldis')?.actor.doze();
      return;
    }
    if (name === 'shared-log') {
      this.leaveLog?.();
      const maren = this.units.get('maren'), smith = this.units.get('brannoch');
      this.leaveLog = visible && maren && smith ? byTheFire(maren.actor, smith.actor, this.set) : undefined;
      return;
    }
    if (name === 'tea-cart' && visible && !this.set.getObjectByName(name)) {
      const cart = teaCart();
      cart.position.copy(cellCenter({ x: 18, y: 4 }));
      this.steam = steamRibbon(cart, 'tea-steam', 0.4, 2.12, 0);
      this.set.add(cart);
      return;
    }
    if (name === 'fox-drawer' && visible && !this.set.getObjectByName(name)) {
      this.set.add(foxDrawer());
      return;
    }
    if (name === 'watch-pane' && visible && !this.set.getObjectByName(name)) {
      this.set.add(lostWindow());
      return;
    }
    if (name === 'unclaimed-sneaker' && visible && !this.set.getObjectByName(name)) {
      const shoe = sneaker(name);
      shoe.position.set(18.54, 1.12, 23);
      shoe.rotation.y = 1.94;
      shoe.scale.setScalar(1.25);
      this.set.add(shoe);
      return;
    }
    if (name === 'volunteer-list') {
      const sheet = this.set.getObjectByName('vell-register');
      if (sheet instanceof THREE.Mesh) markRegister(sheet, visible ? 'first' : 'read');
      return;
    }
    if (name === 'wet-trail' || name === 'window-one' || name === 'watch-train') {
      const hero = lead && this.units.get(lead)?.actor;
      if (!hero || !visible) return;
      if (name === 'wet-trail') this.set.add(wetTrail(hero));
      else if (name === 'window-one') {
        const panel = this.set.getObjectByName('train-right');
        if (panel) this.mist = mistedGlass(panel, hero, animate);
      } else {
        this.mist = undefined;
        hero.rest();
        hero.face(hero.root.position.x, 3, !animate || this.reduced);
      }
      return;
    }
    if (name === 'story-time') {
      for (const id of ['foe-0', 'foe-1']) this.units.get(id)?.actor.dogCue(name, visible, animate);
      return;
    }
    if (name === 'tag-jingle' || name === 'give-paw') {
      this.units.get('extra-biscuit')?.actor.dogCue(name, visible, animate);
      return;
    }
    if ((name === 'bench-paw' || name === 'milo-kit') && visible && !this.set.getObjectByName(name)) {
      this.set.getObjectByName('milo-bench')?.add(name === 'bench-paw' ? markedSeat() : pencilCase());
      return;
    }
    if (name === 'check-pockets') {
      for (const { actor } of this.units.values()) {
        if (visible) actor.gesture('pockets');
        else actor.rest();
      }
      return;
    }
    if (name === 'by-crate') {
      // Stage the argument around the crate without reserving a combat square
      // or moving any of the enemies placed by the encounter seed.
      const bard = this.units.get('fizzwick');
      if (!visible || !bard?.figure) return;
      const front = [7, 8].flatMap(y => [14, 13, 15].map(x => cellCenter({ x, y })));
      const others = [...this.units.values()].filter(u => u !== bard);
      const spot = front.find(p => others.every(u => u.actor.root.position.distanceToSquared(p) > 2.25));
      if (spot) bard.actor.root.position.copy(spot);
      const dreg = this.units.get('foe-0')?.actor.root.position;
      if (dreg) bard.actor.face(dreg.x, dreg.z, true);
      return;
    }
    if (name === 'fizzwick-surrenders' || name === 'fallen-fizzwick') {
      const bard = this.units.get('fizzwick');
      if (!bard?.figure) return;
      if (name === 'fallen-fizzwick') bard.actor.fall(!animate || this.reduced);
      else if (visible) {
        // Keep both hands in silhouette until he turns to address the party.
        const at = bard.actor.root.position;
        bard.actor.face(at.x + 0.7, at.z + 1, true);
        bard.actor.gesture('surrender');
      } else bard.actor.rest();
      return;
    }
    if (name === 'watch-whistle' || name === 'coyle-whistle') {
      this.dismissCloseup();
      const returning = name === 'coyle-whistle';
      const owner = this.units.get(returning ? 'foe-1' : lead ?? 'you');
      if (visible && owner) {
        this.closeup = watchInHand(owner.actor.look, returning, animate);
        this.set.add(this.closeup.group);
      }
      return;
    }
    if (name === 'kettle-patrons') {
      // A saved conversation can resume after a patron has joined the party.
      const hero = lead && this.units.get(lead)?.actor;
      if (hero) this.set.add(fadingSteps(hero.look.scale));
      this.patrons = kettlePatrons(this.set, id => {
        const u = this.units.get(id);
        return u?.figure ? u.actor : undefined;
      });
      return;
    }
    if (this.patrons?.show(name, visible)) return;
    if (this.mail) {
      this.mail.show(name, visible, lead ? this.units.get(lead) : undefined, this.units.get('extra-0')?.actor, animate);
      return;
    }
    if (name === 'play-lute') {
      const bard = this.units.get('fizzwick');
      if (!bard) return;
      // Continue may restore just the final, stowed state at the doors.
      bard.ring.visible = false;
      bard.actor.root.position.set(8.21, 0, 7.55);
      bard.actor.face(10, 11, true);
      bard.actor.playLute(visible);
      return;
    }
    if (name === 'pocket-watch') {
      const driver = this.units.get('foe-0')?.actor;
      if (visible) driver?.face(31, 13, true);
      driver?.checkTime(visible);
      return;
    }
    if (name === 'car-power' && !visible) { void this.blackout(false); return; }
    if (name === 'ten-minutes') {
      const old = this.set.getObjectByName('reserved');
      if (old) old.visible = !visible;
    }
    if (lead && (name === 'take-seat' || name === 'all-seated') && visible) {
      takeSeats(this.units, lead, name === 'all-seated');
      return;
    }
    if (lead && (name === 'operator' || name === 'dean-cap') && visible) {
      relieveDriver(this.units, name === 'operator' ? lead : 'extra-dean');
      return;
    }
    if (name === 'fanfare' && !visible) {
      for (const unit of this.units.values()) unit.actor.lowerTrumpet();
      this.units.get('young-fizzwick')?.actor.rest();
      return;
    }
    if ((name === 'curtain-call' || name === 'guarded-bow') && visible) {
      const singer = this.units.get('young-fizzwick')?.actor;
      if (!singer) return;
      singer.face(24.2, 16, true);
      singer.gesture('bow');
      if (name === 'curtain-call') return;
      // In the surrender tableau the guards have him by both sleeves.
      // After a fight, leave defeated actors exactly where they fell.
      for (const [i, side] of [-1, 1].entries()) {
        const guard = this.units.get('foe-' + i);
        if (!guard) continue;
        guard.actor.root.position.set(25 + side * 1.55, 0, 12 - side * 0.62);
        guard.actor.face(25, 12, true);
        guard.actor.gesture('reach');
      }
      return;
    }
    if (name === 'vreka-tree') {
      if (!visible) { void this.crossCreek(true, false); return; }
      const sister = this.units.get('foe-0')?.actor, ranger = this.units.get('grukka')?.actor;
      const wolves = ['foe-1', 'foe-2'].flatMap(id => this.units.get(id)?.actor ?? []);
      if (sister && ranger) this.ford = atTheFord(sister, ranger, wolves, this.set);
      return;
    }
    if (name === 'wolves-fed' && visible) { void this.feedPack(false); return; }
    if (name === 'creek-crossing' && visible) { void this.crossCreek(false, false); return; }
    if (name === 'river-stone' && visible) { this.ford?.wait(); return; }
    if (name === 'portcullis' && visible) {
      void this.lowerGate(false);
      return;
    }
    if (name === 'siding-dawn') {
      this.dawn?.show(visible, animate && !this.reduced);
      return;
    }
    if (name === 'siding-platform') {
      this.camp?.pave(visible);
      return;
    }
    if (name === 'barley-bag' && visible && !this.set.getObjectByName(name)) this.set.add(lunchBag());
    if (name === 'barley-field' && visible && !this.barley) {
      this.barley = littleField(animate && !this.reduced);
      this.set.add(this.barley.group);
    }
    if (name === 'wash-line') {
      if (visible && !this.washing) {
        this.washing = laundry();
        this.set.add(this.washing.group);
      }
      if (this.washing) this.washing.group.visible = visible;
      const silas = this.units.get('tuesday');
      if (silas) silas.actor.root.visible = visible;
      return;
    }
    if (name === 'wrung-out') {
      this.washing?.wring(visible, !animate || this.reduced);
      return;
    }
    if (name === 'stone-out' || name === 'stone-back') {
      if (visible && lead) void this.skipStone(lead, name === 'stone-back', false);
      else if (this.washing) this.washing.pebble.visible = false;
      return;
    }
    if (name === 'toll-door') {
      this.mall?.door.open(visible ? 1 : 0);
      if (visible) this.units.get('foe-0')?.actor.face(22, 19, true);
      return;
    }
    if (name === 'lowered-bows') {
      const stack = this.set.getObjectByName(name) ?? new THREE.Group();
      stack.name = name;
      stack.visible = visible;
      for (const [id, u] of this.units) {
        if (!id.startsWith('foe-')) continue;
        const held = u.actor.root.getObjectByName('bow');
        if (!held) continue;
        held.visible = !visible;
        if (stack.getObjectByName(id)) continue;
        const bow = longbow(false);
        bow.name = id;
        bow.rotation.set(-Math.PI / 2, 0, -0.35 + stack.children.length * 0.22);
        bow.position.copy(u.actor.root.position);
        bow.position.y = 0.08; bow.position.z += 0.56;
        stack.add(bow);
      }
      if (!stack.parent) this.set.add(stack);
      return;
    }
    if (name === 'dreg-phone') {
      // Dreg leads the cousins even for a solo hero. Let the prop follow his idle pose.
      const dreg = this.units.get('foe-0')?.actor;
      const head = dreg?.root.getObjectByName('head');
      const speaker = this.units.get('fizzwick')?.actor;
      if (!head || !dreg || !speaker) return;
      const prop = head.getObjectByName(name);
      if (prop) prop.visible = visible;
      else if (visible) head.add(blackGlass(haloTexture()));
      if (visible) {
        const at = speaker.root.position;
        dreg.face(at.x, at.z, true);
        if (!this.reduced) speaker.once('Cheer');
      }
      return;
    }
    const item = this.set.getObjectByName(name);
    if (item) item.visible = visible;
  }

  async lid(at: Pt, open: boolean, animate: boolean) {
    const chest = this.chests.find(c => same(c.at, at));
    if (!chest) return;
    const from = chest.lid.rotation.x, to = open ? -Math.PI * 0.6 : 0;
    const slip = chest.body.getObjectByName('fare-slip');
    await this.transition(animate, 0.4, t => {
      chest.lid.rotation.x = from + t * (to - from);
      if (slip) slip.visible = chest.lid.rotation.x < -0.85;
    });
  }

  async climbStairs(ids: readonly string[], round: number, phase: 'restore' | 'round' | 'escape') {
    const actors = ids.map(id => this.units.get(id)?.actor);
    const current = Math.min(6, Math.max(0, round - 1) * 2);
    const start = phase === 'round' ? Math.max(0, current - 2) : current;
    const end = phase === 'escape' ? 16 : current;
    if (phase === 'escape' || (phase === 'round' && round === 1)) {
      // Frame the upper landing too, clear of the combat log on short screens.
      this.look({ x: -3.5, y: 8.2 });
      await this.wait(0.75);
    }
    const moving = start !== end;
    if (moving && !this.reduced) for (const actor of actors) actor?.walk();
    await this.transition(moving, phase === 'escape' ? 1.7 : 0.48, t => {
      const advance = start + (end - start) * t;
      actors.forEach((actor, i) => {
        if (!actor) return;
        const p = stairPosition(i, advance);
        actor.root.position.copy(p);
        actor.root.visible = p.x > -9.25;
      });
    });
    for (const actor of actors) actor?.rest();
  }

  async crankGate(id: string, progress: number, animate: boolean) {
    const arm = this.set.getObjectByName('gate-arm'), crank = this.set.getObjectByName('fare-crank');
    if (!arm || !crank) return;
    const actor = this.units.get(id)?.actor, handle = crank.getWorldPosition(new THREE.Vector3());
    actor?.face(handle.x, handle.z, !animate || this.reduced);
    if (animate && !this.reduced) actor?.once('Interact');
    const from = arm.rotation.z;
    await this.transition(animate, 0.44, t => {
      arm.rotation.z = from + (progress * Math.PI / 2 - from) * t;
      crank.rotation.z = 1.04 * Math.sin(t * Math.PI);
    });
  }

  async openExit(animate: boolean) {
    const hatch = this.set.getObjectByName('toll-hatch');
    if (hatch) {
      const glow = this.set.getObjectByName('toll-light');
      await this.transition(animate, 1, t => {
        hatch.position.z = -3.2 * t;
        if (glow instanceof THREE.PointLight) glow.intensity = 4.5 * t;
      });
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
      const draft = carriageDraft(crypt);
      await this.transition(animate, 1.4, t => {
        draft?.(t);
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
    const from = arm?.rotation.z ?? 0;
    const move = (t: number) => {
      if (arm) arm.rotation.z = from + (Math.PI / 2 - from) * t;
      if (left && right) {
        left.position.x = -1.65 * t;
        right.position.x = 1.65 * t;
        this.pull?.(t);
        for (const beam of lightOnFloor) { beam.visible = t > 0; beam.scale.x = t; }
        // Pull clear of the frame before sliding along the carriage.
        left.position.z = right.position.z = Math.min(0.3, t * 3);
      }
    };
    await this.transition(animate, arm ? 0.65 : 1.1, move);
  }

  async stopTram(stopped: boolean) {
    const rollers = this.rollers;
    if (rollers) await this.transition(true, 1.35, t => rollers.brake(stopped ? t : 1 - t));
  }

  async sendLetters(id: string, targets: string[]) {
    if (this.reduced) return;
    const start = this.middle(id);
    const routes = [id, ...targets].map(to => {
      const plane = post('plane'), end = this.middle(to);
      plane.name = 'chain-letter';
      plane.position.copy(start);
      this.world.add(plane);
      return { plane, end };
    });
    try {
      await this.transition(true, 0.79, t => {
        const angle = 2 * Math.PI * t;
        for (const [i, { plane, end }] of routes.entries()) {
          const pos = plane.position.clone().lerpVectors(start, end, t);
          pos.y += Math.sin(t * Math.PI) * (i ? 1.65 : 2.1);
          if (!i) { pos.x += 1.35 * Math.sin(angle); pos.z += 1 - Math.cos(angle); }
          plane.lookAt(pos);
          plane.rotateZ(Math.sin(angle) * 0.55);
          plane.position.copy(pos);
          plane.scale.setScalar(Math.min(1, 6 * t, 6 * (1 - t)));
        }
      });
    } finally {
      for (const { plane } of routes) { plane.removeFromParent(); release(plane); }
    }
  }

  async throwRope(id: string, target: string) {
    const hunter = this.units.get(id)?.actor, prey = this.units.get(target)?.actor;
    if (!hunter || !prey) return;
    const at = prey.root.position;
    hunter.face(at.x, at.z, true);
    hunter.once('Throw');
    await this.transition(true, 0.54, t => prey.ropedBy(hunter, t));
  }

  async liftFare(rogue: string, target: string, silver: number) {
    if (this.reduced) return;
    const start = this.middle(target), end = this.middle(rogue);
    const arc = new THREE.Group(), rim = glow('#c2e8ff', 0.85);
    const coins = Array.from({ length: silver }, () => cyl(arc, 0.12, 0.12, 0.036, start.x, start.y, start.z, rim));
    arc.name = 'loose-fare';
    this.world.add(arc);
    try {
      await this.transition(true, 0.64, t => {
        coins.forEach((coin, i) => {
          const u = Math.min(1, Math.max(0, t * (1 + 0.12 * (silver - 1)) - i * 0.12));
          coin.position.lerpVectors(start, end, u);
          coin.position.y += (4.3 + i * 0.7) * u * (1 - u);
          coin.rotation.set(7 * u, 0.2, i + 5 * u);
          coin.visible = u > 0 && u < 1;
        });
      });
    } finally {
      this.world.remove(arc);
      release(arc);
    }
  }

  shortHinge(id: string, spent: boolean, hero?: string) {
    const root = this.units.get(id)?.actor.root;
    const clips = root?.getObjectByName('burnt-clips'), live = root?.getObjectByName('live-terminals');
    if (!clips || !live) return;
    clips.visible = spent;
    live.visible = !spent;
    if (!hero || this.reduced) return;
    const from = this.middle(hero);
    for (const terminal of live.children) {
      const at = terminal.getWorldPosition(new THREE.Vector3());
      this.effects.lightning([from, at], '#92eaff', 0.43);
      this.effects.sparks(at, '#ffbe53', 12, 2.7);
    }
  }

  jamClock(id: string, jammed: boolean) {
    const fork = this.units.get(id)?.actor.root.getObjectByName('oyster-fork');
    if (fork) fork.visible = jammed;
  }

  async throwFork(hero: string, clock: string) {
    const target = this.units.get(clock)?.actor;
    const fork = target?.root.getObjectByName('oyster-fork');
    if (!fork || !target) return;
    const start = this.middle(hero), end = fork.getWorldPosition(new THREE.Vector3());
    this.units.get(hero)?.actor.face(end.x, end.z, this.reduced);
    if (this.reduced) { fork.visible = true; return; }
    // Share the prop's geometry with its in-flight double.
    const shot = fork.clone();
    shot.visible = true;
    fork.getWorldScale(shot.scale);
    this.world.add(shot);
    try {
      await this.transition(true, 0.5, t => {
        shot.position.lerpVectors(start, end, t);
        shot.position.y += 7 * t * (1 - t);
        fork.getWorldQuaternion(shot.quaternion);
        shot.rotateZ(Math.PI * 2 * t);
      });
      fork.visible = true;
      this.effects.flash(end, '#ffd778', 2, 0.24);
    } finally {
      shot.removeFromParent();
    }
  }

  async throwTicket(hero: string, dog: string) {
    const carrier = this.units.get(dog)?.actor;
    const grip = carrier?.root.getObjectByName('fetch-ticket');
    if (!grip || !carrier) return;
    const start = this.middle(hero);
    carrier.face(start.x, start.z, true);
    const end = grip.getWorldPosition(new THREE.Vector3());
    const paper = transferSlip();
    this.world.add(paper);
    try {
      await this.transition(true, 0.47, t => {
        paper.position.lerpVectors(start, end, t);
        paper.position.y += 6 * t * (1 - t);
        paper.rotation.set(0.35, 5 * t, Math.sin(10 * t) * 0.43);
      });
      grip.visible = true;
    } finally {
      this.world.remove(paper);
      release(paper);
    }
  }

  async setBrakes(count: number, animate: boolean) {
    const brakes = this.set.getObjectsByProperty('name', 'brake-arm');
    const start = brakes.map(arm => arm.rotation.z);
    const close = brakes.filter((arm, i) => i < count && arm.rotation.z < 0);
    if (animate && !this.reduced) {
      for (const arm of close) this.effects.sparks(arm.getWorldPosition(new THREE.Vector3()), '#ff9832', 21, 3.7);
    }
    const { crank, fourth } = this;
    // When the crew sets several brakes together the operator only
    // turns his own once. The ratchet rests in the same position.
    const from = Math.max(count - 1, crank?.turns ?? 0);
    await this.transition(animate && close.length > 0, 0.67, t => {
      const turns = from + (count - from) * t;
      crank?.wind(turns);
      fourth?.wind(turns);
      for (const [i, arm] of brakes.entries()) {
        arm.rotation.z = start[i]! + ((i < count ? 0.61 : -0.61) - start[i]!) * t;
        arm.parent!.getObjectByName('brake-open')!.visible = arm.rotation.z < 0;
        arm.parent!.getObjectByName('brake-set')!.visible = arm.rotation.z >= 0;
      }
    });
  }

  /** Hold the nearest windows over the gap while the narrator speaks. */
  async highTrain(visible: boolean, animate: boolean) {
    let train = this.set.getObjectByName('roof-train');
    if (!train) {
      if (!visible) return;
      train = new THREE.Group();
      train.name = 'roof-train';
      const coach = highCoach();
      for (let i = -1; i <= 1; i++) {
        const car = i ? coach.clone() : coach;
        car.position.x = i * 17.56;
        train.add(car);
      }
      this.set.add(train);
    }
    const consist = train;
    const wheels = consist.getObjectsByProperty('name', 'roof-bogies').filter(o => o instanceof THREE.InstancedMesh);
    const pose = new THREE.Matrix4();
    await this.transition(animate, visible ? 2.25 : 1.95, t => {
      const distance = 58 * (visible ? t - 1 : t);
      consist.position.set(22 - distance, 0.03, 8);
      pose.makeRotationZ(distance / 0.59);
      for (const coach of wheels) rollCoachWheels(coach, pose);
    });
    if (!visible) {
      consist.removeFromParent();
      release(consist);
    }
  }

  async rollTrolley(x: number, animate: boolean) {
    const wagon = this.set.getObjectByName('ballast-wagon');
    if (!wagon) return;
    const wheels = wagon.getObjectsByProperty('name', 'bogie-wheel'), brake = wagon.getObjectByName('brake-wheel');
    const driver = this.units.get('extra-brakeman')?.actor;
    const from = wagon.position.x, delta = (x + 1) * UNIT - from;
    if (animate && driver) driver.once('Interact');
    await this.transition(animate && delta !== 0, 0.8 + Math.abs(delta) / 15, t => {
      wagon.position.x = from + t * delta;
      for (const wheel of wheels) wheel.rotation.z = -wagon.position.x / 0.34;
      if (brake) brake.rotation.y = Math.PI * 2 * t;
      if (driver) driver.root.position.set(wagon.position.x + 0.52, 0.82 + Math.abs(Math.sin(t * 2 * Math.PI)) * 0.04, wagon.position.z);
    });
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
  addMarker(label: string, pos: Pt, height: number, onClick: () => void, model?: string) {
    const el = document.createElement('button'); el.className = 'marker'; el.textContent = label; el.addEventListener('click', onClick);
    const prop = model && this.set.getObjectByName(model);
    const bounds = prop ? new THREE.Box3() : undefined;
    if (prop && bounds) {
      // A collar's center is empty. Use the whole silhouette, excluding hidden
      // parts like a lamp's reflection. These props stay put until the next walk.
      prop.updateWorldMatrix(true, true);
      prop.traverseVisible(part => {
        if (!(part instanceof THREE.Mesh)) return;
        if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
        bounds.union(part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld));
      });
      bounds.expandByScalar(0.15);
    }
    this.overlay.append(el); this.markers.push({ el, at: cellCenter(pos, height), cell: pos, bounds });
    return el;
  }

  /** Publish the pins in their final positions, even on the very first tap. */
  showDestinations(id: string) {
    const actor = this.units.get(id)?.actor;
    if (!actor || !this.markers.length) { this.lookAtUnit(id); return; }
    this.overview = id;
    this.featured = undefined;
    const hero = actor.root.position.clone().setY(actor.height);
    const { x, z, zoom } = explorationFrame(hero, this.markers.map(m => m.at), this.host.clientWidth, Math.max(1, this.host.clientHeight), this.rested);
    this.target.copy(this.goal.set(x, 0, z));
    this.zoomTo = null;
    this.zoom = zoom;
    this.shift.x = this.shift.y = 0;
    this.frameCamera();
    this.camera.position.copy(this.target).add(CAMERA_OFFSET);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
    this.positionMarkers();
  }

  approach() {
    if (!this.overview) return;
    this.overview = undefined;
    this.zoomTo = this.rested;
  }

  private markerLayout: number[] = [];

  private positionMarkers() {
    if (!this.markers.length) return;
    const bounds = this.host.getBoundingClientRect();
    const spots = this.markers.map(({ el, at, bounds: prop }) => {
      const p = this.project(at.clone(), bounds);
      const half = el.offsetWidth / 2;
      return { el, p, x: p.x, y: p.y, half, height: el.offsetHeight, prop };
    });
    // Use the planted root, not the bobbing head bone. Breathing shouldn't
    // move a button out from under a finger.
    const scale = bounds.height / (2 * this.zoom);
    const faces = [];
    // Touch browsers can redirect a tap to a nearby button, even if the
    // canvas is directly under the finger. Give each find room on both sides.
    for (const { prop } of spots) {
      if (!prop) continue;
      const center = prop.getCenter(new THREE.Vector3());
      const p = this.project(center.clone(), bounds);
      const half = Math.max(18, (prop.max.x - center.x) * scale);
      const rise = (prop.max.y - center.y) * Math.cos(PITCH) * scale + 8;
      faces.push({ x: p.x, y: p.y + rise, half, height: rise * 2 });
    }
    for (const { actor } of this.units.values()) {
      if (!actor.root.visible) continue;
      const at = actor.root.position.clone();
      at.y += actor.height * 0.72;
      const p = this.project(at, bounds), half = actor.height * scale * 0.33;
      if (p.x < -half || p.x > bounds.width + half || p.y < -half || p.y > bounds.height + half) continue;
      faces.push({ x: p.x, y: p.y + half, half, height: half * 2 });
    }
    // The fire and the actors keep moving while a player reads the names.
    // Only solve the layout again when something that affects it has changed.
    const layout = [bounds.width, bounds.height, spots.length];
    for (const p of spots) layout.push(p.x, p.y, p.half, p.height);
    for (const p of faces) layout.push(p.x, p.y, p.half, p.height);
    if (layout.length === this.markerLayout.length && layout.every((v, i) => this.markerLayout[i] === v)) return;
    this.markerLayout = layout;
    arrangeMarkers(spots, bounds.width, bounds.height, faces);
    for (const { el, p, x, y, half, height } of spots) {
      // A pin shifted sideways can still point straight at its subject.
      // Only switch to a compass arrow when the tip won't reach.
      const away = !tipReaches(p.x - x, p.y - y, half);
      el.classList.toggle('away', away);
      if (away) el.style.setProperty('--way', `${Math.atan2(p.y - y + height / 2, p.x - x).toFixed(2)}rad`);
      else el.style.setProperty('--tip', `${(p.x - x).toFixed(1)}px`);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  clearMarkers() {
    this.approach();
    for (const m of this.markers) m.el.remove();
    this.markers = [];
    this.markerLayout = [];
  }

  removeUnit(id: string) {
    this.outcomes.remove(id);
    if (id === 'extra-milo' || id === 'extra-biscuit') this.leash = undefined;
    this.arriving.delete(id);
    const u = this.units.get(id);
    if (!u) return;
    if (u === this.leader) this.leader = undefined;
    if (u === this.returnTo) this.returnTo = undefined;
    this.crank?.leave(u.actor);
    this.fourth?.leave(u.actor);
    u.actor.dispose(); u.plate.remove(); u.pointer.remove(); this.units.delete(id);
  }
  setHealth(c: Body, rewind = 0) {
    const u = this.units.get(c.id);
    if (!u) return;
    // Fallen bodies stay visible. Only those still alive can receive a click or healing.
    u.proxy.visible = !c.dead;
    const share = c.hp / c.maxHp;
    u.fill.style.width = `${share * 100}%`;
    u.plate.classList.toggle('low', share < 0.35);
    u.plate.classList.toggle('gone', share <= 0 && u.side === 'foe');
    u.plate.classList.toggle('rewinding', rewind > 0);
    if (rewind > 0) {
      u.plate.style.setProperty('--hp', String(share));
      u.plate.style.setProperty('--rewind', String(rewind));
    }
  }
  private returnTo?: Unit;
  private leader?: Unit;
  setActive(id: string | null) {
    const unit = id ? this.units.get(id) : undefined;
    if (this.returnTo && this.returnTo !== unit) this.returnTo.pointer.hidden = true;
    this.returnTo = unit?.side === 'party' ? unit : undefined;
    for (const u of this.units.values()) if (u.side === 'foe') u.range();
    for (const [k, u] of this.units) { const on = k === id; (u.ring.material as THREE.MeshBasicMaterial).opacity = on ? 1 : 0.5; u.ring.userData.active = on; u.ring.children[0]!.visible = on && u.side === 'party'; if (!on) u.ring.scale.setScalar(1); }
  }
  markLeader(party: readonly { id: string }[]) {
    for (const [i, member] of party.entries()) {
      const u = this.units.get(member.id);
      if (u) u.ring.visible = i === 0;
    }
  }
  hideRing(id: string) { const u = this.units.get(id); if (u) { u.ring.visible = false; } }
  showRing(id: string) { const u = this.units.get(id); if (u) { u.ring.visible = true; } }
  middle(id: string): THREE.Vector3 { const u = this.units.get(id); return u ? u.actor.root.position.clone().setY(u.actor.height * 0.55) : new THREE.Vector3(); }
  place(id: string, p: Pt) { const u = this.units.get(id); if (u) u.actor.root.position.copy(cellCenter(p, 0, u.space)); }

  async intercept(id: string, target: string, source: string | undefined, magic: boolean) {
    const bearer = this.units.get(id)?.actor, ally = this.units.get(target)?.actor;
    if (!bearer || !ally) return;
    const attacker = source ? this.units.get(source)?.actor.root.position : undefined;
    if (attacker) bearer.face(attacker.x, attacker.z, this.reduced);
    if (!magic) {
      const hit = bearer.intercept(ally, attacker, this.reduced);
      if (hit) await this.wait(hit);
    }
    const { burst, move } = impact(magic, this.reduced);
    burst.position.copy(bearer.blockPoint(magic));
    burst.quaternion.copy(this.camera.quaternion);
    this.effects.track(burst, 0.34, move);
  }

  async maneuver(id: string, target: string, move: Maneuver, degree: Degree) {
    const actor = this.units.get(id)?.actor, defender = this.units.get(target)?.actor;
    if (!actor || !defender) return;
    const from = this.middle(id), to = this.middle(target);
    actor.face(to.x, to.z);
    defender.face(from.x, from.z);
    const hit = actor.maneuver(move, to, this.reduced);
    if (!this.reduced) defender.brace(hit, degree < 2);
    await this.wait(hit);
    if (degree >= 2 && move !== 'trip') defender.once('Hit_A');
  }

  async strike(id: string, target: string, attack: Attack, degree: Degree, sound: (cue: 'swing' | 'shot' | 'draw' | 'bolt' | 'bite' | 'sting' | 'surge') => void, second?: { target: string; degree: Degree }) {
    const actor = this.units.get(id)?.actor;
    if (!actor) return;
    const from = this.middle(id), to = this.middle(target);
    if (second) {
      to.lerp(this.middle(second.target), 0.5);
      this.units.get(second.target)?.actor.face(from.x, from.z);
    }
    actor.face(to.x, to.z);
    this.units.get(target)?.actor.face(from.x, from.z);
    const shot = attack.range ? await readyShot(actor, attack, from.distanceTo(to)) : undefined;
    const { hit, trail, biting } = actor.swing(attack, to, second && second.degree > degree ? second.degree : degree, this.reduced, shot?.draw);
    if (second && !this.reduced) this.units.get(second.target)?.actor.brace(hit, second.degree < 2);
    if (!this.reduced) this.units.get(target)?.actor.brace(hit + (shot?.life ?? 0), degree < 2);
    if (!attack.range) {
      const body = actor.look.body;
      sound(biting || body === 'wolf' || body === 'rat' ? 'bite' : body === 'imp' ? 'sting' : body === 'ooze' ? 'surge' : 'swing');
    } else if (shot?.draw) sound('draw');
    if (trail) this.effects.track(trail.blade, trail.life, trail.trace);
    await this.wait(hit);
    if (!shot) return;
    actor.looseArrow();
    try {
      if (this.units.get(id)?.actor !== actor) return;
      sound(attack.model === 'crossbow' ? 'bolt' : 'shot');
      const { flight, move } = shot.launch(from, to, degree < 2, this.reduced);
      this.effects.track(flight, shot.life, move);
      await this.wait(shot.life);
    } finally { shot.restore(); }
  }

  /** Each occupied square is a handhold. Only land on an empty one. */
  async vault(id: string, to: Pt, over?: string, leaving?: string) {
    const unit = this.units.get(id);
    if (!unit) return;
    const { actor, space } = unit;
    const from = actor.root.position.clone(), end = cellCenter(to, 0, space);
    actor.face(end.x, end.z, this.reduced);
    if (this.reduced) { if (!over) actor.root.position.copy(end); return; }
    if (over) {
      end.y = (this.units.get(over)?.actor.height ?? 2) + 0.12;
      actor.vault();
      this.frameAction([from, end.clone().setY(end.y + actor.height)]);
    }
    // Ground-level health bars would cut across the jump. Bring them back on landing.
    const plates = new Set<HTMLElement>();
    for (const who of [id, leaving, over]) {
      const plate = who && this.units.get(who)?.plate;
      if (plate && !plate.hidden) plates.add(plate);
    }
    const ring = unit.ring.visible;
    try {
      for (const p of plates) p.hidden = true;
      unit.ring.visible = false;
      const height = Math.abs(end.y - from.y);
      const duration = 0.28 / this.pace;
      for (let elapsed = 0; elapsed < duration;) {
        elapsed += await this.nextFrame();
        const t = Math.min(1, elapsed / duration);
        actor.root.position.lerpVectors(from, end, t);
        actor.root.position.y += Math.max(0.5, height) * t * (1 - t);
      }
      actor.root.position.copy(end);
    } finally {
      for (const p of plates) p.hidden = false;
      unit.ring.visible = ring;
    }
  }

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

  /** The same little sidestep they learned passing each other at the stove. */
  async passEachOther(first: string, second: string, fire = false) {
    const a = this.units.get(first)?.actor, b = this.units.get(second)?.actor;
    if (!a || !b) return;
    const start = a.root.position.clone(), end = b.root.position.clone();
    const across = end.clone().sub(start);
    const forward = new THREE.Vector3();
    const side = new THREE.Vector3(-across.z, 0, across.x).setLength(fire ? 2 : 0.88);
    if (!this.reduced) for (const actor of [a, b]) fire ? actor.stroll() : actor.walk();
    await this.transition(true, fire ? 1.35 : 0.47, t => {
      const angle = Math.PI * t, f = (1 - Math.cos(angle)) / 2;
      a.root.position.lerpVectors(start, end, f).addScaledVector(side, Math.sin(angle));
      b.root.position.lerpVectors(end, start, f).addScaledVector(side, -Math.sin(angle));
      forward.copy(across).multiplyScalar(Math.sin(angle) / 2).addScaledVector(side, Math.cos(angle));
      a.face(a.root.position.x + forward.x, a.root.position.z + forward.z);
      b.face(b.root.position.x - forward.x, b.root.position.z - forward.z);
    });
    a.root.position.copy(end); b.root.position.copy(start);
    a.face(start.x, start.z, this.reduced); b.face(end.x, end.z, this.reduced);
    a.rest(); b.rest();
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
    this.water.lay(water);
    this.leak?.wet(water);
    this.oil.lay(oil);
  }

  /** Sets these squares on fire, and puts everything else out. */
  burn(cells: Pt[]) {
    release(this.fires); this.fires.clear();
    this.firelight = cells.length ? burningOil(cells) : undefined;
    if (this.firelight) this.fires.add(this.firelight.root);
  }

  wire(cells: Pt[]) {
    if (this.cables) {
      this.cables.root.removeFromParent();
      release(this.cables.root);
    }
    this.cables = cells.length ? liveCables(cells) : undefined;
    if (this.cables) this.world.add(this.cables.root);
  }

  /** Lights the lane an express is about to come down, or puts it out. */
  light(row: number | null, rows: number, width: number) {
    this.track.visible = row !== null;
    if (row === null) return;
    this.track.material.map!.repeat.x = width / 2;
    this.track.scale.set(width * UNIT, 1, rows * UNIT); this.track.position.set((width * UNIT) / 2, 0.042, (row + rows / 2) * UNIT);
  }

  /** Dive under the flagstones and surface beyond the last pillar, in open water. */
  async swimFree(id: string, count: number) {
    const swimmer = this.units.get(id), pilot = this.units.get('extra-pilot');
    if (!swimmer || !pilot) return this.flee(id);
    const { root } = swimmer.actor, from = root.position.clone(), scale = root.scale.clone();
    const skiff = pilot.actor.root, water = skiff.position.clone();
    this.showBoth(id, 'extra-pilot');
    swimmer.actor.walk();
    swimmer.actor.face(water.x, water.z);
    await this.transition(true, 0.46, t => {
      root.position.copy(from);
      root.position.y += Math.sin(t * Math.PI) * 0.44 - 2.1 * t * t;
      root.scale.copy(scale).multiplyScalar(1 - t);
    });
    if (this.units.get(id) !== swimmer || this.units.get('extra-pilot') !== pilot) return;
    pilot.actor.once('Interact');
    tallyLights(skiff, count);
    const at = water.clone().setY(0).add(new THREE.Vector3(-0.9, 0, 3.7));
    this.effects.ring(at, '#64e6ce', 1.4, 0.58);
    swimmer.actor.face(at.x + 10, at.z - 1, true);
    await this.transition(true, 0.61, t => {
      const lift = Math.sin(Math.PI * t);
      root.position.set(at.x - 0.8 + 4.6 * t, -1.6 + 2.2 * lift, at.z - 0.62 * t);
      root.scale.copy(scale).multiplyScalar(Math.min(1, lift * 2.65));
    });
    if (this.units.get(id) === swimmer) this.removeUnit(id);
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
    if (flat && this.cables) {
      const arc = (side: number, height: number) => cellCenter(over, height).add(new THREE.Vector3(side, 0, -side));
      const shoulder = Math.max(0.85, u.actor.height * 0.65);
      this.effects.lightning([arc(-0.65, 0.14), arc(-0.84, shoulder), arc(0, shoulder + 0.3), arc(0.84, shoulder), arc(0.65, 0.14)], '#6ae6ff', 0.55);
      this.effects.ring(cellCenter(over), '#54c9fc', 1.05, 0.46);
    }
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
    if (landing) {
      this.clearCombatText();
      this.landing.position.copy(cellCenter(landing, 0.06));
    }
    const m = new THREE.Matrix4();
    for (const [tint, mesh] of this.cells) {
      let n = 0;
      for (const p of groups[tint] ?? []) { if (n >= 600) break; m.setPosition((p.x + 0.5) * UNIT, 0.045 + (tint === 'hover' || tint === 'path' ? 0.01 : 0), (p.y + 0.5) * UNIT); mesh.setMatrixAt(n++, m); }
      mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  float(id: string, text: string, tone: string) {
    const unit = this.units.get(id);
    if (unit) this.outcomes.show(this.overlay, id, unit, text, tone, 1500 / Math.min(3, this.pace));
  }

  /** Words over somebody's head, kept on the uncovered part of the map. */
  say(id: string, text: string, speaker = false) {
    if (!this.units.has(id)) return;
    const el = document.createElement('div');
    el.className = speaker ? 'bubble speaker-name' : 'bubble'; el.textContent = text;
    this.bubble?.el.remove(); this.overlay.append(el);
    const bubble = { el, id }; this.bubble = bubble; this.follow();
    if (!speaker) setTimeout(() => { el.remove(); if (this.bubble === bubble) this.bubble = null; }, 1200 + text.length * 45);
  }
  /** Turn the people in a conversation toward each other without moving their feet. */
  converse(speaker: string, listener: string, name: string, addressParty = false) {
    const talker = this.units.get(speaker)?.actor, other = this.units.get(listener)?.actor;
    if (!talker) return;
    if (other && other !== talker) {
      const a = talker.root.position, b = other.root.position;
      talker.face(b.x, b.z);
      other.face(a.x, a.z);
      if (addressParty) for (const u of this.units.values()) {
        if (u.side === 'party' && !u.figure && u.actor !== talker) u.actor.face(a.x, a.z, this.reduced);
      }
    }
    this.lookAtUnit(speaker);
    this.goal.y = talker.root.position.y;
    this.say(speaker, name, true);
  }
  clearSpeaker() {
    if (!this.bubble?.el.classList.contains('speaker-name')) return;
    this.bubble.el.remove(); this.bubble = null;
  }
  private speakerSpace(actor: Actor) {
    return Math.max(18, actor.height * 0.45 * this.host.clientHeight / (2 * this.zoom));
  }
  /** Keeps what somebody is saying over their head while either of them moves. */
  private follow() {
    const u = this.bubble && this.units.get(this.bubble.id);
    if (!this.bubble || !u) return;
    const { el } = this.bubble, bounds = this.host.getBoundingClientRect(), i = this.insets;
    const at = this.project(u.actor.root.position.clone().setY(u.actor.root.position.y + u.actor.labelHeight), bounds);
    const height = el.offsetHeight, half = el.offsetWidth / 2 + 8;
    const right = bounds.width - i.right, top = i.top + this.groupClearance() + height + 8;
    // On short screens a clamped name can completely cover the speaker.
    const space = this.speakerSpace(u.actor), speaker = el.classList.contains('speaker-name');
    const x = (side: number) => Math.max(i.left + half, Math.min(right - half, at.x + side * (space + half)));
    const y = (side: number) => Math.max(top, side ? at.y + space + height / 2 : at.y - 14);
    const roomRight = at.x + space + 2 * half < right, roomLeft = at.x - space - 2 * half > i.left;
    let side = 0;
    if (speaker && this.performance?.nameSide !== 'above' && (at.y < top || this.performance?.nameSide)) {
      if (this.performance?.nameSide === 'left') side = -1;
      else if (roomRight) side = 1;
      else if (at.y < top && roomLeft) side = -1;
    }
    // In tight groups the listener can be directly behind the speaker.
    // Sample stable origins so an idle animation can't flip the label back and forth.
    let below = 0;
    if (speaker && !this.performance?.nameSide && y(1) < bounds.height - i.bottom) {
      const faces: Pt[] = [];
      for (const other of this.units.values()) {
        const { root, height } = other.actor;
        if (other === u || !root.visible) continue;
        faces.push(this.project(root.position.clone().setY(root.position.y + height * 0.74), bounds));
      }
      const blocked = (dir: number, bottom = y(dir)) => faces.some(p => Math.abs(p.x - x(dir)) < half && Math.abs(p.y - bottom + height / 2) < height / 2 + 6);
      if (blocked(side)) {
        if (roomRight && !blocked(1)) side = 1;
        else if (roomLeft && !blocked(-1)) side = -1;
        else if (side && at.y >= top - 4 && !blocked(0)) side = 0;
        else {
          // On a narrow phone a long name can span the entire back row.
          // Point up from the speaker's feet if the foreground is clear.
          const bottom = this.project(u.actor.root.position.clone(), bounds).y + 12 + height;
          if (bottom < bounds.height - i.bottom && !blocked(0, bottom)) {
            side = 0;
            below = bottom;
          }
        }
      }
    }
    el.classList.toggle('name-right', side === 1);
    el.classList.toggle('name-left', side === -1);
    el.classList.toggle('name-below', below > 0);
    el.style.left = `${x(side)}px`;
    el.style.top = `${below || y(side)}px`;
  }

  project(v: THREE.Vector3, r = this.host.getBoundingClientRect()): { x: number; y: number } { const p = v.project(this.camera); return { x: ((p.x + 1) / 2) * r.width, y: ((1 - p.y) / 2) * r.height }; }
  screenOf(p: Pt) { return this.project(cellCenter(p)); }

  /** Jolts the camera. Strength is in world units. */
  shake(strength: number) { if (!this.reduced) this.tremor = Math.max(this.tremor, strength); }

  look(p: Pt, now = false) { this.overview = undefined; this.featured = undefined; this.goal.set(p.x * UNIT, 0, p.y * UNIT); if (now) this.target.copy(this.goal); }
  /** Turns the camera to something the story is talking about. `wide` above 1 pulls back to fit more in. */
  survey(p: Pt, wide = 1) {
    this.look(p);
    this.zoomTo = this.rested * wide;
    // A close-up should keep its subject solid even when a hero stands behind it.
    if (wide < 1) this.featured = this.talls.find(t => t.x === this.goal.x && t.z === this.goal.z);
  }
  lookAtUnit(id: string) {
    this.overview = undefined;
    this.featured = undefined;
    const u = this.units.get(id);
    if (!u) return;
    this.goal.copy(u.actor.root.position).setY(0);
    if (u.pointer.classList.contains('leader')) {
      // On a short screen, centering the feet can put the name behind the combat log.
      const height = this.host.clientHeight;
      const above = (height - this.insets.top - this.insets.bottom) / 2;
      const plate = (u.actor.labelHeight - 0.25) * Math.cos(PITCH) * height / (2 * this.zoom);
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
  /** Frame the high point of each sign during the wind-up. A visible tile
   * can still put a bell above its caster behind the log on a small phone. */
  showSigns(id: string, from: THREE.Vector3, targets: THREE.Vector3[], point?: THREE.Vector3) {
    this.frameAction(signCenters(id, from, targets, point));
  }
  private frameAction(points: THREE.Vector3[]) {
    if (!points.length) return;
    const { top, bottom, left, right } = this.insets;
    const h = this.host.clientHeight, scale = h / (this.zoom * 2);
    const margin = Math.max(28, scale * 1.2);
    const roomX = Math.max(0, (this.host.clientWidth - left - right) / 2 - margin);
    const roomY = (h - top - bottom) / 2 - margin;
    const xs: number[] = [], ys: number[] = [];
    for (const point of points) {
      const { x, y } = this.across(point.clone().sub(this.goal));
      xs.push(x);
      ys.push(y - point.y * Math.cos(PITCH) * scale);
    }
    // Pan only as far as needed. Prefer the upper edge when space is tight.
    const dx = Math.min(Math.min(...xs) + roomX, Math.max(0, Math.max(...xs) - roomX));
    const dy = Math.min(Math.min(...ys) + roomY, Math.max(0, Math.max(...ys) - roomY));
    if (dx || dy) this.pan(dx, dy);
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
      if (this.street?.shot) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false };
      else if (fingers.size === 2) { const s = spread(); pinch = { gap: s.gap, zoom: this.zoom }; drag = { x: s.x, y: s.y, moved: true }; }
    });
    addEventListener('pointermove', (e) => {
      if (this.street?.shot) return;
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const at = pinch && fingers.size === 2 ? spread() : { x: e.clientX, y: e.clientY, gap: 0 };
      if (pinch && at.gap) this.setZoom(pinch.zoom * (pinch.gap / at.gap));
      if (drag && fingers.size && (drag.moved || Math.hypot(at.x - drag.x, at.y - drag.y) > (e.pointerType === 'touch' ? 12 : 7))) { drag.moved = true; this.pan(-(at.x - drag.x), -(at.y - drag.y)); this.target.copy(this.goal); drag.x = at.x; drag.y = at.y; }
      else if (e.target === el && e.pointerType !== 'touch') this.onHover(this.pick(e));
    });
    const lift = (e: PointerEvent, tap: boolean) => {
      if (!fingers.delete(e.pointerId)) return;
      if (tap && !this.street?.shot && drag && !drag.moved) this.onClick(this.pick(e), e.button);
      pinch = null;
      const left = [...fingers.values()][0];
      drag = left ? { ...left, moved: true } : null;
    };
    addEventListener('pointerup', (e) => lift(e, e.target === el));
    addEventListener('pointercancel', (e) => lift(e, false));
    /** Otherwise the browser follows a tap with a click, which lands on whatever the tap just opened. */
    el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.street?.shot) this.setZoom(this.zoom * (1 + Math.sign(e.deltaY) * 0.09)); }, { passive: false });
    addEventListener('keydown', (e) => { if (!e.defaultPrevented && !document.querySelector('.modal') && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) this.keys.add(e.key.toLowerCase()); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.keys.clear(); fingers.clear(); drag = null; pinch = null; });
  }

  /** The creature drawn closest to a point on screen, for fingers that land just beside one. */
  nearest(at: { x: number; y: number }, within: number, ok: (id: string) => boolean): string | null {
    let best: string | null = null, gap = within;
    for (const [id, u] of this.units) {
      if (!u.proxy.visible || !ok(id)) continue;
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

  private setZoom(z: number) { this.overview = undefined; this.zoomTo = null; this.zoom = Math.min(26, Math.max(6, z)); this.frameCamera(); }
  /** Narrow screens start further out, so a turn's worth of movement still fits across them. */
  private restZoom() { return 11.5 * Math.min(1.5, Math.max(1, Math.sqrt(1.15 / (this.host.clientWidth / Math.max(1, this.host.clientHeight))))); }

  private pan(dx: number, dy: number) {
    this.overview = undefined;
    const k = (this.zoom * 2) / this.host.clientHeight, right = dx * k * Math.SQRT1_2, down = (dy * k * Math.SQRT1_2) / Math.sin(PITCH);
    this.goal.x = Math.min(this.bounds.w * UNIT, Math.max(0, this.goal.x + right + down));
    this.goal.z = Math.min(this.bounds.h * UNIT, Math.max(0, this.goal.z - right + down));
  }

  private pick(e: PointerEvent): Aimed {
    const r = this.host.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
    const hit = ray.intersectObjects([...this.units.values()].filter((u) => u.proxy.visible).map((u) => u.proxy), false)[0];
    // The driver stands well above the track. A finger on his coat or
    // the brake wheel should reach the trolley, not the floor behind it.
    if (this.units.has('extra-brakeman')) {
      const wagon = this.set.getObjectByName('ballast-wagon');
      if (wagon && (hit?.object.userData.unit === 'extra-brakeman' ||
          (ray.intersectObject(wagon)[0]?.distance ?? Infinity) < (hit?.distance ?? Infinity))) {
        const cell = { x: Math.round(wagon.position.x / UNIT) - 1, y: RAIL_START.y };
        return { cell, unit: null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
      }
    }
    // A tap on the lid projects onto the ground behind the chest.
    if (this.markers.length) {
      const chest = this.chests.find(c => !c.lid.rotation.x && ray.intersectObject(c.body).length);
      if (chest) return { cell: chest.at, unit: null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
      // The drawer pull and the top of a lamp can project several squares
      // behind their feet. Return the same walk as their pin, frontmost first.
      let nearest = hit?.distance ?? Infinity, prop: Pt | undefined;
      const point = new THREE.Vector3();
      for (const { bounds, cell } of this.markers) {
        if (!bounds || !ray.ray.intersectBox(bounds, point)) continue;
        const distance = point.distanceTo(ray.ray.origin);
        if (distance < nearest) { nearest = distance; prop = cell; }
      }
      if (prop) return { cell: prop, unit: null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
    }
    const ground = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    const cell = ground ? { x: Math.floor(ground.x / UNIT), y: Math.floor(ground.z / UNIT) } : null;
    const inside = cell && cell.x >= 0 && cell.y >= 0 && cell.x < this.bounds.w && cell.y < this.bounds.h;
    return { cell: inside ? cell : null, unit: (hit?.object.userData.unit as string | undefined) ?? null, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
  }

  /** Pixels at each edge that panels cover. The camera centers on what is left. */
  setInsets(i: Insets) {
    // The phone reserves space for a possible preview. Give some of it back
    // when someone just upstage of the hero would disappear behind the log.
    // Use the resting scale so pinching and panning never fight this adjustment.
    if (i.covered !== undefined && i.bottom > i.covered) {
      const h = this.host.clientHeight, scale = h / (2 * this.restZoom());
      let bottom = i.bottom;
      for (const { actor, ring } of this.units.values()) {
        if (!ring.visible) continue;
        const upstage = actor.large ? 2 * UNIT : Math.SQRT1_2 * UNIT;
        const above = (actor.labelHeight * Math.cos(PITCH) + upstage * Math.sin(PITCH)) * scale;
        bottom = Math.min(bottom, h - i.top - 2 * above);
      }
      i = { ...i, bottom: Math.max(i.covered, bottom) };
    }
    this.insets = i;
    this.framePerformance();
  }

  // Leave a clear lane outside the pair when the speaker stands on the left.
  private speakerGutter() {
    return this.performance?.nameSide === 'left' && this.bubble ? this.bubble.el.offsetWidth + 16 : 0;
  }

  // In a two-shot the far speaker can be directly under the story controls,
  // even on screens wide enough to leave the centre of the stage clear.
  private groupClearance() {
    return this.performance?.nameSide === 'above'
      ? Math.max(0, (this.insets.controls ?? 0) - this.insets.top) : 0;
  }

  // Reserve a row above a group so changing speakers never shoves another face under the label.
  private speakerRow() {
    return this.groupClearance() + (this.performance?.nameSide === 'above' && this.bubble ? this.bubble.el.offsetHeight + 8 : 0);
  }

  private framePerformance() {
    if (!this.performance) return;
    const { left, right, top, bottom } = this.insets, h = this.host.clientHeight;
    const pixelsPerUnit = this.performance.framing(this.host.clientWidth - left - right - this.speakerGutter(), h - top - bottom - this.speakerRow());
    this.zoomTo = h / (2 * pixelsPerUnit);
  }

  /** Runs on every size change, including a phone being unfolded, which can also change the pixel density. */
  private resize() {
    const rest = this.restZoom(), ratio = rest / this.rested;
    // A fold can land halfway through a move. Scale its destination too,
    // or the camera will drift back to the previous screen's framing.
    this.zoom *= ratio;
    if (this.zoomTo !== null) this.zoomTo *= ratio;
    this.rested = rest;
    this.framePerformance();
    this.renderer.setPixelRatio(this.options.quality === 'high' ? Math.min(2, devicePixelRatio) : 0.75);
    this.renderer.setSize(Math.max(1, this.host.clientWidth), Math.max(1, this.host.clientHeight), false);
    if (this.overview) this.showDestinations(this.overview);
    else this.frameCamera();
  }
  private frameCamera() {
    const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight), unit = (2 * this.zoom) / h;
    // At phone scale a fixed 48px bar can cross two neighboring faces.
    const column = UNIT * Math.SQRT1_2 / unit;
    this.overlay.style.setProperty('--plate-width', Math.max(16, Math.min(48, Math.floor(column) - 2)) + 'px');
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

    if (this.street?.draw(this.renderer, this.host.clientWidth, this.host.clientHeight, this.insets, dt, this.reduced)) return;

    const k = 14 * dt * (this.host.clientHeight / 26), on = (...x: string[]) => x.some((q) => this.keys.has(q));
    const dx = (on('d', 'arrowright') ? 1 : 0) - (on('a', 'arrowleft') ? 1 : 0), dy = (on('s', 'arrowdown') ? 1 : 0) - (on('w', 'arrowup') ? 1 : 0);
    if (dx || dy) this.pan(dx * k, dy * k);
    const instant = this.reduced, ease = instant ? 1 : 1 - Math.exp(-dt * 7);
    if (instant) this.tremor = 0;
    const cut = this.cutCamera;
    this.cutCamera = false;
    this.target.lerp(this.goal, cut ? 1 : ease);
    if (this.zoomTo !== null) {
      this.zoom += (this.zoomTo - this.zoom) * (instant || cut ? 1 : 1 - Math.exp(-dt * 3));
      if (Math.abs(this.zoom - this.zoomTo) < 0.02) this.zoomTo = null;
      this.frameCamera();
    }
    const want = { x: (this.insets.left - this.insets.right + this.speakerGutter()) / 2, y: (this.insets.top - this.insets.bottom + this.speakerRow()) / 2 };
    // Leave room for the speaker’s face and name even when the choices fill most of the screen.
    if (this.bubble?.el.classList.contains('speaker-name') && !this.performance?.nameSide) {
      const actor = this.units.get(this.bubble.id)?.actor;
      if (actor) {
        const room = this.host.clientHeight - this.insets.top - this.insets.bottom;
        const head = actor.labelHeight * Math.cos(PITCH) * this.host.clientHeight / (2 * this.zoom);
        const name = this.bubble.el.offsetHeight + 8;
        const above = name + head + 14;
        // A cut to a prop can already put the speaker near the bottom edge.
        // Don't reserve headroom twice and push their body under the text.
        const offset = Math.max(0, this.across(actor.root.position.clone().sub(this.goal)).y);
        want.y += Math.max(0, Math.min(room - 10, above) - room / 2 - offset);
        // If the name won't fit above a close-up, give it just enough room
        // on the right. Leave deliberate pans and two-person shots alone.
        if (room - 10 < name + head && actor.root.position.equals(this.goal)) {
          const width = this.host.clientWidth - this.insets.left - this.insets.right;
          const space = this.speakerSpace(actor);
          const beside = space + this.bubble.el.offsetWidth + 18;
          if (beside + space <= width) want.x -= Math.max(0, beside - width / 2);
        }
      }
    }
    if (cut) { Object.assign(this.shift, want); this.frameCamera(); }
    else if (Math.abs(want.x - this.shift.x) + Math.abs(want.y - this.shift.y) > 0.5) { this.shift.x += (want.x - this.shift.x) * ease; this.shift.y += (want.y - this.shift.y) * ease; this.frameCamera(); }
    this.camera.position.copy(this.target).add(CAMERA_OFFSET);
    this.camera.lookAt(this.target);
    if (this.tremor > 0.005) { this.camera.position.x += Math.sin(t * 71) * this.tremor; this.camera.position.y += Math.sin(t * 93) * this.tremor; this.tremor *= Math.exp(-dt * 9); }
    this.camera.updateMatrixWorld();
    this.closeup?.tick(this.camera, this.host.clientWidth, this.host.clientHeight, this.insets, dt, instant);
    this.follow();

    // Read the viewport once before writing any transforms. Health bars are hidden outside combat.
    const bounds = this.grid?.visible ? this.host.getBoundingClientRect() : null;
    const arrows: Pt[] = [];
    const masks: { x: number; y: number; w: number; h: number }[] = [];
    const scale = bounds ? bounds.height / (2 * this.zoom) : 0;
    if (bounds) for (const cue of this.effects.root.children) {
      if (!(cue instanceof CastSign) || !cue.mask || !cue.visible) continue;
      const p = this.project(cue.center.clone(), bounds);
      const bar = Math.max(8, Math.min(24, scale * UNIT * Math.SQRT1_2 / 2));
      masks.push({ x: p.x, y: p.y, w: bar + cue.mask.w * scale, h: 6 + cue.mask.h * scale });
    }
    // Reserve space for the active hero and the objective regardless of model load order.
    if (bounds && this.returnTo) this.point(this.returnTo, arrows, bounds);
    if (bounds && this.leader && this.leader !== this.returnTo && !this.leader.plate.hidden) this.point(this.leader, arrows, bounds);
    for (const [id, u] of this.units) {
      u.actor.tick(dt * Math.min(4, this.pace), instant, dt);
      if (u.ring.userData.active) u.ring.scale.setScalar(instant ? 1.08 : 1.08 + Math.sin(t * 4) * 0.06);
      if (!bounds || u.plate.hidden) continue;
      const p = this.project(u.actor.root.position.clone().setY(u.actor.labelHeight - 0.25), bounds);
      if (masks.length || u.plate.style.visibility) {
        const covered = masks.some(m => Math.abs(p.x - m.x) < m.w && Math.abs(p.y - m.y) < m.h);
        u.plate.style.visibility = covered ? 'hidden' : '';
      }
      if (this.outcomes.active) {
        const half = Math.max(8, Math.min(24, scale * UNIT * Math.SQRT1_2 / 2), scale * u.actor.look.scale * 0.72);
        this.outcomes.mark(id, p, half, (u.actor.labelHeight - 0.25) * Math.cos(PITCH) * scale);
      }
      u.plate.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      if (u.side === 'foe' && u !== this.leader) this.point(u, arrows, bounds);
    }
    if (bounds && this.outcomes.active) {
      // A hit from a reaction can still be floating above the caster when the spell lands.
      for (const cue of this.effects.root.children) {
        if (cue instanceof CastSign && cue.visible) arrows.push(this.project(cue.center.clone(), bounds));
      }
      this.outcomes.place(bounds, this.insets, arrows, this.leader?.plate.querySelector<HTMLElement>('.target-name'), this.bubble?.el);
    }
    this.leash?.();
    this.positionMarkers();
    this.cable?.();
    this.records?.(dt * this.pace, t, instant);
    this.cables?.tick(t, instant);
    this.firelight?.tick(t, instant);
    this.recorded.tick(t, instant);
    this.track.material.opacity = instant ? 0.92 : 0.85 + Math.sin(t * 5) * 0.14;
    this.dawn?.tick(dt, instant);
    this.crank?.tick();
    this.fourth?.tick();
    this.rooftop?.tick(t, !instant && this.units.has('extra-sanjay'));
    this.satchel?.tick();
    this.calls?.tick();
    this.washers?.tick(t, instant);
    this.locks?.tick(t, dt, instant);
    this.orchard?.tick(dt, instant);
    this.ford?.tick();
    this.performance?.tick(dt, instant);
    for (const f of this.flicker) f.light.intensity = instant ? f.base : f.base * (0.93 + Math.sin(t * 7 + f.seed) * 0.04 + Math.sin(t * 17 + f.seed * 3) * 0.03);
    if (!instant) { this.steam?.(t); this.dust?.(t); }
    this.mail?.tick(t, dt, instant);
    this.mist?.(dt, instant);
    this.leak?.tick(t, instant);
    this.patrons?.tick(dt, instant);
    this.camp?.tick(t, instant);
    this.woods?.tick?.(t, instant);
    this.mall?.tick(t, instant);
    this.barley?.tick(t, dt, instant);
    if (!instant) this.gate?.tick(t);
    if (!instant && this.reflections) this.reflections.offset.set((this.reflections.offset.x + dt * 0.018) % 1, Math.sin(t * 0.49) * 0.024);
    if (!instant) this.breeze?.(t);
    if (!instant) this.terrapin?.swim(t);
    if (!instant) this.brightTails?.(t);
    if (!instant) this.flood?.(t, dt);
    this.printing?.(dt, instant);
    this.longDistance?.tick(t, instant);
    if (!instant) this.glass?.(dt);
    if (!instant) this.rollers?.tick(dt);
    this.washing?.tick(t, dt, instant);
    if (!instant) this.river?.tick(dt);
    if (!instant && this.rain) this.rain.offset.y = (this.rain.offset.y + dt * 0.62) % 1;
    if (this.alertLights?.visible) this.alertLights.material.opacity = instant ? 0.82 : 0.55 + 0.43 * Math.sin(t * 3.5);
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
    // The extra clearance for the arrow itself isn't a panel. A rider standing
    // just below the party strip is still visible in that space.
    const visibleY = Math.max(i.top + 26, Math.min(bottom, p.y));
    // A tall foe can still be targeted above a lesson that covers its feet.
    // Don't put an arrow over its body and intercept the player's strike.
    const head = p.y - Math.max(0, u.actor.height - 0.8) * Math.cos(PITCH) * bounds.height / (2 * this.zoom);
    const x = Math.max(left, Math.min(right, p.x));
    const away = Math.hypot(p.x - x, Math.max(0, head - visibleY, visibleY - p.y)) > 20;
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
    const free = (q: Pt) => q.x >= left && q.x <= limit(q.y) && q.y >= top && q.y <= bottom &&
      arrows.every(a => Math.abs(a.x - q.x) >= 44 || Math.abs(a.y - q.y) >= 44);
    let at = choices.sort((a, b) => distance(a) - distance(b)).find(free);
    // The action bar can leave only two or three slots down a phone's side.
    // Wrap around the nearer corner while keeping the arrow pointed at the foe.
    if (!at && vertical) {
      for (const row of [top, bottom]) {
        for (let n = 1; n <= arrows.length; n++) {
          const q = { x: x === left ? left + 45 * n : limit(row) - 45 * n, y: row };
          if (!free(q)) continue;
          if (!at || distance(q) < distance(at)) at = q;
          break;
        }
      }
    }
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
      const featured = p === this.featured || p.object === this.performance?.featured;
      const hiding = !featured && [...this.units.values()].some(({ actor }) => {
        if (!actor.root.visible) return false;
        const dx = p.x - actor.root.position.x, dz = p.z - actor.root.position.z;
        const along = (dx + dz) * Math.SQRT1_2, across = Math.abs(dx - dz) * Math.SQRT1_2;
        return along > 0.2 && along < p.reach && across < p.wide;
      });
      const want = hiding ? 0.28 : 1;
      if (Math.abs(p.opacity - want) < 0.01) continue;
      p.opacity += (want - p.opacity) * (featured ? 1 : Math.min(1, dt * 8));
      for (const m of p.materials) { m.opacity = p.opacity; m.depthWrite = p.opacity > 0.6; }
    }
  }

}

/** Milliseconds between frames while the player is thinking. Phones get hot otherwise. */
const IDLE_FRAME = 1000 / 31;

const LIGHT_OFFSET = new THREE.Vector3(-0.83, 0, 0.35);

function lightOrb() {
  const root = new THREE.Group();
  root.name = 'light-orb';
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: '#fffbd7', toneMapped: false }));
  core.name = 'light-core';
  const glow = { map: haloTexture().clone(), color: '#ffcc57', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  const halo = new THREE.Sprite(new THREE.SpriteMaterial(glow));
  halo.scale.setScalar(1.65);
  core.position.y = halo.position.y = 1.38;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ ...glow, opacity: 0.45 }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.39, 32), new THREE.MeshBasicMaterial({ color: '#ffe598' }));
  pool.rotation.x = ring.rotation.x = -Math.PI / 2;
  pool.position.y = ring.position.y = 0.055;
  root.add(core, halo, pool, ring);
  return root;
}


let halo: THREE.Texture | undefined;
function haloTexture() {
  if (halo) return halo;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#ffff'); grad.addColorStop(0.3, '#fff6'); grad.addColorStop(1, '#fff0');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return (halo = new THREE.CanvasTexture(c));
}
