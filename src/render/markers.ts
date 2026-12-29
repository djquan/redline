import { PITCH } from './projection';

interface Label { x: number; y: number; half: number; height: number }
interface Landmark { x: number; y: number; z: number }

const top = 68;

/** Frame both the object on the floor and the pin above it. On a long
 * platform, keep the hero in shot even if the distant pins need arrows. */
export function explorationFrame(hero: Landmark, pins: Landmark[], width: number, height: number, rest: number) {
  const across = (p: Landmark) => (p.x - p.z) * Math.SQRT1_2;
  const down = (p: Landmark) => (p.x + p.z) * Math.SQRT1_2 * Math.sin(PITCH);
  const points = [hero, ...pins];
  const left = Math.min(...points.map(across)), right = Math.max(...points.map(across));
  const high = Math.min(...points.map(p => down(p) - p.y * Math.cos(PITCH))), low = Math.max(...points.map(down));
  const above = top + 48, below = 24;
  const wide = Math.max(1, width - 64), tall = Math.max(1, height - above - below);
  const zoom = Math.min(26, Math.max(rest * 0.8, (right - left) * height / (2 * wide), (low - high) * height / (2 * tall)));
  const scale = 2 * zoom / height;
  const center = (mid: number, lead: number, room: number) => lead + Math.max(-room, Math.min(room, mid - lead));
  const x = center((left + right) / 2, across(hero), wide * scale / 2);
  const y = center((high + low) / 2, down(hero), tall * scale / 2) - (above - below) * scale / 2;
  return { x: (y / Math.sin(PITCH) + x) * Math.SQRT1_2, z: (y / Math.sin(PITCH) - x) * Math.SQRT1_2, zoom };
}

const margin = 8;
const reach = 14;

export function tipReaches(dx: number, dy: number, half: number) {
  return Math.abs(dx) <= half - 12 && dy >= -1 && dy <= reach;
}

/** Labels are anchored at bottom center. Try the edges of already occupied
 * areas so the search stays small even on a large screen. */
function seat(label: Label, placed: Label[], faces: Label[], width: number, height: number) {
  const { x, y, half, height: h } = label;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const xs = [clamp(x, half + margin, width - half - margin), half + margin, width - half - margin];
  const ys = [clamp(y, top + h, height - margin), y - h - margin, top + h, height - margin, y + h + 24];
  for (const p of placed) {
    xs.push(p.x - p.half - half - margin, p.x + p.half + half + margin);
    ys.push(p.y - p.height - margin, p.y + h + margin);
  }
  for (const p of faces) {
    if (Math.abs(p.x - x) > half + p.half + margin) continue;
    ys.push(p.y - p.height, p.y + h);
    xs.push(p.x - p.half - half, p.x + p.half + half);
  }
  let best = Infinity, px = x, py = y;
  for (const a of xs) for (const b of ys) {
    if (a < half + margin || a > width - half - margin || b < top + h || b > height - margin) continue;
    // Measure from the subject just under the tip to the nearest edge.
    // Prefer a centered pin and a direct pointer when there's room.
    const dx = Math.abs(x - a), dy = Math.abs(y + reach + h / 2 - b);
    let cost = (dx * dx + dy * dy) / 4 + Math.max(0, dx - half) ** 2 + Math.max(0, dy - h / 2) ** 2;
    if (tipReaches(dx, y - b, half)) cost /= 4;
    if (cost >= best || placed.some(p => Math.abs(p.x - a) < half + p.half + margin && b > p.y - p.height - margin && b - h < p.y + margin)) continue;
    // Keep faces clear first, then the ground under the pin.
    if (faces.some(p => Math.abs(p.x - a) < half + p.half && b > p.y - p.height && b - h < p.y)) cost += 400 ** 2;
    if (dx < half + margin && b > y + 1 && b - h < y + h) cost += 40 ** 2;
    if (cost >= best) continue;
    px = a; py = b; best = cost;
  }
  return { label, x: px, y: py, half, height: h, cost: best };
}

