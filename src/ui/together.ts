import { cloud, codeLength } from '../game/cloud';
import type { Table } from '../game/table';
import { h } from './dom';

interface Actions { notice: string; name: string; code: string; table: Table | null; chapter: string | null; open: (name: string) => Promise<string | null>; join: (code: string, name: string) => Promise<string | null>; play: () => void; stop: () => void; back: () => void }

/** Opening a table, sitting down at one, or seeing who's at yours. */
export function together(a: Actions): HTMLElement {
  const told = h('p', { class: 'note', role: 'status' }), root = h('section', { class: 'screen sheet-screen together' });
  const panel = (...inside: (HTMLElement | null | false)[]) => root.replaceChildren(h('div', { class: 'panel' }, h('h1', {}, 'Play together'), inside, h('div', { class: 'row done' }, h('button', { 'data-back': true, onclick: a.back }, 'Main menu'))));
  if (a.table) {
    const { code, others } = a.table, link = `${location.origin}/${cloud ? '#' : '?'}join=${code}`, field = h('input', { value: link, readOnly: true, 'aria-label': 'Link to this table', onfocus: () => field.select() });
    const share = 'share' in navigator ? h('button', { onclick: () => void navigator.share({ title: 'Red Line', url: link }).catch(() => {}) }, 'Send the link') : null;
    panel(h('p', { class: 'code' }, code), h('p', {}, 'Friends can join by link or code. In a fight you cover anyone who leaves. If you lose connection, the fight waits for you.'), field,
      h('p', { class: 'note' }, others.length ? `Here with you: ${others.map((p) => (p.here ? p.name : `${p.name} (away)`)).join(', ')}.` : 'Nobody else is here yet. You can start without them.'),
      !a.table.same && h('p', { class: 'warn' }, 'Somebody has an older copy of the game open. Reload both pages before you fight anything.'),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: a.play }, a.chapter ? `Continue: ${a.chapter}` : 'Begin the story'), share, h('button', { onclick: a.stop }, 'Close the table')));
    return root;
  }
  const name = h('input', { value: a.name, maxLength: 24, placeholder: 'Your name', 'aria-label': 'Your name', autocomplete: 'off' }), code = h('input', { value: a.code, maxLength: codeLength, placeholder: 'Code', 'aria-label': 'Table code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: false });
  const go = async (act: () => Promise<string | null>) => {
    const buttons = root.querySelectorAll('button'), hold = (on: boolean) => { for (const b of buttons) b.disabled = on; };
    told.textContent = 'One moment.'; hold(true);
    told.textContent = (await act()) ?? ''; hold(false);
  };
  told.textContent = a.notice;
  const sit = () => void go(() => a.join(code.value.trim().toUpperCase(), name.value.trim() || 'A friend'));
  panel(h('p', {}, 'The host makes story choices. In a fight, you each play your own heroes.'),
    h('p', { class: 'note' }, 'Anyone with the code can join. The relay shares player names, the host’s story and fights, including their hero’s name and biography. ' +
      (cloud ? 'Invite up to three friends. Only the host can close the table. It expires 12 hours after opening.' : 'Empty tables expire after 12 hours.')), told, name,
    h('div', { class: 'boost' }, h('h3', {}, 'Sit down at a friend’s table', h('small', {}, 'Your own story waits for you while you’re there')), h('div', { class: 'row' }, code, h('button', { class: a.code ? 'primary' : '', onclick: sit }, 'Sit down'))),
    h('div', { class: 'boost' }, h('h3', {}, 'Open your own', h('small', {}, 'Friends join your story wherever it’s got to')), h('div', { class: 'row' }, h('button', { class: a.code ? '' : 'primary', onclick: () => void go(() => a.open(name.value.trim() || 'The host')) }, 'Open a table'))));
  return root;
}
