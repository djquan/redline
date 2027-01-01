import { type Settings, importSave } from '../game/saved';
import { resumeLabel } from '../game/run';
import { STORY } from '../story/story';
import { exported, persist, restore, save, issue, watchStorage } from '../game/store';
import { CHALLENGES, type Challenge } from '../rules/monster';
import type { Sound } from '../audio/sound';
import { h } from './dom';
import { offerNotes } from './notes';
import { buzz, canBuzz, canFill, fill } from './phone';

export function applyReading() {
  document.documentElement.classList.toggle('large-text', save.settings.largeText);
  document.documentElement.classList.toggle('reduce-motion', save.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export const downloadSave = () => { const a = h('a', { href: URL.createObjectURL(new Blob([exported()], { type: 'application/json' })), download: 'red-line-save.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

export function showStorageWarning() {
  const warning = h('aside', { class: 'panel save-warning', role: 'alert' });
  document.body.append(warning);
  watchStorage(() => {
    warning.hidden = !issue;
    if (!issue) return;
    const conflict = issue === 'conflict';
    warning.replaceChildren(h('p', {}, conflict ? 'A newer save exists in another tab. Changes here are unsaved. Download this copy before reloading to keep both.' :
      'The browser couldn’t save your progress. Free some space or download a copy before leaving.'),
      h('div', { class: 'row' }, h('button', { onclick: downloadSave }, 'Download unsaved game'),
        conflict ? h('button', { onclick: () => location.reload() }, 'Reload saved game') : h('button', { onclick: persist }, 'Retry saving')));
  });
}

export function settings(sound: Sound, back: () => void): HTMLElement {
  const root = h('section', { class: 'screen sheet-screen' });
  const row = <K extends keyof Settings>(id: K, label: string, note: string, options: [string, Settings[K]][], after?: () => void) => h('div', { class: 'boost' }, h('h3', {}, label, h('small', {}, note)), h('div', { class: 'chips' }, options.map(([text, value]) => h('button', { 'data-setting': id, class: save.settings[id] === value ? 'on' : '', 'aria-pressed': save.settings[id] === value, onclick: async () => {
    save.settings[id] = value;
    if (id === 'volume') sound.setVolume(save.settings.volume);
    if (id === 'largeText' || id === 'reduceMotion') applyReading();
    const stored = await persist();
    const top = root.scrollTop;
    if (after && (id !== 'quality' || stored)) after(); else draw();
    root.scrollTop = top;
    root.querySelector<HTMLButtonElement>(`[data-setting="${id}"][aria-pressed=true]`)?.focus({ preventScroll: true });
  } }, text))));
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => void load() });
  const told = h('p', { class: 'note', role: 'status' });
  const load = async () => {
    const selected = file.files?.[0];
    if (!selected) return;
    file.value = '';
    try {
      const next = importSave(await selected.text());
      const chapter = STORY.find(c => c.id === next.chapter);
      const finds = next.album.length;
      const replace = h('button', { onclick: async () => {
        replace.disabled = true;
        if (await restore(next)) location.reload();
        else { modal.close(); told.textContent = 'Couldn’t save this copy. Nothing was changed.'; }
      } }, 'Replace save');
      const cancel = h('button', { 'data-back': true, onclick: () => modal.close() }, 'Cancel');
      const modal = h('dialog', { class: 'panel import', 'aria-label': 'Replace your save?', onclose: () => modal.remove() },
        h('h2', {}, 'Replace your save?'),
        h('dl', {},
          h('dt', {}, 'Story'), h('dd', {}, chapter && next.tale ? `${next.tale.you.name} · ${chapter.title}` : 'No active story'),
          h('dt', {}, 'Last Train'), h('dd', {}, next.run ? resumeLabel(next.run) : 'No active ride'),
          h('dt', {}, 'Party'), h('dd', {}, next.party.map(b => b.name).join(', ')),
          h('dt', {}, 'Lost Property'), h('dd', {}, finds === 1 ? '1 find' : `${finds} finds`)),
        h('p', {}, 'This replaces the whole game in this browser. Download your current save first if you want to keep it.'),
        h('div', { class: 'row' }, cancel, h('button', { onclick: downloadSave }, 'Download current save'), replace));
      root.append(modal); modal.showModal(); cancel.focus();
    } catch { told.textContent = 'That file isn’t a complete Red Line save. Nothing was changed.'; }
  };
  const draw = () => root.replaceChildren(h('div', { class: 'panel' }, h('h1', {}, 'Settings'),
    row('pace', 'Fight speed', 'How fast everyone moves and swings', [['Relaxed', 0.75], ['Normal', 1], ['Quick', 1.6], ['Blur', 3]]),
    row('largeText', 'Reading size', 'Story, choices, letters and journal', [['Standard', false], ['Larger', true]]),
    row('reduceMotion', 'Motion', 'Follow this device or cut straight to the action without camera sweeps or shakes', [['System', false], ['Reduced', true]]),
    row('volume', 'Sound', 'Footsteps, steel, spells, and the room itself', [['Off', 0], ['Quiet', 0.25], ['Normal', 0.6], ['Loud', 1]]),
    row('music', 'Music', 'It listens to how the fight is going', [['Off', 0], ['Quiet', 0.25], ['Normal', 0.5], ['Loud', 1]], () => { sound.setMusic(save.settings.music); draw(); }),
    canBuzz() ? row('buzz', 'Vibration', 'A tap when it’s your turn, a jolt when it hurts', [['On', true], ['Off', false]], () => { buzz(30); draw(); }) : '',
    canFill() ? h('div', { class: 'boost' }, h('h3', {}, 'Screen', h('small', {}, 'Full screen hides the browser’s own bars')), h('div', { class: 'chips' }, h('button', { onclick: () => void fill() }, 'Full screen on or off'))) : '',
    row('challenge', 'Difficulty', 'How tough and how accurate foes are, from the next fight on. A ride on the Last Train keeps the difficulty it left with', (Object.keys(CHALLENGES) as Challenge[]).map((c) => [CHALLENGES[c].name, c])),
    row('reactions', 'Reactions', 'Reactive Strike, Shield Block, Guidance and other choices', [['Ask me', 'ask'], ['Always use them', 'always']]),
    row('autoEnd', 'End turns', 'When you run out of actions', [['Automatically', true], ['When I say so', false]]),
    row('lessons', 'Lessons', 'A short note the first time something matters', [['On', true], ['Off', false]]),
    h('div', { class: 'chips' }, h('button', { disabled: !save.taught.length, onclick: () => { save.taught.length = 0; persist(); draw(); } }, 'Show them all again')),
    row('notes', 'Notes', 'A button for writing something down as you play. Each note remembers where you were, and stays in this browser', [['On', true], ['Off', false]], () => { offerNotes(); draw(); }),
    row('quality', 'Detail', 'Simple turns off shadows and draws fewer pixels. Changing it reloads the page', [['Full', 'high'], ['Simple', 'low']], () => location.reload()),
    h('div', { class: 'boost' }, h('h3', {}, 'Your save', h('small', {}, 'It lives in this browser. A file moves it to another one')), h('div', { class: 'chips' }, h('button', { onclick: downloadSave }, 'Download a copy'), h('button', { onclick: () => file.click() }, 'Load a copy'), file), told),
    h('div', { class: 'row done' }, h('button', { class: 'primary', 'data-back': true, onclick: back }, 'Done'))));
  draw();
  return root;
}
