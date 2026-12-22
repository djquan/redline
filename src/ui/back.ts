/** Whatever the back gesture should press: the last button on screen marked as the way out. */
const wayOut = () => [...document.querySelectorAll<HTMLElement>('[data-back]')].filter((b) => b.checkVisibility()).at(-1);

/**
 * Makes the phone's back gesture mean "back" in the game rather than closing it. One spare history entry stands between
 * the game and the page before it. Going back uses that entry up, and the next tap puts it back.
 */
export function handleBack() {
  let spare = false;
  addEventListener('click', (ev) => { if (ev.isTrusted && !spare) { history.pushState(null, ''); spare = true; } }, true);
  addEventListener('popstate', () => {
    if (!spare) return;
    spare = false;
    const out = wayOut();
    if (out) out.click(); else history.back();
  });
}
