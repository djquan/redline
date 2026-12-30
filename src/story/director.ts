import type { Gift as LoftGift } from './services';
import type { SupperList } from './guest-list';
import type { End } from './letters';
import type { Shift } from './shifts';
import type { Counter } from './night-counter';
import type { WorkCar } from './work-car';
import type { Permission } from './permission';
import type { WindowSign } from './window-sign';
import type { Charcoal } from './charcoal';
import type { SnailShot } from './snail-siding';
import type { Welcome } from './welcome';
import type { Letter, PaperBird } from './paper-birds';
import type { WhalePage } from './lending-library';
import type { SleeveArt } from './mornings';
import type { Sleeve } from '../rules/memory-belt';
import type { Gift, Service } from './services';
import type { PhotoBack, SchoolBack } from './photograph';
import type { Neighbor, StreetName } from './street-names';
import type { BedStory } from './blue-house';
import type { Aid } from './aid';
import type { Line } from './plover';
import type { Recipe } from './recipes';
import type { Stamp } from '../rules/stamps';
import type { TimeSheet } from '../rules/time-cards';
import type { CampDetail } from '../world/camp';
import type { Spoils } from './pack';
import type { Fare } from '../rules/meter';
import type { Twist } from '../rules/twists';
import type { Creature } from '../rules/creature';
import type { Skill } from '../rules/core';
import type { Pt } from '../rules/grid';
import type { Signal } from '../rules/signals';
import type { Goal } from '../rules/encounter';
import type { Cast } from '../rules/monster';
import type { Load } from './hill-map';
import type { Look } from '../rules/look';
import type { Hotspot } from '../game/explore';
import type { TimeOfDay } from '../world/scenes';
import type { Mate, World } from './world';

