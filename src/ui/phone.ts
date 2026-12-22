import { save } from '../game/store';

export const touch = matchMedia('(pointer: coarse)');
export const canBuzz = () => touch.matches && 'vibrate' in navigator;
/** Shakes the phone. Lengths are milliseconds on, off, on. */
export function buzz(...lengths: number[]) { if (save.settings.buzz && canBuzz()) navigator.vibrate(lengths); }

export const canFill = () => touch.matches && document.fullscreenEnabled;
/** Hides the browser's own bars, or brings them back. */
export function fill() { return document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); }
