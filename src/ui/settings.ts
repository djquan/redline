import { type Settings, persist, save } from '../game/store';
import { h } from './dom';

export function settings(setVolume: (v: number) => void, back: () => void): HTMLElement {
  const root = h('section', { class: 'screen sheet-screen' });
  const row = <K extends keyof Settings>(id: K, label: string, note: string, options: [string, Settings[K]][], after?: () => void) => h('div', { class: 'boost' }, h('h3', {}, label, h('small', {}, note)), h('div', { class: 'chips' }, options.map(([text, value]) => h('button', { class: save.settings[id] === value ? 'on' : '', 'aria-pressed': save.settings[id] === value, onclick: () => { save.settings[id] = value; persist(); if (after) after(); else draw(); } }, text))));
  const draw = () => root.replaceChildren(h('div', { class: 'panel' }, h('h1', {}, 'Settings'),
    row('pace', 'Fight speed', 'How fast everyone moves and swings', [['Relaxed', 0.75], ['Normal', 1], ['Quick', 1.6], ['Blur', 3]]),
    row('volume', 'Sound', 'Footsteps, steel, spells, and the room itself', [['Off', 0], ['Quiet', 0.25], ['Normal', 0.6], ['Loud', 1]], () => { setVolume(save.settings.volume); draw(); }),
    row('reactions', 'Reactions', 'Reactive Strike, Shield Block, and the rest', [['Ask me', 'ask'], ['Always use them', 'always']]),
    row('autoEnd', 'End turns', 'When you run out of actions', [['Automatically', true], ['When I say so', false]]),
    row('quality', 'Detail', 'Simple turns off shadows and draws fewer pixels. Changing it reloads the page', [['Full', 'high'], ['Simple', 'low']], () => location.reload()),
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: back }, 'Done'))));
  draw();
  return root;
}
