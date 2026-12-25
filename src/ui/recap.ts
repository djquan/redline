import type { ChapterLog, Exchange } from '../story/history';
import { STORY } from '../story/story';
import { h } from './dom';

const plain = (s: string) => s.normalize('NFD').replace(/\p{Mark}|['’]/gu, '').toLowerCase();
const PAGE = 30;

/** Keep dialogue outside the DOM until the player opens the log, then show a page at a time. */
export function transcript(past: ChapterLog[], current?: Exchange[]) {
  const chapters = past.map(({ id, history }) => ({ id, title: STORY.find(c => c.id === id)!.title, history }));
  if (current?.length) chapters.push({ id: 'current', title: 'This chapter', history: current });
  if (!chapters.length) return null;
  chapters.reverse();
  const rows = chapters.flatMap(({ id, title, history }) => history.toReversed().map(turn => ({ id, title, turn })));
  const names = [...new Set(rows.flatMap(({ turn }) => turn.speaker ? [turn.speaker] : []))].sort();
  const list = h('ol', { 'aria-label': 'Earlier dialogue' });
  const chapter = h('select', { 'aria-label': 'Choose chapter' },
    h('option', { value: 'all' }, 'All chapters'),
    chapters.map(c => h('option', { value: c.id }, c.title)));
  const filter = h('select', { 'aria-label': 'Show dialogue' },
    h('option', { value: 'all' }, 'All dialogue'),
    rows.some(({ turn }) => turn.chosen) && h('option', { value: 'choices' }, 'Your choices'),
    names.map(name => h('option', { value: name }, name)));
  const query = h('input', { type: 'search', 'aria-label': 'Search dialogue', placeholder: 'Search dialogue', autocomplete: 'off' });
  query.onkeydown = e => {
    if (e.key === 'Escape' && query.value) {
      e.preventDefault();
      query.value = '';
      show();
    }
  };
  const total = h('small', { role: 'status' });
  const more = h('button', { hidden: true }, 'Read older lines');
  let results = rows, shown = 0;
  function append() {
    const start = shown;
    for (const { title, turn, id } of results.slice(start, start + PAGE)) {
      const heading = past.length > 0 && results[shown - 1]?.id !== id;
      list.append(h('li', { tabIndex: -1 },
        heading && h('h3', {}, title),
        turn.speaker && h('b', {}, turn.speaker),
        turn.lines.map(line => h('p', {}, line)),
        turn.chosen && h('p', { class: 'answer' }, h('b', {}, 'You chose'), ' · ', turn.chosen),
        turn.check && h('small', {}, turn.check)));
      shown++;
    }
    more.hidden = shown === results.length;
    if (start) list.querySelectorAll('li')[start]?.focus();
  }
  function show() {
    const key = filter.value, needle = plain(query.value.trim());
    results = rows.filter(({ id, turn }) => {
      if (chapter.value !== 'all' && chapter.value !== id) return false;
      if (key !== 'all' && (key === 'choices' ? !turn.chosen : turn.speaker !== key)) return false;
      return !needle || plain([turn.speaker, ...turn.lines, turn.chosen, turn.check].join(' ')).includes(needle);
    });
    total.textContent = results.length === 1 ? '1 match' : results.length
      ? results.length + ' matches · Most recent first' : 'No matches. Try a different word or filter.';
    list.replaceChildren();
    shown = 0;
    append();
  }
  more.onclick = append;
  filter.onchange = chapter.onchange = query.oninput = show;
  const log = h('details', { class: 'chapter-log' },
    h('summary', {}, past.length ? 'Read back this journey' : 'Read back this chapter'),
    h('div', {}, chapters.length > 1 && chapter, filter, query, total), list, more);
  log.ontoggle = () => { if (log.open && !total.textContent) show(); };
  return log;
}
