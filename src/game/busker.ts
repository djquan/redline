import { CLOTHS, HAIRS, type Look, SKINS } from '../rules/look';

const look: Look = { body: 'Rogue', skin: SKINS[3]!, hair: HAIRS[0]!, cloth: CLOTHS[4]!, accent: CLOTHS[1]!, scale: 0.98, headgear: false, cape: false, features: ['beard', 'satchel'] };
/** Plays through the whole fight. Nobody lays a hand on them, on either side. */
export const BUSKER = { id: 'busker', look, patter: ['Any requests?', '♪ ♫ ♪', 'This next one’s about a train.', '♫ ♪ ♫', 'Tips are welcome. Ducking, also.', '♪ ♪ ♫'] };
