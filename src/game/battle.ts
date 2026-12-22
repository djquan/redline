import * as THREE from 'three';
import { type Action, type ActionTarget, type Command, actionsFor, aimed } from '../rules/actions';
import type { DamageType } from '../rules/core';
import { type Creature, alive, canAct } from '../rules/creature';
import { SPELLS } from '../rules/data/spells';
import type { Answer, Encounter, GameEvent } from '../rules/encounter';
import { type Pt, type Walk, key } from '../rules/grid';
import { areaCells } from '../rules/spellcasting';
import { cellCenter } from '../render/fx';
import type { Aimed, Stage, Tint } from '../render/stage';
import { wardrobeOf } from '../render/actor';
import type { Hud } from '../ui/hud';
import type { Settings } from './store';

const DAMAGE_COLOR: Record<DamageType, string> = {
  bludgeoning: '#e8dcc4', piercing: '#e8dcc4', slashing: '#ff8a7a', fire: '#ff8a3c', cold: '#9fe0ff', electricity: '#a8c8ff', acid: '#b6e04a', sonic: '#d9a8ff', force: '#9fb0ff', mental: '#ff9ad0', poison: '#8ed45a', vitality: '#ffe9a0', void: '#9a6aff', spirit: '#fff2c0', bleed: '#d8304a',
};

/** Runs one encounter: shows what the rules engine reports and brings back what the player decides. */
export class Battle {
  private walker: string | null = null;
  private abandoned = false;
  private wake?: () => void;

  constructor(private readonly stage: Stage, private readonly hud: Hud, readonly e: Encounter, private readonly settings: Settings) {}

  /** Ends the fight early. `run` then resolves with null. */
  abandon() { this.abandoned = true; this.wake?.(); }

  async run(): Promise<'party' | 'foe' | null> {
    const { stage, hud, e } = this;
    stage.tactical(true);
    hud.begin(e);
    const flow = e.run();
    let step = flow.next();
    while (!step.done && !this.abandoned) {
      let answer: Answer;
      if ('event' in step.value) await this.show(step.value.event);
      else {
        this.settle();
        const { ask } = step.value, c = e.get(ask.id);
        if (ask.kind === 'turn') answer = await this.choose(c);
        else answer = this.settings.reactions === 'always' || (await Promise.race([hud.askReaction(c, ask.name, ask.prompt), this.left()])) === true;
      }
      step = flow.next(answer);
    }
    this.settle();
    stage.paint({}); stage.tactical(false); stage.setActive(null); hud.end();
    stage.onClick = () => {}; stage.onHover = () => {};
    return this.abandoned || !step.done ? null : step.value;
  }

  private left() { return new Promise<undefined>((r) => { this.wake = () => r(undefined); if (this.abandoned) r(undefined); }); }
  private settle() { if (this.walker) { this.stage.units.get(this.walker)?.actor.rest(); this.walker = null; } }

