import { BOONS } from '../rules/boons';
import { keepsakeHint } from './gifts';
import type { Director } from './director';
import type { World } from './world';

export const seam = {
  id: 'orchard', label: 'Red seam', model: 'orchard-handle', at: { x: 6, y: 0 }, height: 4.8,
  gatherAt: [{ x: 5, y: 1 }, { x: 4, y: 2 }, { x: 6, y: 4 }, { x: 7, y: 5 }],
};
export const knowsOrchard = (w: World) => w.has('orchard-post-key') || w.has('orchard-tie-line');

export async function orchard(d: Director, w: World) {
  const door = { x: 5.29, y: 0.32 };
  await d.look(door, 0.36);
  const opening = w.has('teach-maps') ? 'Here’s the red seam Ellis drew in his first lesson. You can feel a draught.'
    : w.has('returned-exits') ? 'The taxi receipt was right. There’s a door behind that red line.'
    : w.tale.pack?.some(f => f.id === 'exits') ? 'The red line on your Emergency Exit Map ends here.'
    : 'You’ve crossed this floor three times now. That red line keeps getting longer.';
  await d.say(null, opening + ' A letter sticks out of drawer 41. The envelope smells of apples.');
  const turn = { id: 'turn-plate', text: 'Switch the brass digits. Make it 14.' };
  const leave = { id: 'leave-drawer', text: 'Leave it for now.' };
  const pick = await d.choose(null, 'The 4 and the 1 are hanging on little hooks.', [
    { id: 'read-tag', text: 'Read the envelope.' }, turn, leave,
  ]);
  if (pick.id === 'read-tag') {
    await d.look(door, 0.36, { acting: 'orchard-envelope' });
    await d.say(null, '14 Orchard Place. The postmark says NO SUCH STREET. Under it a small hand has written, “There was on Monday.”');
    const answer = await d.choose(null, 'Something on the other side is sniffing at the crack.', [turn, leave]);
    if (answer.id === leave.id) return;
  } else if (pick.id === leave.id) return;
  await d.showObject('orchard-door', true);
  await d.look(door, 0.32);
  await d.say(null, 'The drawers slide apart. A front door. Number 14. On the step, a key, a blue tube and a pair of green shoelaces. A note slides out from underneath.');
  await d.look(door, 0.36, { acting: 'orchard-note' });
  await d.say(null, '“Dear Post Office, our street moved again. Gran’s still at work. Please send her the key or mark the way from the station. You can keep the spare bit. Love, Kit.”');
  await d.look(door, 0.5);
  const choice = await d.choose(null, 'A neat row of tooth marks runs along the bottom of the note.', [
    { id: 'post-key', text: 'Post the key. Keep the laces.', gearHint: () => 'Free first Step each turn · ' + keepsakeHint(w, 'green-laces') },
    { id: 'tie-line', text: 'Mark the way with the laces. Keep the tube.', gearHint: () => 'Heal 6 HP within 30 feet once a fight · ' + keepsakeHint(w, 'mail-tube') },
  ]);
  const post = choice.id === 'post-key', item = post ? 'green-laces' : 'mail-tube';
  w.flag('orchard-' + choice.id);
  w.find(w.you.id, item, BOONS[item]!.name);
  w.did((post ? 'You posted Gran’s key.' : 'You left a green trail for Gran.') + ' Ask about 14 Orchard Place at Eckington Yard.');
  await d.showObject(post ? 'orchard-post' : 'orchard-line', true);
  await d.say(null, post ? 'The Blue Mail Tube whistles off through the letter slot. You tie the Signal Green Laces. Your feet take a step before you do.'
    : 'The laces run out along the track, still paying out after you tie the knot. You shoulder the Blue Mail Tube. It smells of sticking plaster.');
  await d.say(null, 'You tuck the envelope away. There’s a return stamp on the back. ECKINGTON YARD.');
}