export type StoryCue = 'glass-taps' | 'seat-taps' | 'all-clear' | 'two-rings' | 'ringback' | 'service' | 'bell' | 'knock' | 'watch' | 'doors' | 'answer';
export interface CampShot { companion: Mate; moment: 'ask' | 'stay' | 'friends' | 'part' }
export interface KnotsShot { knots: [Mate, Mate]; moment: 'thread' | 'offer' | 'reply' | 'bound' | 'vouch' | 'confirm' | 'hold' | 'alone' }
export interface CookingShot { cooks: Recipe['cooks']; speaking: Mate }
export interface SupperShot { meal: Recipe['id'] | undefined; moment: 'gate' | 'steam' | 'stay' }
export type ClosingTime = { closing: 'hearth' | 'shunned' } | { closing: 'shoulder' | 'hands' | 'strangers'; friend: Mate };
export type LastOrder = 'untouched' | 'empty' | 'another' | 'reluctant';
export interface LampShot { lamp: true; stamp?: Stamp }
export interface GameShot { toy: string; title: string; rule: string; stamp?: Stamp }
export interface ReceiptShot { receipt: string; silver: number; note: string; stamp?: Stamp }
export interface Parting { parting: Mate; beat: 'plead' | 'offer' | 'answer' }
export type Farewell = Exclude<Mate, 'brannoch'> | 'ray' | 'vell';
export type FetchShot = 'fetch-boy' | 'fetch-roll' | 'fetch-bluff' | 'fetch-pear';
export type Survey = 'write' | 'pip' | 'lift';
export type Homecoming = 'shoes' | 'catch' | 'hold' | 'tip' | 'reply' | 'minute';
export type BellBeat = 'hat' | 'whistle' | 'joke' | 'both' | 'aunt' | 'duties' | 'saturday' | 'room' | 'see' | 'yes' | 'birdie' | 'inspect' | 'left' | 'afford' | 'pocket' | 'count' | 'careful';
export type Rig = 'bite' | 'blocked' | 'clear' | 'wash-jaw' | 'line' | 'crane' | 'brace' | 'key' | 'break';
export interface HourShot { appointment: Mate; greeting?: 'hand' | 'sign'; answer?: string }
export type ErrandItem = 'maren' | 'pip' | 'ilyrene' | 'brannoch';
export type PressShot = 'press-class' | 'press-turn' | 'press-children' | 'press-shoe' | 'press-rule' | 'press-years' | 'press-elbow' | 'press-tooth';
export interface MillBank { bank: 'water' | 'towels' | 'gate' | 'sela' | 'niece' | 'pella' | 'bus' }
export type DismissalBeat = 'clock' | 'salt' | 'called' | 'amos' | 'door' | 'dog' | 'chin' | 'name' | 'ow' | 'tooth' | 'double';
export type StepBeat = 'arrival' | 'pass' | 'hat' | 'watch' | 'book' | 'pocket' | 'rail' | 'hand' | 'wait' | 'blocks' | 'pear' | 'down' | 'landed';
export type SaltBeat = 'stop' | 'recognition' | 'feet' | 'boots' | 'edge' | 'witness' | 'lower' | 'regret' | 'listen' | 'decoy' | 'order' | 'salute' | 'kite' | 'hook';
export type HillBeat = 'weddings' | 'last-train' | 'sleeve' | 'portrait' | 'bins' | 'ewes' | 'mind-cart' | { freight: Load; sledge: boolean };
export type CommonBeat = 'cry' | 'boots' | 'register' | 'reply' | 'count' | 'sela' | 'coat' | 'mark' | 'crew' | 'cart' | 'shallow' | 'thimble';
export type MillYard = 'pot' | 'gap' | 'wash' | 'hook' | 'rope' | 'mother' | 'winch' | 'nest';
export interface MillArrival { arriving: { adult: Required<Speaker>; child?: Required<Speaker> }[]; pears: boolean }
export interface YardShot { yard: 'arrive' | 'birdie' | 'track' | 'nico' | 'ask' | 'promise' | 'pip' | MileSignal }
export interface DrivingShot { driving: 'press' | 'lift' | 'ready' | 'hold' | 'raise' | 'raised' | 'hands' | 'blocks' | 'catch'; blocks?: boolean; atZero?: boolean }
export type NicoLesson = 'ink' | 'vault' | 'bell' | 'race' | 'map' | 'glass' | 'ticket';
export type CounterShot = 'file-counter' | 'file-nico' | 'file-teacher';
export type FileShot = { reliefRule: 'slip' | 'match' | 'whole' };
export type ConcourseBeat = 'admit' | 'nod' | 'mum' | 'laugh' | 'answer' | 'nico' | 'paste' | 'pocket' | 'notice';
export type BirthdayBeat = 'cap' | 'by-cake' | 'rings' | 'score' | 'flight' | 'cake' | 'eight' | 'one';
export type PorterBeat = 'key' | 'rope' | 'plaque' | LoftGift;
export type LectureShot = 'vell-writing' | 'on-the-stairs' | 'by-the-rail' | 'through-the-slate';
export type ActingShot = { movingDay: 'door' | 'strip' | 'plank' } | LectureShot | { porter: PorterBeat } | 'supper-list' | 'round-window' | { birthday: BirthdayBeat } | { concourse: ConcourseBeat } | { dismissal: DismissalBeat } | { stepDown: StepBeat } | { salt: SaltBeat } | { hill: HillBeat } | { common: CommonBeat } | { millYard: MillYard } | MillBank | MillArrival | YardShot | DrivingShot | 'two-coats' | 'pear-bite' | 'brake-trial' | 'brake-lamps' | 'wait-for-bells' | CounterShot | { drill: NicoLesson; reply?: boolean } | PressShot | 'last-turn' | 'file-key' | 'slick-stairs' | 'type-case' | 'lift-rack' | 'plate-address' | 'lunch-tray' | 'ada-calls' | 'nurse-chair' | 'excuse-me' | 'ada-found' | 'press-locks' | 'unlock-lid' | 'press-brake' | 'return-proof' | 'spare-key' | 'ink-warning' | { classSlip: 'press' | 'white' | 'blue' } | { classroom: 'fit' | 'splice' | 'knob' | 'turn' | 'catch' | 'loop' | 'wait' | 'mirror' | 'key' } | 'bell-ready' | 'bell-pull' | 'tram-pass' | { yardPaper: 'torn' | 'free' } | { yardPaper: 'ticket'; red: boolean; express: boolean } | 'chalk-lace' | 'chalk-front' | 'chalk-back' | 'chalk-trail' | 'chalk-toes' | 'chalk-tracker' | 'chalk-verse' | 'chalk-star' | 'chalk-pair' | 'chalk-song' | 'chalk-gap' | 'shoe-type' | 'shoe-clay' | 'key-in-glass' | 'class-pair' | 'class-three' | 'recognition' | { errand: ErrandItem } | 'two-left-hands' | 'call-platform' | 'call-twins' | 'cut-ready' | { tooth: 'paid' | 'both' | 'test' | 'ask' | 'hours' } | 'write-em' | { ride: Exclude<Line, 'silver'> } | { gateSeconds: 50 | 59 | 60 | 75 } | 'twenty-miles' | 'keyhole' | 'thirteen' | 'last-minute' | 'ray-arrives' | 'ray-pet' | 'ray-bell' | 'ray-flick' | HourShot | 'one-more' | 'woolly-hat' | 'scratch-ears' | 'read-hand' | 'off-the-glass' | 'say-goodbye' | 'sixth-jar' | 'lend-car' | 'mirror-hands' | 'em-changes' | 'you-change' | 'porter-call' | 'little-laugh' | 'wet-scarf' | 'loose-wire' | { shiftLead: 'alba' | 'kavi' | 'luz' } | 'bed-list' | 'joe-looks-up' | 'clinic-queue' | 'quiet-line' | 'roof-call' | 'ease-off' | 'look-down' | 'lunch-hoist' | 'winding-brake' | 'sanjay-wave' | 'trouser-pocket' | 'sock-in-glass' | { schoolBell: 'listen' | 'drive' | 'class' } | 'last-step' | 'cat-waits' | 'window-wave' | 'diver-taps' | 'alba-taps' | 'snail-ticket' | 'market-plug' | 'market-call' | 'market-father' | { rig: Rig } | { bells: BellBeat } | 'clay-trail' | 'rude-bits' | 'hatch-keys' | 'meet-luz' | 'meet-may' | 'may-list' | 'bag-may' | 'bag-luz' | 'bag-sylvie' | { pedalBlocks: 'stamp' | 'fit' | 'keep' } | 'clancy-home' | 'clancy-lead' | 'pocket-fares' | 'hound-ticket' | { lift: 'coin' | 'drop'; returning: boolean } | 'matching-hands' | 'height-rubbing' | 'cat-shoes' | 'clock-roll' | 'reversed-roll' | { reunion: 'sylvie' | 'father' | 'collar'; letter?: Letter } | { homecoming: Homecoming } | { kitchen: Line[]; raised: boolean } | FetchShot | 'joes-fork' | 'still-hot' | 'measure-ada' | 'empty-setting' | 'peel' | 'salt-please' | 'twelfth-bowl' | 'twelve-lines' | 'read-back' | 'floorboards' | 'house-price' | 'hearing-phone' | 'hearing-bell' | 'show-of-hands' | 'an-lunch' | 'an-address' | 'an-bard' | 'first-class' | 'map-lesson' | 'sum-lesson' | 'fox-glove' | 'tap-reply' | 'star-reply'
  | 'violet-reads' | 'len-reads' | 'violet-replies' | 'late-edition' | 'whistle-home'
  | 'pike' | 'pike-lit' | 'pike-oil' | { eleven: string[] } | { pulling: string[] } | { secondPrint: Mate } | 'on-three' | 'first-bed' | 'bed-asleep' | 'first-archer' | 'chalk-road' | 'blue-slate' | { artists: readonly [Mate, Mate] } | 'local-board' | { wave: string } | ClosingTime | { longTable: Mate[] } | 'one-drink' | { ale: LastOrder } | { atKettle: Recipe['id'] } | KnotsShot | CampShot | CookingShot | SupperShot | 'watch-floor' | 'clean-boots' | 'tracker' | 'dent' | 'salute' | 'chair'
  | 'dry-bank' | 'spotted-fish' | 'room-for-two' | 'bank-supper' | 'bench-supper'
  | 'aldis' | 'under-gate' | 'find-wren' | 'hess' | 'bran' | 'take-stock' | 'last-touch'
  | 'still-up' | 'shout' | 'the-order' | 'shout-lass' | 'drop-it'
  | 'names-at-the-wall' | 'notebook' | 'in-ink' | 'signature' | 'apology' | 'thesis' | 'five-fingers' | 'hat-off'
  | { neighbor: Neighbor } | 'len' | 'violet' | 'between-seats' | 'by-window' | 'a-story' | 'sisters' | 'neecy' | 'off-the-clock'
  | 'for-marcus' | 'for-denise' | 'another-denise' | 'missed-dinner'
  | 'cousins' | 'two-notes' | Parting | { farewell: Farewell } | { watch: 'lit' | 'dark' }
  | 'six-wardens' | 'third-track' | 'other-half' | 'roll-it-out' | 'permit-for-that' | 'honest-hat' | 'know-you' | 'flash-of-red' | 'there-you-are' | 'the-other-cup' | 'at-the-bridge' | 'come-here' | 'on-her-palm'
  | 'cold-pocket' | 'pips-badge' | 'one-way' | 'chocolate-coin'
  | 'read-peaches' | 'leon-board' | 'dog-record' | 'veras-shift' | 'rosas-maps' | 'breakfast-sleeve' | 'last-crumb' | 'snagged-hem' | 'ward-pressure' | 'night-clerk' | 'adas-bench' | 'pear-key' | 'left-at-the-phone' | 'dial-home' | 'pick-up' | 'yes-love' | 'the-kitchen' | 'nine-seconds' | 'hang-up' | 'yard-line'
  | 'lunch-note' | 'phone-plate' | 'claim-form' | 'matched-claim' | 'dance-card' | 'orchard-envelope' | 'orchard-note' | 'dance-hob' | 'dance-you'
  | 'nell-envelope' | 'pencil-rubbing' | 'brass-catch'
  | 'tie-tag' | 'goodbye-rita' | 'riders-out' | 'once-more' | 'found-tag' | 'stranger'
  | 'paid-already' | 'no-pulse' | { atPool: Mate } | 'on-a-nail' | 'between-bones' | 'nobody-came' | 'ring-of-keys' | 'check-route' | 'on-the-step'
  | 'pin-relief' | 'any-night' | 'step-aside' | 'go-look' | 'driver-salute' | 'last-call'
  | 'mending' | 'hammer-stops' | 'face-down'
  | 'sit-close' | 'three-cups'
  | 'third-cup' | 'tea-for-two' | 'sip' | 'shared-sip' | 'hessa-cup' | 'cup-by-the-fire' | 'red-wool'
  | 'across-camp' | 'red-scarf' | 'the-child' | 'sit-down' | 'walk-home'
  | 'glass' | 'chip' | 'at-the-gate' | 'plate-message' | 'lend-phone' | 'empty-cup' | 'call-back' | 'voice-note' | 'returned-phone' | 'listen-again' | 'gray-coat' | 'collar-tag' | 'timetable' | 'broken-wave' | 'hand-crank' | 'gate-up' | 'listening' | 'finished-wave' | 'reply-jo' | 'return-shoe' | 'lost-shoe' | 'verses' | 'sole' | 'bells' | 'promise' | 'sleeve' | 'chant' | 'strap' | 'register' | 'route-end' | 'ink-blot' | 'warning' | 'first' | 'erased';
