import { type Note, type Setting, asFile, asText, notes } from '../game/notes';
import { save } from '../game/store';
import { h } from './dom';

/** Shows or hides every way of writing a note, to match the setting. */
export const offerNotes = () => { document.body.classList.toggle('noting', save.settings.notes); };

/** Words the player typed and then backed out of, so a stray Back never loses them. */
let draft = '';

/** Somewhere to type, over whatever is going on. `done` says whether anything was kept. */
function pad(heading: string, about: string, start: string, keep: (text: string) => boolean, done: (kept: boolean) => void, unsaid: (text: string) => void = () => {}): HTMLDialogElement {
  const words = h('textarea', { value: start, rows: 4, maxLength: 4000, placeholder: 'Anything at all', 'aria-label': 'Your note', oninput: () => { ok.disabled = !words.value.trim(); unsaid(words.value); } });
  const told = h('p', { class: 'note', role: 'status' }), close = (kept: boolean) => { root.close(); root.remove(); done(kept); };
  const store = () => { const text = words.value.trim(); if (!text) return; if (keep(text)) close(true); else told.textContent = 'This browser has no room left. Download your notes and delete a few, then try again.'; };
  const ok = h('button', { class: 'primary', disabled: !start.trim(), onclick: store }, 'Keep it');
  // Keys typed here are never moves in the fight underneath.
  const root = h('dialog', { class: 'modal pad', 'aria-label': heading, oncancel: (ev: Event) => { ev.preventDefault(); close(false); }, onkeydown: (ev: KeyboardEvent) => { ev.stopPropagation(); if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) store(); } },
    h('div', { class: 'panel' }, h('h2', {}, heading), h('p', { class: 'note' }, about), words, told, h('div', { class: 'row' }, ok, h('button', { 'data-back': true, onclick: () => close(false) }, 'Not now'))));
  return root;
}
const open = (over: HTMLElement, el: HTMLDialogElement) => { over.append(el); el.showModal(); };

/** A button that starts a note about this moment. It is always there, and only shows while notes are on. */
export const jot = (begin: () => void) => h('button', { class: 'jot', 'aria-label': 'Write a note', onclick: begin }, 'Note');

export function write(over: HTMLElement, setting: Setting, done: (kept: boolean) => void = () => {}) {
  if (over.querySelector('.pad')) return;
  open(over, pad('Write a note', setting.where, draft, (text) => { const ok = notes.add(text, setting); if (ok) draft = ''; return ok; }, done, (text) => { draft = text; }));
}

/** Every note, newest first. */
export function notebook(a: { begin: (done: () => void) => void; sure: (heading: string, text: string, go: string) => Promise<boolean>; back: () => void }): HTMLElement {
  const root = h('section', { class: 'screen sheet-screen notebook' }), told = h('p', { class: 'note', role: 'status' });
  const file = () => new File([asFile(notes.all())], 'red-line-notes.txt', { type: 'text/plain' });
  const share = () => { void navigator.share({ files: [file()], title: 'Red Line notes' }).catch(() => {}); };
  const download = () => { const x = h('a', { href: URL.createObjectURL(file()), download: 'red-line-notes.txt' }); x.click(); setTimeout(() => URL.revokeObjectURL(x.href), 1000); };
  const copy = () => { void navigator.clipboard.writeText(asText(notes.all())).then(() => { told.textContent = 'Copied.'; }, () => { told.textContent = 'This browser wouldn’t copy them. Download them instead.'; }); };
  const edit = (n: Note) => open(root, pad('Change this note', n.where, n.text, (text) => notes.change(n.at, text), draw));
  const drop = async (n: Note) => { if (await a.sure('Delete this note?', n.text.length > 120 ? `${n.text.slice(0, 120)}…` : n.text, 'Delete it')) { notes.remove(n.at); draw(); } };
  const one = (n: Note) => h('li', {}, h('p', { class: 'words' }, n.text), h('p', { class: 'note' }, [new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), n.where].join('. ')), n.doing && h('p', { class: 'note' }, n.doing),
    h('div', { class: 'row' }, h('button', { onclick: () => edit(n) }, 'Change'), h('button', { onclick: () => void drop(n) }, 'Delete')));
  const draw = () => {
    const all = notes.all();
    root.replaceChildren(h('div', { class: 'panel' }, h('h1', {}, 'Notes'),
      h('p', {}, all.length ? 'Each one remembers where you were. They stay in this browser until you send them somewhere.' : 'Nothing yet. There’s a Note button on screen while you play, and whatever you write remembers where you were.'),
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => a.begin(draw) }, 'Write a note'), all.length > 0 && [
        'canShare' in navigator && navigator.canShare({ files: [file()] }) && h('button', { onclick: share }, 'Send'), h('button', { onclick: download }, 'Download'), 'clipboard' in navigator && h('button', { onclick: copy }, 'Copy')]), told,
      h('ul', { class: 'notes' }, all.reverse().map(one)), h('div', { class: 'row done' }, h('button', { 'data-back': true, onclick: a.back }, 'Main menu'))));
  };
  draw();
  return root;
}
