import { MONSTER_LOOKS } from '../rules/data/monster-looks';
import type { Bystander } from './director';
import type { Tale } from './world';

export const nicknames = [
  { id: 'name-button', name: 'Button', text: '“Button. Look at her nose.”', reply: 'Button. Would you kindly do yourself up? I need both hands for the wheel.' },
  { id: 'name-monday', name: 'Monday', text: '“Monday. Her first day off.”', reply: 'Monday. I might take that one off myself. We could go up to the shallows.' },
  { id: 'name-velvet', name: 'Velvet', text: '“Velvet. Have you felt her wings?”', reply: 'Velvet. Let me try. Oh. Rather like the inside of a rabbit’s ear.' },
];

export function rayName(t: Tale) {
  if (t.flags.includes('all-rays')) return nicknames.find(n => t.flags.includes(n.id))?.name;
}

export function pup(x: number, y: number, towardX: number, towardY: number): Bystander {
  return { id: 'extra-pup', look: { ...MONSTER_LOOKS['bell-ray']!, scale: 0.85, tint: '#198ac6' },
    at: { x, y }, facing: { x: towardX, y: towardY } };
}