export type NewspaperShot = { thursday: string; publicCall: boolean } | 'window-note' | { latePaper: [string, string] };
export type RollBook = 'faces' | 'maps' | 'sums' | 'pupil' | 'tutor';
export type SeedPrint = 'coffee' | 'bag' | 'seed' | 'bread' | 'flower';
export type PaySlip = { paySlip: string; copy: 'pencil' | 'book' | 'door' };
export type StationPrint = 'fee' | 'bike' | 'bell' | 'reply-bike' | 'reply-bell' | 'selas-mill' | { lecturer: string };
export type SundayShot = 'case' | 'carton' | 'boat' | 'saturday' | 'home';
export type ProofSide = 'front' | 'back' | 'rubbing';
export type PrinterShot = { pica: 'heel' | 'land' | 'crumb' | 'type' | 'proof' | 'apprentice' };
export type MailShot = { mail: 'pinned' | 'free' | 'torn' | 'open' };
export type MileSignal = 'mirror' | 'hand' | 'wire' | 'rope';
export type CupHandle = 'broken' | 'loop' | 'ear';
export type Hem = 'hem-water' | 'hem-safe';
export type BootShot = 'lefts' | 'swap' | 'mended' | 'spare' | 'green';
export type CaseShot = { luggage: 'sort' | 'march' | 'tonic' | 'paw' | 'sleeve' | 'boot' } | { luggage: 'sign'; symbol: Welcome };
export type PennyShot = { penny: 'offer' | 'choose' | 'kept' | 'sent' };
export type StoryShot = { paidFare: Line } | { threshold: 'beckon' | 'answer' | 'stairs' } | { supperBill: string; paid: boolean } | 'sylvie-wedge' | 'club-menu' | 'porchlight-packet' | 'adas-lunch' | 'borrowed-pencil' | { invitation: SupperList } | 'notify-cars' | 'birth-book' | 'sela-stitches' | 'mill-silk' | 'mill-purse' | { luggageLock: string[] } | { trainKeepsake: End } | FileShot | 'paper-bridge' | 'kitchen-picture' | { filedLabel: 'paw' | 'blank' | 'signed' } | 'printers-cuff' | { typeNotice: 'bike' | 'bell' } | 'parcel-tag' | 'fee-note' | 'w-index' | 'low-fell-board' | PennyShot | 'school-names' | 'school-roll' | 'flowers-ledger' | 'flowers-ticket' | { shiftBoard: Shift | null } | { callerSlip: string } | 'tooth-receipt' | 'sylvie-label' | 'sylvie-tape' | 'call-received' | 'blue-sailboat' | 'last-drop' | 'eleven-sneezes' | { chairs: readonly [string, string] } | 'two-lines' | 'picked-line' | 'first-caller' | 'six-fingers' | 'five-back' | 'cleaning-bill' | 'first-catch' | 'weighed-fish' | { shoes: BootShot } | CaseShot | { hem: Hem | 'hem-left' | 'tap'; sewn?: boolean } | 'separate-copies' | 'bag-contents' | 'claim-37' | 'postman-letter' | 'both-forms' | 'bag-corner' | 'bag-signed' | 'matching-fives' | { survey: Survey; reading: boolean } | { underTable: CupHandle } | { bellCup: CupHandle; picnic?: boolean } | { mileSignal: MileSignal } | MailShot | ActingShot | PrinterShot | { proof: ProofSide | 'turn' } | Charcoal | SnailShot | { earlySunday: SundayShot } | { nightRegister: 'lecture' | 'beds' | 'taps'; borrowed: boolean } | { flagman: 'flagman-print' | 'empty-print' } | { hillMap: Load } | { stationPrint: StationPrint } | { bird: PaperBird } | { whale: WhalePage } | 'shift-insoles' | 'noon-card' | 'four-fares' | 'street-map' | { sleeve: SleeveArt } | 'truck-book' | { permission: Permission } | { windowSign: WindowSign; complete: boolean } | { homeGlass: 'ink' | 'clock'; mark?: WindowSign } | { cakeNote: string; signed: string; mark?: WindowSign } | PaySlip | { barley: SeedPrint } | { rollBook: RollBook } | { stone: string } | { nameTape: 'inside' | 'outside' } | { airMail: string; from?: Mate } | { palm: string } | NewspaperShot | { crossword: 'blank' | 'light' | 'steps' } | 'first-snow' | { delaySlip: string } | { photoBack: PhotoBack | SchoolBack } | { register: StreetName[] } | GameShot | ReceiptShot | { rescueTicket: [string, string] } | LampShot | { request: string };
export type StreetShot = 'glove' | 'star-glove' | 'first-rain' | 'last-car' | 'clearing' | 'pulse';
/** Change the framing between pages while keeping the whole speech one save point. */
export type Cut = { line: number; at: Pt; wide: number; reveal?: StoryObject; insert?: { line: number; shot: StoryShot } }
  | { acting: StoryShot }
  | { shots: readonly (StreetShot | null)[] }
  | { photograph: Look[]; location?: 'birthday' | 'school' | 'ada' }
  | { keepsakes: readonly Mate[]; pending: readonly Mate[] };
