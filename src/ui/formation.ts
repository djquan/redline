import { automatic, type Formation, positions } from '../game/formation';
import { type Run, departures, rider } from '../game/run';
import { type Scene, SCENES, buildGrid, spawnPoints } from '../world/scenes';
import { face, h } from './dom';

const styles = { close: 'Close ranks', spread: 'Spread out' };

export function marchingOrder(run: Run) {
  const plan = run.formation;
  if (!plan) return 'Automatic';
  const first = run.riders.find(r => r.build.id === plan.order[0])!;
  return `${styles[plan.spacing]} · ${first.build.name} leads`;
}

/** Small, overhead view. Foe marks are possible entries, never the hidden result of the draw. */
function diagram(scene: Scene, plan: Formation | undefined, expanded: string, toggle: () => void) {
  const g = buildGrid(scene), side = 32, spots = plan ? positions(scene, plan) : [];
  const large = expanded === scene.id;
  const label = spots.map(({ x, y }, i) => `${i + 1} at column ${x + 1}, row ${y + 1}`).join('. ');
  const canvas = h('canvas', { width: g.w * side, height: g.h * side, role: 'img', 'aria-label': `${scene.name}. ${label}` });
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const cell = g.at({ x, y })!;
    if (!cell.blocked || cell.difficult) {
      ctx.fillStyle = cell.difficult ? '#526a58' : '#333845';
      ctx.fillRect(side * x, side * y, side - 2, side - 2);
    } else if (cell.hazard || cell.cover) {
      ctx.fillStyle = cell.hazard ? '#e88349' : '#7e8ca2';
      ctx.fillRect(side * x + 3, side * y + 9, side - 8, side - 20);
    }
  }
  if (!plan) {
    ctx.fillStyle = '#64b4e5';
    for (const { x, y } of spawnPoints(scene, 'party', g)) ctx.fillRect(side * x, side * y, side - 2, side - 2);
  }
  ctx.fillStyle = '#b33e56';
  for (const { x, y } of spawnPoints(scene, 'foes', g)) ctx.fillRect(side * x, side * y, side - 2, side - 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 28px Overpass, sans-serif';
  for (const [i, { x, y }] of spots.entries()) {
    ctx.fillStyle = i ? '#aee0ff' : '#f8c461';
    ctx.fillRect(side * x, side * y, side - 1, side - 1);
    ctx.fillStyle = '#0b101c';
    ctx.fillText(String(i + 1), (x + 0.5) * side, (y + 0.56) * side);
  }
  return h('button', {
    hidden: !!expanded && !large, 'aria-expanded': large, onclick: toggle,
    'aria-label': (large ? 'Shrink ' : 'Enlarge ') + scene.name,
    'aria-description': label || 'Automatic. Blue marks possible starting squares.',
  }, h('span', {}, scene.name, large ? ' −' : ' +'), canvas);
}

export function planner(run: Run) {
  const heroes = run.riders.map(rider), scenes = departures(run).map(stop => SCENES[stop.scene]!);
  const root = h('div', { class: 'planner' });
  let order = run.formation?.order.slice() ?? automatic(heroes), spacing = run.formation?.spacing, selected = -1;
  let expanded = '';
  const read = (): Formation | undefined => spacing && { order, spacing };
  const draw = () => {
    const plan = read();
    const choose = (kind?: Formation['spacing']) => h('button', {
      'aria-pressed': spacing === kind,
      onclick: () => {
        spacing = kind;
        if (!kind) order = automatic(heroes);
        selected = -1;
        draw();
        root.querySelector<HTMLButtonElement>('.chips [aria-pressed=true]')?.focus({ preventScroll: true });
      },
    }, kind ? styles[kind] : 'Automatic');
    root.replaceChildren(
      h('div', { class: 'chips' }, choose(), choose('close'), choose('spread')),
      h('p', { class: 'note' }, !plan ? 'The toughest riders take the front. Starting squares vary.' :
        plan.spacing === 'close' ? 'Stay within reach for healing and protection.' : 'Leave space between riders to dodge blasts.'),
      h('div', { class: 'march' }, order.map((id, i) => {
        const c = heroes.find(x => x.id === id)!;
        return h('button', {
          'aria-pressed': selected === i,
          onclick: () => {
            if (selected < 0) selected = i;
            else {
              if (selected !== i) {
                [order[selected], order[i]] = [order[i]!, order[selected]!];
                spacing ??= 'close';
              }
              selected = -1;
            }
            draw();
            root.querySelectorAll<HTMLButtonElement>('.march button')[i]?.focus({ preventScroll: true });
          },
        }, h('b', {}, String(i + 1)), face(c.look, {}, 'bust', ''), h('span', {}, c.name, h('small', {}, `${c.hp}/${c.maxHp} HP · AC ${c.ac}`)));
      })),
      h('p', { class: 'note', role: 'status' }, selected < 0 ? 'Tap two riders to swap places. Number 1 leads.' : `Swap number ${selected + 1} with another rider, or tap again to cancel.`),
      h('div', { class: 'diagrams' }, scenes.map(scene => diagram(scene, plan, expanded, () => {
        expanded = expanded === scene.id ? '' : scene.id;
        draw();
        const map = root.querySelectorAll<HTMLButtonElement>('.diagrams button')[scenes.indexOf(scene)]!;
        map.focus({ preventScroll: true });
        map.scrollIntoView({ block: expanded ? 'center' : 'nearest' });
      }))),
      h('small', {}, plan ? 'Numbers mark your starting squares.' : 'You start in blue.', ' Foes enter from red.'),
      expanded && h('div', { class: 'legend' }, h('span', {}, 'Cover'), h('span', {}, 'Rough ground'), h('span', {}, 'Hazard')));
  };
  draw();
  const refit = () => root.querySelector('.diagrams [aria-expanded=true]')?.scrollIntoView({ block: 'center' });
  window.addEventListener('resize', refit);
  return { root, read, dispose: () => window.removeEventListener('resize', refit) };
}
