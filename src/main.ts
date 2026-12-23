import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-400-italic.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya-sc/latin-700.css';
import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-900.css';
import './ui/style.css';
import { App } from './game/app';
import { handleBack } from './ui/back';

const params = new URLSearchParams(location.search), seed = Number(params.get('seed')) || Math.floor(Math.random() * 2 ** 31);
const app = new App(document.querySelector('#stage')!, document.querySelector('#ui')!, seed);
/** Lets the browser tests find where on screen a square or a creature is. */
Object.assign(window, { redline: app });
handleBack();
void app.start(params.get('join')?.toUpperCase() ?? null);