const greenMoves = ['pear-arrives', 'pear-turns', 'pear-straight', 'pear-dives', 'pear-sips', 'drawer-out', 'drawer-in', 'floor-home'] as const;
export type GreenMove = typeof greenMoves[number];
export function isGreenMove(item: string): item is GreenMove { return greenMoves.some(move => move === item); }

const blueMoves = ['choir-breath', 'flap-sticks', 'flap-free', 'flap-open', 'choir-sing', 'choir-miss', 'choir-sprat', 'choir-rest', 'chair-afloat', 'ward-reserve', 'pump-on'] as const;
export type BlueMove = typeof blueMoves[number];
export function isBlueMove(item: string): item is BlueMove { return blueMoves.some(move => move === item); }

const sudsMoves = ['washer-quiet', 'found-socks', 'sock-quarter', 'snail-reward', 'eighth-train'] as const;
export type SudsMove = typeof sudsMoves[number];
export function isSudsMove(item: string): item is SudsMove { return sudsMoves.some(move => move === item); }

const roofMoves = ['roof-hot', 'roof-mild', 'roof-bandstand', 'roof-change', 'roof-mended', 'roof-half', 'roof-cooks', 'roof-walkers', 'roof-last'] as const;
export type RoofMove = typeof roofMoves[number];
export function isRoofMove(item: string): item is RoofMove { return roofMoves.some(move => move === item); }

