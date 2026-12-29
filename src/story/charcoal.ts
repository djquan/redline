import type { World } from './world';

const sketches = ['beasts', 'boats', 'own-name'] as const;

export function charcoal(w: World, surface: 'arm' | 'school' | 'quay' | 'hearth', finger?: string) {
  const { name, look: { skin, cloth, accent } } = w.you;
  const sketch = sketches.find(id => w.has('margin-' + id)) ?? 'windows';
  return { charcoal: surface, sketch, name, skin, cloth, accent, finger } as const;
}

export type Charcoal = ReturnType<typeof charcoal>;