  private async show(ev: GameEvent): Promise<void> {
    const { stage, hud, e } = this;
    const actor = (id: string) => stage.units.get(id)?.actor;
    if (ev.t !== 'step' && ev.t !== 'log') this.settle();
    switch (ev.t) {
      case 'log': hud.log(ev.text, ev.tone, ev.detail); return;
      case 'round': hud.round(ev.round); return stage.wait(0.25);
      case 'turn': { const c = e.get(ev.id); stage.setActive(c.id); stage.keepInView(c.id); hud.turn(c); stage.paint({}); return stage.wait(c.side === 'foe' ? 0.45 : 0.15); }
      case 'step': {
        if (this.walker !== ev.id && ev.kind === 'walk') { this.settle(); this.walker = ev.id; actor(ev.id)?.walk(); }
        await stage.glide(ev.id, ev.to, ev.kind === 'walk' ? 0.17 : 0.28, ev.kind !== 'forced');
        if (e.get(ev.id).side === 'foe') stage.keepInView(ev.id);
        return;
      }
      case 'swing': {
        const from = stage.middle(ev.id), to = stage.middle(ev.target), a = actor(ev.id);
        if (!a) return;
        a.face(to.x, to.z); actor(ev.target)?.face(from.x, from.z);
        const { hit } = a.swing(ev.attack);
        await stage.wait(hit);
        if (ev.attack.range) { if (ev.degree < 2) to.add(new THREE.Vector3(0.9, 0.4, -0.5)); if (ev.attack.traits.includes('bomb')) { stage.effects.bolt(from, to, '#ff8a3c', 0.3); await stage.wait(0.3); } else { stage.effects.arrow(from, to); await stage.wait(0.2); } }
        return;
      }
      case 'dodge': actor(ev.id)?.once('Dodge_Backward'); stage.float(ev.id, 'Miss', 'info'); return stage.wait(0.4);
      case 'hurt': {
        const at = stage.middle(ev.id);
        if (ev.amount > 0) { actor(ev.id)?.once('Hit_A'); stage.effects.sparks(at, DAMAGE_COLOR[ev.type], ev.crit ? 34 : 18, ev.crit ? 6 : 4); if (ev.crit) stage.effects.flash(at, '#ffffff', 3.4, 0.25); }
        stage.float(ev.id, ev.amount ? `${ev.amount}${ev.crit ? '!' : ''}` : 'No damage', ev.crit ? 'crit' : ev.amount ? 'hurt' : 'info');
        this.refresh(ev.id);
        return stage.wait(0.42);
      }
      case 'healed': stage.effects.sparks(stage.middle(ev.id).setY(0.4), '#a8f0b8', 20, 1.8, 0.3, 1, -2.5); stage.float(ev.id, `+${ev.amount}`, 'heal'); this.refresh(ev.id); return stage.wait(0.45);
      case 'cast': {
        const a = actor(ev.id), spell = SPELLS[ev.spell]!, from = stage.middle(ev.id), targets = ev.targets.map((t) => stage.middle(t)), point = ev.point && ev.cells.length ? cellCenter(ev.point, 0.4) : undefined;
        const look = point ?? targets.find((t) => t.distanceTo(from) > 0.5);
        if (a && look) a.face(look.x, look.z);
        await stage.wait(a?.cast(spell.fx.shape === 'burst' || spell.fx.shape === 'aura').hit ?? 0);
        return stage.wait(stage.effects.spell(spell.fx, from, targets, ev.cells, point));
      }
      case 'float': stage.float(ev.id, ev.text, ev.tone); this.refresh(ev.id); return stage.wait(0.18);
      case 'down': actor(ev.id)?.fall(); this.refresh(ev.id); return stage.wait(0.6);
      case 'died': actor(ev.id)?.fall(); stage.hideRing(ev.id); this.refresh(ev.id); return stage.wait(0.55);
      case 'revived': { const a = actor(ev.id); this.refresh(ev.id); return stage.wait((a?.getUp() ?? 0) * 0.6); }
      case 'pose': {
        const a = actor(ev.id), c = e.get(ev.id);
        if (ev.pose === 'block') a?.guard(); else a?.once(ev.pose === 'throw' ? 'Throw' : ev.pose === 'interact' ? 'Interact' : 'Cheer');
        void a?.equip(wardrobeOf(c));
        return stage.wait(0.45);
      }
      case 'over': for (const c of e.creatures) if (c.side === ev.winner && canAct(c)) actor(c.id)?.once('Cheer'); return stage.wait(1.2);
    }
  }

  private refresh(id: string) { const c = this.e.get(id); this.stage.setHealth(id, c.hp / c.maxHp); this.hud.refresh(); }

  // ---- the player's turn ----