export type BagLocation = 'schoolbag-may' | 'schoolbag-luz' | 'schoolbag-sylvie' | 'schoolbag-cart';
export function isBagLocation(name: string): name is BagLocation {
  return name === 'schoolbag-may' || name === 'schoolbag-luz' || name === 'schoolbag-sylvie' || name === 'schoolbag-cart';
}

const ploverMoves = ['street-ready', 'street-stop', 'street-tap', 'street-answer', 'street-air'] as const;
export type PloverMove = typeof ploverMoves[number];
export function isPloverMove(item: string): item is PloverMove { return ploverMoves.some(move => move === item); }

export type StoryObject = Counter | 'glass-cord' | 'stall-fish' | `handle-${CupHandle}` | 'breakfast-cup' | 'fourth-chair' | 'postal-scale' | 'pinned-mail' | 'stamp-corner' | 'stalled-train' | 'pit-bridge' | 'exit-lights' | 'cross-pit' | 'depot-case' | PloverMove | 'ring-hand' | BagLocation | 'market-lift' | 'porter-case' | 'flowers-case' | 'flowers-open' | 'call-lamps' | 'call-receiver' | RoofMove | 'roof-bench' | 'stove-empty' | 'plank-walk' | 'roof-clear' | SudsMove | BlueMove | GreenMove | 'court-train' | `porchlight-${'one' | 'two' | 'shoot' | 'pair'}` | 'story-time' | 'april-packet' | 'bike-path' | 'drinking-root' | 'lunch-sack' | 'six-fifteen' | 'green-bench' | 'bench-sprouts' | 'home-parade' | 'fourth-brake' | 'roof-brakes' | 'roof-passengers' | 'tram-stopped' | 'roof-crossed' | `loft-${Gift}` | 'birthday-eight' | 'birthday-one' | 'birthday-pear' | 'mitt-ball' | `quoit-${'ada' | 'first' | 'last'}-${0 | 1 | 2 | 3}` | `service-${Service}` | 'distance-home' | 'distance-platform' | 'em-backwards' | `welcome-${Welcome}` | 'porter-cart' | 'distance-cups' | 'distance-mic' | 'distance-live' | 'lock-buoy' | 'lock-floating' | 'lock-wire' | 'lock-live' | `lock-${Line}` | 'lock-closed' | 'first-controls' | `spillway-${Line}` | 'first-open' | 'posted-bike' | 'posted-bell' | 'first-alarm' | 'school-minute' | 'home-board' | 'zero-clear' | 'lost-minutes' | 'mooring-chain' | 'fell-landing' | `fell-aboard-${'flock' | 'plates' | 'seed'}` | 'fell-coat' | 'fell-cart' | 'fell-flock' | 'fell-seed' | 'fell-plates' | 'mill-open' | 'brake-bank' | 'last-brake' | 'dashboard-pears' | 'adult-board' | `car-${WorkCar}` | 'board-lesson' | 'board-relief' | 'school-run' | 'drawer-147' | 'drawer-148' | 'ink-gate' | 'press-stopped' | 'press-cracked' | 'hop-fish' | 'hop-key' | 'hop-star' | 'hop-boot' | 'bell-extension' | 'inside-handle' | 'fast-mirror' | 'fox-drawer' | 'watch-pane' | BedStory | 'sleeping-archer' | 'chalk-road' | `blue-house:${Mate}:${Mate}` | `house-address:${string}` | 'house-curtains' | 'house-note' | 'house-smudge' | 'house-request' | 'house-path' | 'house-light' | CampDetail | 'check-pockets' | 'kettle-patrons' | 'feed-tern' | 'watch-tally' | 'wardens-pay' | 'borrowed-purse' | 'lift-cloth' | 'hob-card' | 'card-back'
  | 'big-red' | 'suds-filter' | 'red-return' | 'white-return' | 'washer-keys' | 'blue-sock'
  | 'salvage-door' | 'salvage-plank' | 'salvage-strip' | 'six-strip' | 'six-plank' | 'six-door' | 'six-cat' | 'bells-through' | 'six-bus' | 'six-kitchen'
  | 'town-hall' | 'guest-book' | 'motion-carried'
  | 'sock-board' | `stamp-press:${string}` | 'bakery-door' | 'mirror-roll' | 'last-plate' | 'club-potato' | 'joe-place' | 'joe-supper' | 'wet-trail' | 'window-one' | 'watch-train'
  | 'loose-stone' | 'watch-whistle' | 'coyle-whistle' | 'by-crate' | 'fizzwick-surrenders' | 'fallen-fizzwick'
  | 'thornwood-spoils' | 'fare-spoils' | 'volunteer-list' | 'tag-jingle' | 'give-paw' | 'milo-kit' | 'bench-paw' | 'milo-paw' | 'milo-portrait' | 'milo-signed'
  | 'barley-bag' | 'barley-field'
  | 'wash-line' | 'wrung-out' | 'stone-out' | 'stone-back'
  | 'bird-cart' | 'bird-near' | 'bird-far' | 'return-letter' | 'cart-seat' | 'yard-call' | 'tap-letter' | 'chess-letter' | 'five-legs' | 'brass-knight' | 'four-hole-button' | 'posted-letter' | 'open-coach'
  | 'sisters-aboard' | 'play-lute' | 'pocket-watch' | 'hold-doors' | 'car-power' | 'take-seat' | 'all-seated' | 'ten-minutes' | 'operator' | 'dean-cap' | 'fanfare' | 'guarded-bow' | 'curtain-call' | 'creek-crossing' | 'wolves-fed' | 'vreka-tree' | 'river-stone' | 'portcullis' | 'caught-scarf' | 'bridge-torches' | 'lowered-bows' | 'dropped-permit' | 'dreg-phone' | 'camp-cups' | 'shared-log' | 'siding-dawn' | 'siding-platform' | 'bess-note' | 'spare-key' | 'supper-pot' | 'bread-pan' | 'maren-shield' | 'paper-boat' | 'pool-boat' | 'ghost-tower' | 'toll-door' | 'lost-collar' | 'taxi-radio' | 'on-air' | 'little-crown' | 'unclaimed-minute' | 'orchard-seam' | 'orchard-door' | 'orchard-post' | 'orchard-line' | 'unclaimed-sneaker' | 'train-cars' | 'other-platform' | 'tea-cart' | 'trapped-riders' | 'rescue-door' | 'platform-alert' | 'crowded-windows' | 'train-doors';
