import { swatch } from './wardrobe';

const heights = [0.94, 1.49, 1.71, 2.23, 2.42, 2.61, 2.82];
const ink = '#282c3b';

/** Ada signs her things with a five. The curve opens to the right. */
export function backwardFive(color = ink) {
  const { cord, finish } = swatch('backward-five');
  cord(color, 0.017, [
    [-0.08, 0.11, 0], [0.057, 0.11, 0], [0.064, 0.02, 0], [-0.054, 0.008, 0],
    [-0.069, -0.088, 0], [0, -0.113, 0], [0.071, -0.086, 0],
  ]);
  return finish();
}

export function marks(name: string) {
  const paper = name === 'height-rubbing';
  const { panel, finish } = swatch(name);
  if (paper) {
    panel('#ffedc5', 0.43, 2.75, 0.018, 0, 1.7, 0.068);
    for (const y of [0.79, 2.12]) panel('#d1ae82', 0.42, 0.02, 0.01, 0, y, 0.08);
  } else {
    panel('#bf7243', 0.48, 3.42, 0.11, 0, 1.71, 0);
    panel('#f5c57d', 0.41, 3.3, 0.09, 0, 1.7, 0.029);
  }
  for (const [i, y] of heights.entries()) {
    if (paper && i === 0) continue;
    panel(paper ? '#676575' : ink, 0.254, 0.045, 0.03, -0.038, y, 0.096, Math.sin(i * 2.7) * 0.072);
    panel(paper || i === 0 ? ink : '#c13522', 0.05, 0.13, 0.023, 0.106, y + 0.069, 0.096, 0.39);
  }
  if (name === 'six-strip') panel('#226ac9', 0.28, 0.059, 0.05, 0.035, 2.895, 0.087, -0.05);
  const strip = finish(), five = backwardFive(paper ? '#676575' : '#b62920');
  five.scale.set(1.08, 1.16, 1);
  five.position.set(-0.042, 1.98, 0.102);
  strip.add(five);
  return strip;
}
