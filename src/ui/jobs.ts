import { JOBS, jobIds, type JobId, outOfTime } from '../game/jobs';
import { matchingSet } from '../game/locker';
import type { Run } from '../game/run';
import { BOONS } from '../rules/boons';
import { face, h } from './dom';
import { findArt } from './findArt';

export interface JobActions {
  accept: (id: JobId | null) => void;
  collect: (to: number) => void;
}

function choices(a: JobActions, album: string[]) {
  return h('details', { class: 'work-board' },
    h('summary', {}, 'Night jobs', h('small', {}, 'Optional · Choose one before the first stop')),
    h('div', {}, jobIds.map(id => {
      const job = JOBS[id], item = BOONS[job.gift]!;
      return h('article', {},
        h('h3', {}, job.title), h('p', {}, job.notice), h('strong', {}, job.task),
        h('div', { class: 'pay' }, findArt(job.gift), h('span', {}, h('b', {}, item.name), item.text)),
        h('button', { 'data-job': id, onclick: () => a.accept(id) }, 'Take job', album.includes(job.gift) && ' again'));
    })));
}

/** Appears alongside tickets, after the opening box, conversation or borrowed find. */
export function jobBoard(run: Run, a: JobActions, album: string[]) {
  if (run.day !== null) return null;
  const { job } = run;
  if (!job) return run.cleared === 0 ? choices(a, album) : null;
  const info = JOBS[job.id], n = job.stops.length, item = BOONS[info.gift]!;
  const by = run.riders.find(r => r.boons.includes(info.gift));
  const late = outOfTime(job, run.cleared);
  const status = by ? by.build.name + ' carries ' + item.name : n === 2 ? 'Collect your pay' : late ? 'Out of time' : n + ' of 2';
  const title = h('strong', {}, info.title, h('span', {}, status));
  if (by || late) return h('details', { class: 'work-board job-receipt' },
    h('summary', {}, title), h('p', {}, by ? info.paid : 'The driver takes the notice down. There’s always next shift.'),
    by ? h('p', {}, item.text) : h('p', {}, info.task));
  return h('section', { class: 'job-slip', 'aria-label': 'Night job' },
    title,
    n === 2 && h('p', {}, info.paid),
    n < 2 ? h('small', {}, info.task, ' Finish before Fort Totten.') : h('div', { class: 'pay' },
      findArt(info.gift), h('span', {}, h('b', {}, item.name), item.text)),
    n === 2 && h('div', { class: 'issue' }, run.riders.map((rider, i) => {
      const { build } = rider, pair = matchingSet(info.gift, rider);
      const bonus = pair && `Completes ${pair.name}. ${pair.text}`;
      return h('button', { onclick: () => a.collect(i), 'aria-label': `Give ${item.name} to ${build.name}`,
        ...(bonus && { 'aria-description': bonus }) },
        face(build.look), h('span', {}, build.name, bonus && h('small', {}, bonus)));
    })),
    !run.cleared && h('button', { class: 'change-job', onclick: () => a.accept(null) }, 'Put back'));
}
