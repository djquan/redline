import { SeededRng } from '../rules/core';
import { STATIONS } from './stations';
import type { Run } from './run';

export const JOBS = {
  mail: {
    title: 'No such street', gift: 'mail-tube',
    notice: 'Two letters for 14 Orchard Place. The street moves every night. Look for the brass slot.',
    task: 'Win at two stops marked Mail route.',
    first: 'A hand reaches through the slot, takes the letter and turns the little sign from FOR SALE to SOLD.',
    paid: 'The second envelope barely fits. A blue tube tumbles back out. Inside, a house key and a note. “Could you check on the apple tree at Fort Totten?”',
    home: 'The key fits the staff door at Fort Totten. On the other side, someone has planted an apple tree.',
  },
  care: {
    title: 'The night ward', gift: 'quilt',
    notice: 'A cot in the last car. A patch of cloth for each person who got back up. Two corners left to sew.',
    task: 'Recover HP during two fights and win both. Healing yourself counts. Rest between stops doesn’t. The first patch earns a healing potion.',
    first: 'There’s a square of your shirt in the quilt now. You check both sleeves. They’re fine. The nurse slips a healing potion into the bag with the fewest left.',
    paid: 'The last stitch pulls tight on its own. A strip of cloth comes loose. “For whoever takes the next shift.” The cot folds up, leaving you the quilt.',
    home: 'The lights in the last car go out. For the first time all night, every bed is empty.',
  },
  clock: {
    title: 'Two rings', gift: 'green-laces',
    notice: 'The phone in the ticket booth rings twice at every stop. A note by the receiver says, “If it’s my kid, tell him I’m on the last train.”',
    task: 'Win two fights by the end of round 2.',
    first: 'You get there on the second ring. “Dad?” says a kid. The line goes dead.',
    paid: '“Your dad’s on the last train.” A long breath goes out at the other end. “Thanks. You can have the lucky laces in the drawer.”',
    home: 'A man in a work shirt runs down the platform. A kid races him to the stairs, two steps at a time.',
  },
} as const;
export type JobId = keyof typeof JOBS;
export const jobIds = Object.keys(JOBS) as JobId[];
export interface NightJob { id: JobId; stops: number[] }

const atTickets = (run: Run) => run.day === null && run.at === null && !run.found && !run.aboard;

export function acceptJob(run: Run, id: JobId | null) {
  if (!atTickets(run) || run.cleared || (id !== null && !Object.hasOwn(JOBS, id))) return false;
  if (id) run.job = { id, stops: [] };
  else delete run.job;
  return true;
}

/** The slot moves independently of encounters, loot and the crew signatures. */
export function mailTicket(run: Run) {
  return new SeededRng(run.seed + 1877 * (run.cleared + 1)).next() < 0.5 ? 0 : 1;
}

const lastStop = STATIONS.length - 1;
export const outOfTime = (job: NightJob, cleared: number) => lastStop - cleared < 2 - job.stops.length;

export function jobReport(job: NightJob, cleared: number, round: number) {
  const n = job.stops.length;
  if (job.stops.at(-1) === cleared - 1) {
    return n === 2 ? 'Complete. Collect your pay before the next stop.' : '1 of 2. ' + JOBS[job.id].first;
  }
  if (n === 2 || outOfTime(job, cleared - 1)) return null;
  const reason = job.id === 'mail' ? 'No brass slot on this route.' : job.id === 'care'
    ? 'Nobody recovered HP during the fight.' : `Won in round ${round}. The phone stops ringing after round 2.`;
  return reason + (outOfTime(job, cleared) ? ' Too few stops left to finish.' : ` Still ${n} of 2.`);
}

export interface Result { round: number; healed: number }

function qualifies(run: Run, id: JobId, result: Result) {
  return id === 'mail' ? run.at === mailTicket(run) : id === 'care' ? result.healed > 0 : result.round <= 2;
}

/** Show what would count on victory without stamping a job the party could still lose. */
export function onShift(run: Run, result: Result) {
  const { job } = run;
  if (!job || run.at === null || job.stops.length === 2 || outOfTime(job, run.cleared)) return null;
  const pass = qualifies(run, job.id, result);
  const status = {
    mail: ['Mail', pass ? 'Brass slot here. Win to deliver.' : 'No brass slot here. This stop won’t count.'],
    care: ['Ward', pass ? 'HP recovered. Win to sew this patch.' : 'Recover HP before you win. Try a potion or a healing spell.'],
    clock: ['Clock', pass ? 'Win by the end of round 2.' : 'Past round 2. This stop won’t count.'],
  } as const;
  const [title, detail] = status[job.id];
  return { title: title + ' ' + job.stops.length + '/2', detail, ready: pass && job.id !== 'clock' };
}

/** Only call while settling a win, before advancing the station counter. */
export function stampJob(run: Run, result: Result) {
  const { job, cleared } = run;
  if (!job || outOfTime(job, cleared) || job.stops.length >= 2 || job.stops.includes(cleared)) return;
  if (qualifies(run, job.id, result)) job.stops.push(cleared);
}

export function claimPay(run: Run, index: number) {
  const { job } = run, recipient = run.riders[index];
  if (!job || job.stops.length !== 2 || !atTickets(run) || !recipient) return false;
  const item = JOBS[job.id].gift;
  if (run.riders.some(r => r.boons.includes(item))) return false;
  recipient.boons.push(item);
  return true;
}

export const jobGear = new Set<string>(jobIds.map(id => JOBS[id].gift));
export function validJob(job: NightJob | undefined, cleared: number, daily: boolean, items: string[]) {
  const pay = items.filter(id => jobGear.has(id));
  if (job === undefined) return pay.length === 0;
  if (!job || daily || typeof job.id !== 'string' || !Object.hasOwn(JOBS, job.id) || !Array.isArray(job.stops) || job.stops.length > 2) return false;
  if (!job.stops.every((n, i) => Number.isInteger(n) && n >= 0 && n < Math.min(lastStop, cleared) && (!i || n > job.stops[i - 1]!))) return false;
  return !pay.length || (job.stops.length === 2 && pay.length === 1 && pay[0] === JOBS[job.id].gift);
}

export function jobNote(job: NightJob, home: boolean) {
  const info = JOBS[job.id];
  return job.stops.length < 2 ? `${info.title} · ${job.stops.length} of 2`
    : `${info.title} · Complete. ${home ? info.home : info.paid}`;
}