export interface Muster { who: Mate[]; teacher?: Mate }
export interface Speaker { name: string; look?: Look }
export interface Prompt extends Speaker { meter?: Fare; acting?: ActingShot | PennyShot | CaseShot | SnailShot | PrinterShot; addressParty?: boolean }
/** `flirt` and `blood` are marked on screen, so nobody starts a romance or a killing by accident. */
export type Tone = 'flirt' | 'blood';
export interface Choice { id: string; text: string; gearHint?: () => string; dish?: Recipe['id']; stamp?: Stamp; coin?: number; check?: { skill: Skill; dc: number; by?: string }; tone?: Tone; /** Why this one is on offer at all, such as your background or a friend. */ why?: string }
/** `passed` is set only when the choice called for a roll. */
export interface Chosen { id: string; passed?: boolean; by?: Creature }

/** Accept the loss and continue down a different branch of the story. */
export const DEFEAT_CHOICES = {
  'let-go': {
    text: 'Time slips back to the first blow. You can let your companions walk away alive and continue without them.',
    button: 'Let them go alive',
  },
  microphone: {
    text: 'Time slips back. Em has an offer for the Receiver. One recorded announcement in exchange for your freedom.',
    button: 'Give Em the microphone',
  },
  'pay-hour': {
    text: 'Mrs. Glass offers you the original bargain. Give up an hour on your next day off and the river will fit.',
    button: 'Pay the hour',
  },
  'stand-down': {
    text: 'Time slips back to the first blow. You can back down. Denise and the passengers will live, but she won’t help you hold the doors.',
    button: 'Leave the passengers alone',
  },
};
export type DefeatChoice = keyof typeof DEFEAT_CHOICES;

