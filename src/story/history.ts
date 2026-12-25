import { STORY } from './story';

export interface Exchange {
  speaker?: string;
  lines: string[];
  chosen?: string;
  check?: string;
}

export interface ChapterLog { id: string; history: Exchange[] }

/** The open chapter comes from the live journal. Leave prior gaps alone on older saves. */
export function validChapters(book: ChapterLog[], current: string | null | undefined): boolean {
  if (!Array.isArray(book)) return false;
  const limit = current == null ? STORY.length : STORY.findIndex(c => c.id === current);
  let previous = -1;
  for (const page of book) {
    const index = STORY.findIndex(c => c.id === page?.id);
    if (index <= previous || index >= limit || !Array.isArray(page.history)) return false;
    for (const turn of page.history) {
      if (!Array.isArray(turn?.lines) || !turn.lines.every(line => typeof line === 'string') ||
          [turn.speaker, turn.chosen, turn.check].some(s => s !== undefined && typeof s !== 'string')) return false;
    }
    previous = index;
  }
  return true;
}