  private choose(c: Creature): Promise<Command> {
    const { stage, hud, e } = this;
    const actions = actionsFor(e, c);
    stage.keepInView(c.id);
    if (this.settings.autoEnd && c.turn.actions === 0 && !actions.some((a) => a.cost === 0 && !a.blocked)) return Promise.resolve({ action: 'end' });
    const stride = actions.find((a) => a.id === 'stride')!;
    const strikes = actions.filter((a) => a.id.startsWith('strike:'));
    const walksFor = new Map<string, Map<string, Walk>>();
    const walks = (a: Action) => { let w = walksFor.get(a.id); if (!w) walksFor.set(a.id, (w = a.aim.kind === 'move' ? a.aim.walks() : new Map())); return w; };

    return new Promise((resolve) => {
      let selected: Action | null = null, chosen: string[] = [], hover: Aimed = { cell: null, unit: null, x: 0, y: 0 };
      const finish = (command: Command) => { stage.paint({}); hud.tip(null); hud.actions(c, [], null, () => {}); resolve(command); };
      this.wake = () => finish({ action: 'end' });
      const commit = (a: Action, target: ActionTarget = {}) => { if (aimed(e, c, a, target)) finish({ action: a.id, target }); };
      /** A body can stand in front of someone else's square, so whoever the current action can reach wins. */
      const unitAt = (p: Aimed) => {
        const under = [p.unit ? e.get(p.unit) : undefined, p.cell ? e.occupant(p.cell) : undefined].filter((x) => x !== undefined), aim = selected?.aim;
        return under.find((x) => (aim?.kind === 'creature' ? aim.why(x) === null : !aim && x.side === 'foe' && alive(x))) ?? under[0];
      };
      const bestStrike = (x: Creature) => strikes.find((a) => !a.blocked && a.aim.kind === 'creature' && a.aim.why(x) === null) ?? strikes[0];

      const repaint = () => {
        const groups: Partial<Record<Tint, Pt[]>> = {}, over = unitAt(hover), at = hover.cell;
        const a = selected;
        if (at) groups.hover = [at];
        if (!a || a.aim.kind === 'move') {
          const move = a ?? stride;
          if (!move.blocked) {
            const w = walks(move);
            groups.move = [...w.values()].map((x) => x.path.at(-1)!);
            const path = at && !over && w.get(key(at));
            if (path) { groups.path = path.path.slice(1); hud.tip({ x: hover.x, y: hover.y, title: `${path.cost} feet`, lines: [] }); }
            else if (!over) hud.tip(null);
          } else if (!over) hud.tip(null);
          if (!a && over && over !== c) {
            const s = over.side === 'foe' && alive(over) ? bestStrike(over) : undefined;
            const why = s && s.aim.kind === 'creature' ? (s.blocked ?? s.aim.why(over)) : null;
            hud.creatureTip(over, hover, s && !why ? s.preview!(over) : null, why);
            groups.danger = s && !why ? e.cells(over) : [];
          }
        } else if (a.aim.kind === 'creature') {
          const aim = a.aim, legal = e.creatures.filter((x) => aim.why(x) === null);
          groups[a.group === 'item' || (a.spell && SPELLS[a.spell]!.beneficial) || a.id === 'battle-medicine' ? 'aid' : 'reach'] = legal.flatMap((x) => e.cells(x));
          groups.danger = chosen.flatMap((id) => e.cells(e.get(id)));
          if (over) hud.creatureTip(over, hover, aim.why(over) === null ? (a.preview?.(over) ?? null) : null, aim.why(over)); else hud.tip(null);
        } else if (a.aim.kind !== 'none') {
          const point = a.aim.kind === 'emanation' ? c.pos : at ?? undefined, ok = point && aimed(e, c, a, { point });
          const cells = ok ? areaCells(e, c, a.aim, point) : [];
          const kind = SPELLS[a.spell ?? '']?.beneficial;
          groups[kind ? 'aid' : 'danger'] = cells;
          const caught = new Set(cells.map(key)), hit = e.creatures.filter((x) => x !== c && alive(x) && e.cells(x).some((p) => caught.has(key(p))));
          const friends = hit.filter((x) => x.side === c.side).length;
          hud.tip(ok ? { x: hover.x, y: hover.y, title: `${hit.length} caught`, lines: [...(friends && !kind ? [`Including ${friends} friend${friends > 1 ? 's' : ''}`] : []), ...hit.filter((x) => x.side === 'foe').map((x) => x.name)] } : at ? { x: hover.x, y: hover.y, title: 'Out of range', lines: [] } : null);
        }
        stage.paint(groups);
      };

      const select = (a: Action | null) => {
        if (a?.blocked) return;
        if (a?.aim.kind === 'none') { commit(a); return; }
        selected = a && selected?.id === a.id ? null : a;
        chosen = [];
        const multi = selected?.aim.kind === 'creature' && selected.aim.count > 1 ? selected.aim.count : 0;
        hud.actions(c, actions, selected, select, {
          hint: !selected ? null : selected.aim.kind === 'creature' ? (multi ? `Pick up to ${multi} targets, then confirm` : 'Pick a target') : selected.aim.kind === 'move' ? 'Pick a square' : selected.aim.kind === 'emanation' ? 'Everyone in the marked area' : 'Pick where to aim',
          end: () => finish({ action: 'end' }), delay: c.turn.actions === 3 ? () => finish({ action: 'delay' }) : null, confirm: multi ? ['Confirm targets', () => { if (selected && chosen.length) commit(selected, { creatures: chosen }); }] : selected?.aim.kind === 'emanation' ? [`Use ${selected.name}`, () => { if (selected) commit(selected); }] : null,
        });
        repaint();
      };

      stage.onHover = (p) => { hover = p; repaint(); };
      stage.onClick = (p, button) => {
        hover = p;
        if (button === 2) { select(null); return; }
        const over = unitAt(p), a = selected;
        if (!a) {
          if (over?.side === 'foe' && alive(over)) { const s = bestStrike(over); if (s && !s.blocked) commit(s, { creatures: [over.id] }); }
          else if (p.cell && !stride.blocked) commit(stride, { point: p.cell });
          return;
        }
        if (a.aim.kind === 'creature') {
          if (!over || a.aim.why(over) !== null) return;
          if (a.aim.count === 1) { commit(a, { creatures: [over.id] }); return; }
          chosen = chosen.includes(over.id) ? chosen.filter((x) => x !== over.id) : [...chosen, over.id];
          if (chosen.length === a.aim.count) commit(a, { creatures: chosen }); else repaint();
        } else if (a.aim.kind === 'emanation') commit(a);
        else if (p.cell) commit(a, { point: p.cell });
      };
      select(null);
    });
  }
}