/** How a fight ended. `falls` counts the times the party lost first, `fallen` names everyone with a name who died, on either side, and `living` counts everyone who died and was alive to begin with, not counting beasts. */
export interface Fought {
  caught?: true; aid?: Aid; loot?: Spoils; falls: number; fallen: string[]; living: number;
  /** Hostiles reduced to zero HP. Absent in older journals. */
  defeated?: number;
  /** Accepted defeat and let the other side leave. */
  yielded?: true;
  hours?: TimeSheet;
  records?: Sleeve[];
  trainedCrew?: true;
  fetcher?: string;
  paidWasher?: string;
  signaledMila?: true;
  lifted?: number;
}

/** Somebody who is only standing there. */
export interface Bystander {
  name?: string;
  /** A returning actor keeps this identity when the surrounding crowd changes. */
  id?: string;
  look: Look;
  at: Pt;
  facing: Pt;
  /** Height above the floor for a figure on a raised prop. */
  lift?: number;
  holding?: Cast['holding'];
  seated?: 'cushion' | 'reading-cushion' | 'curb' | 'bench' | 'reader' | 'scribe' | 'timetable';
  gesture?: 'cap-off' | 'salute' | 'fallen' | 'halt' | 'vote' | 'sing' | 'listen' | 'trumpet' | 'pocket' | 'buckle' | 'inhale' | 'wait' | 'track';
  /** Shift within the square to line up with the scenery, in tile units. */
  offset?: Pt;
}

