import * as THREE from 'three';

/** Shared sight line for the isometric camera, skyline and spell ribbons. */
export const PITCH = 0.66;
export const CAMERA_OFFSET = new THREE.Vector3(Math.cos(PITCH) * Math.SQRT1_2, Math.sin(PITCH), Math.cos(PITCH) * Math.SQRT1_2).multiplyScalar(90);
