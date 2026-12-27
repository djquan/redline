interface Label { x: number; y: number; half: number; height: number }

/** Labels are anchored at bottom center. Try above and below nearby labels before moving sideways. */
export function arrangeMarkers(labels: Label[], width: number, height: number, faces: Label[] = []) {
  const placed: Label[] = [];
  const margin = 8, top = 68;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // Seat visible destinations before pinning distant ones to the edges.
  const visible = (p: Label) => p.x >= 0 && p.x <= width && p.y >= top && p.y <= height;
  for (const label of labels.sort((a, b) => Number(visible(b)) - Number(visible(a)) || b.y - a.y)) {
    const { x, y, half, height: h } = label;
    const xs = [clamp(x, half + margin, width - half - margin)];
    const ys = [clamp(y, top + h, height - margin)];
    for (const p of placed) {
      xs.push(p.x - p.half - half - margin, p.x + p.half + half + margin);
      ys.push(p.y - p.height - margin, p.y + h + margin);
    }
    // Keep the speaker under their own pin visible even when a second
    // destination is squeezed onto the same edge of the screen.
    for (const p of faces) {
      if (Math.abs(p.x - xs[0]!) > half + p.half + margin) continue;
      ys.push(p.y - p.height, p.y + h);
      xs.push(p.x - p.half - half, p.x + p.half + half);
    }
    let best = Infinity;
    for (const a of xs) for (const b of ys) {
      if (a < half + margin || a > width - half - margin || b < top + h || b > height - margin) continue;
      let cost = 2 * (x - a) ** 2 + (y - b) ** 2;
      if (cost >= best || placed.some(p => Math.abs(p.x - a) < half + p.half + margin && b > p.y - p.height - margin && b - h < p.y + margin)) continue;
      // A reachable destination always wins if there is no clear space.
      if (faces.some(p => Math.abs(p.x - a) < half + p.half && b > p.y - p.height && b - h < p.y)) cost += 400 ** 2;
      if (cost >= best) continue;
      label.x = a; label.y = b;
      best = cost;
    }
    if (!Number.isFinite(best)) {
      // In very tight quarters, give up proximity and line the labels up in rows.
      let left = margin, row = top, tall = 0;
      for (const l of labels.sort((a, b) => b.half - a.half)) {
        if (left + 2 * l.half > width - margin) { row += tall + margin; tall = 0; left = margin; }
        l.x = left + l.half; l.y = row + l.height;
        tall = Math.max(tall, l.height); left += 2 * l.half + margin;
      }
      return;
    }
    placed.push(label);
  }
}

/** Pick the distinguishing word for an enemy on a narrow screen. */
function shortName(name: string) {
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