/** Explicit marks seat the party in roster order for a staged scene. */
export type Arrival = 'party' | 'solo' | 'none' | { marks: Pt[] };

/** What a chapter can do. The game supplies this, so chapters read like a script. */
export interface Director {
  scene(id: string, time?: TimeOfDay, arrival?: Arrival): Promise<void>;
  say(who: (Prompt & { to?: Speaker }) | null, ...lines: string[]): Promise<void>;
  choose(who: Prompt | null, line: string, choices: Choice[]): Promise<Chosen>;
  roam(spots: Hotspot[]): Promise<string>;
  /** Turns the camera to what the next line is about. `wide` above 1 pulls back to fit more in. */
  look(at: Pt, wide?: number, cut?: Cut): Promise<void>;
  /** Puts foes on the map before the talking starts. An empty cast sends them away. */
  meet(foes: Cast[]): Promise<void>;
  /** Follow a companion or a named bystander to the last point. */
  walk(who: Mate | `extra-${string}`, through: Pt[]): Promise<void>;
  /** Walk everyone to assigned places in roster order before the next beat. */
  regroup(marks: Pt[]): Promise<void>;
  /** The two cooks have already walked up to opposite sides of the fire. */
  circleFire(first: Mate, second: Mate): Promise<void>;
  showObject(item: StoryObject, visible: boolean, animate?: boolean): Promise<void>;
  /** Move the lid of a chest or trunk without changing its contents. */
  lid(at: Pt, open: boolean): Promise<void>;
  /** Raise the gate, slide the doors apart or split the blackboard. */
  openExit(): Promise<void>;
  /** The line's two notes, with or without Fizzwick's answer. */
  cue(sound: StoryCue): Promise<void>;
  /** Show the same lamps before, during and after the night shift. */
  signals(lamps: Signal[]): Promise<void>;
  /** Light the lamps in order and sail the boat. Null clears the bank. */
  ferry(count: number | null): Promise<void>;
  /** The names currently written on the station pylon. */
  departures(destination: string, stops?: string[]): Promise<void>;
  /** Fills in the crowd. They leave when a fight starts. */
  crowd(people: Bystander[]): Promise<void>;
  /** The cast is written for four heroes and shrinks to fit fewer. */
  fight(foes: Cast[], goal?: Goal, twist?: Twist, defeat?: DefeatChoice): Promise<Fought>;
  /** Brings the people on the map in line with who is in the party now. */
  gather(): Promise<void>;
  /** Everyone is about to go up a level. The player picks what they learn, by who. */
  grow(): Promise<Record<string, string>>;
  /** The player picks who comes along. */
  muster(): Promise<Muster>;
}

export interface Chapter { id: string; title: string; place: string; lead?(w: World, scene: string, exploring: boolean): string; play(d: Director, w: World): Promise<void> }
