import { h } from './dom';

export interface Exchange {
  speaker?: string;
  lines: string[];
  chosen?: string;
  check?: string;
}

/** Rebuilt from the chapter journal. Unchosen branches and unread lines never enter the list. */
export function transcript(history: Exchange[]) {
  if (!history.length) return null;
  const names = [...new Set(history.flatMap(turn => turn.speaker ? [turn.speaker] : []))].sort();
  const list = h('ol', { 'aria-label': 'Earlier dialogue' });
  const filter = h('select', { 'aria-label': 'Show dialogue' },
    h('option', { value: 'all' }, 'All dialogue'),
    history.some(turn => turn.chosen) && h('option', { value: 'choices' }, 'Your choices'),
    names.map(name => h('option', { value: name }, name)));
  const show = () => {
    const key = filter.value;
    const rows = history.filter(turn => key === 'all' || (key === 'choices' ? turn.chosen : turn.speaker === key));
    list.replaceChildren(...rows.toReversed().map(turn => h('li', {},
      turn.speaker && h('b', {}, turn.speaker),
      turn.lines.map(line => h('p', {}, line)),
      turn.chosen && h('p', { class: 'answer' }, h('b', {}, 'You chose'), ' · ', turn.chosen),
      turn.check && h('small', {}, turn.check))));
  };
  filter.onchange = show;
  const log = h('details', { class: 'chapter-log' },
    h('summary', {}, 'Read back this chapter'),
    h('div', {}, filter, h('small', {}, 'Most recent first')), list);
  log.ontoggle = () => { if (log.open && !list.childElementCount) show(); };
  return log;
}