export function arrangeMarkers(labels: Label[], width: number, height: number, faces: Label[] = []) {
  const visible = (p: Label) => p.x >= 0 && p.x <= width && p.y >= top && p.y <= height;
  const order = [...labels].sort((a, b) => Number(visible(b)) - Number(visible(a)) || a.y - b.y);
  // In a crowd the last name can end up across the fire from its owner.
  // Give the most displaced pin first choice, retaining the best full layout.
  let score = Infinity;
  let solution: ReturnType<typeof seat>[] = [];
  for (let pass = 0; pass < 5; pass++) {
    const placed: typeof solution = [];
    let worst = 0, total = 0, displaced: Label | undefined;
    for (const label of order) {
      const spot = seat(label, placed, faces, width, height);
      if (!Number.isFinite(spot.cost)) { displaced = label; total = Infinity; break; }
      placed.push(spot);
      if (!visible(label)) continue;
      total += spot.cost;
      if (spot.cost > worst) { worst = spot.cost; displaced = label; }
    }
    const penalty = total + 3 * worst;
    if (penalty < score) { score = penalty; solution = placed; }
    if (!displaced || displaced === order[0] || (worst < 60 ** 2 && Number.isFinite(total))) break;
    order.splice(order.indexOf(displaced), 1);
    order.unshift(displaced);
  }
  if (solution.length) {
    for (const { label, x, y } of solution) { label.x = x; label.y = y; }
    return;
  }
  // In very tight quarters, give up proximity and line the labels up in rows.
  let left = margin, row = top, tall = 0;
  for (const l of order.sort((a, b) => b.half - a.half)) {
    if (left + 2 * l.half > width - margin) { row += tall + margin; tall = 0; left = margin; }
    l.x = left + l.half; l.y = row + l.height;
    tall = Math.max(tall, l.height); left += 2 * l.half + margin;
  }
}

/** Pick the distinguishing word for an enemy on a narrow screen. */
function shortName(name: string) {
  if (name === 'Grandfather') return 'Clock';
  if (name === 'The Receiver') return 'Phone';
  if (name === 'Mudhook') return 'Hook';
  if (name === 'Night Shift') return 'Stove';
  if (name === 'Red Kite') return 'Kite';
  if (name === 'Wire Eel') return 'Eel';
  if (name === 'Bell Ray') return 'Ray';
  if (name === 'The Conductor') return 'Vell';
  if (name === 'The Motorman') return 'Driver';
  if (name === 'The Tollkeeper') return 'Toll';
  if (name === 'Brannoch Emberhand') return 'Brann';
  if (name === 'Fizzwick the Loud') return 'Fizz';
  if (name === 'Ilyrene Vash') return 'Ilyrene';
  if (name === 'Riftbound Cultist') return 'Cultist';
  if (name === 'Skeletal Champion') return 'Champ';
  if (name === 'Zombie Shambler') return 'Dead';
  if (name === 'Neighborhood watch captain') return 'Watch';
  const [first, role] = name.replace(/^(The (other )?|An? )/i, '').split(/\s+/);
  const word = role && /^(Giant|Skeleton|Skeletal|Zombie|Orc|Goblin|Warden|Rift|Barrow|Sewer|Rooftop)$/.test(first!) ? role : first!.split('-')[0]!;
  return word.slice(0, 6);
}

export function edgeButton(name: string, friend: boolean, show: () => void) {
  const button = document.createElement('button');
  button.className = friend ? 'pointer return' : 'pointer';
  button.hidden = true;
  button.addEventListener('click', show);
  const title = document.createElement('b'), note = document.createElement('small');
  const number = / (\d+)$/.exec(name);
  title.textContent = shortName(number ? name.slice(0, number.index) : name);
  if (number) {
    const badge = document.createElement('span');
    badge.textContent = number[1]!;
    title.append(' ', badge);
    button.classList.add('numbered');
  }
  button.append(title, note);
  let was: number | undefined;
  const range = (feet?: number) => {
    if (feet === was && button.hasAttribute('aria-label')) return;
    was = feet;
    note.textContent = friend ? 'Back' : feet === undefined ? '' : feet + '′';
    const far = feet === undefined ? '' : ', ' + feet + ' feet away';
    const label = friend ? 'Return to ' + name : 'Show ' + name + ' off-screen' + far;
    button.setAttribute('aria-label', label);
    button.title = label;
  };
  range();
  return { button, range };
}
