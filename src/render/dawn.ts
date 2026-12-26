import * as THREE from 'three';

/** Borrow the Siding's existing lights. No second shadow map or extra draws.
 * The change runs beneath the dialogue and is already over on Continue. */
export function daybreak(
  horizon: THREE.Color, fill: THREE.HemisphereLight, sun: THREE.DirectionalLight,
  lamps: { base: number }[],
) {
  const violet = horizon.clone(), peach = new THREE.Color('#dc9690');
  const night = fill.color.clone(), blue = new THREE.Color('#d9e4ff');
  const ground = fill.groundColor.clone(), earth = new THREE.Color('#a16b70');
  const moon = sun.color.clone(), gold = new THREE.Color('#ffd19a');
  const high = sun.position.clone(), low = sun.target.position.clone().add(new THREE.Vector3(-24, 14, -9));
  const moonlight = sun.intensity, starlight = fill.intensity;
  const watts = lamps.map(l => l.base);
  let elapsed = 0, rising = false;
  function light(t: number) {
    horizon.lerpColors(violet, peach, t);
    fill.color.lerpColors(night, blue, t);
    fill.groundColor.lerpColors(ground, earth, t);
    fill.intensity = THREE.MathUtils.lerp(starlight, 1.56, t);
    sun.position.lerpVectors(high, low, t);
    sun.color.lerpColors(moon, gold, t);
    sun.intensity = THREE.MathUtils.lerp(moonlight, 3.25, t);
    for (const [i, lamp] of lamps.entries()) lamp.base = watts[i]! * (1 - 0.78 * t);
  }
  return {
    show(visible: boolean, animate: boolean) {
      rising = visible && animate;
      elapsed = 0;
      if (!rising) light(visible ? 1 : 0);
    },
    tick(dt: number, still: boolean) {
      if (!rising) return;
      elapsed = still ? 1 : Math.min(1, elapsed + dt / 1.85);
      light(THREE.MathUtils.smoothstep(elapsed, 0, 1));
      if (elapsed === 1) rising = false;
    },
  };
}
