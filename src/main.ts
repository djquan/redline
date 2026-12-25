import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-400-italic.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya-sc/latin-700.css';
import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-900.css';
import './ui/style.css';
import { applyReading, downloadSave, showStorageWarning } from './ui/settings';
import { persist, save } from './game/store';
import { h } from './ui/dom';
import { App } from './game/app';
import { handleBack } from './ui/back';

const params = new URLSearchParams(location.search), seed = Number(params.get('seed')) || Math.floor(Math.random() * 2 ** 31);
function recover() {
  if (document.querySelector('.graphics-recovery')) return;
  const simple = h('button', { onclick: async () => {
    simple.disabled = true;
    message.textContent = 'Saving before switching to simple graphics…';
    save.settings.quality = 'low';
    if (await persist()) location.reload();
    else {
      simple.disabled = false;
      message.textContent = 'Your changes could not be saved. Download a copy before reloading.';
    }
  } }, 'Reload with simple graphics');
  const message = h('p', {}, 'The scene could not be drawn. Reload to return to your last saved move.');
  const box = h('dialog', { class: 'panel graphics-recovery', 'aria-label': 'Graphics interrupted' },
    h('h2', {}, 'Graphics interrupted'), message,
    h('div', { class: 'row' }, h('button', { onclick: downloadSave }, 'Download a copy'), h('button', { onclick: () => location.reload() }, 'Retry'), simple));
  // The canvas cannot accept another turn until a renderer has been created.
  box.addEventListener('cancel', e => e.preventDefault());
  document.body.append(box);
  box.showModal();
}

async function start() {
  applyReading();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applyReading);
  showStorageWarning();
  const app = new App(document.querySelector('#stage')!, document.querySelector('#ui')!, seed);
  app.stage.renderer.domElement.addEventListener('webglcontextlost', recover);
  /** Lets the browser tests find where on screen a square or a creature is. */
  Object.assign(window, { redline: app });
  handleBack();
  await app.start((new URLSearchParams(location.hash.slice(1)).get('join') ?? params.get('join'))?.toUpperCase() ?? null);
}
void start().catch(error => { console.error(error); recover(); });
