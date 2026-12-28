/** Whatever the back gesture should press: the last button on screen marked as the way out. */
const wayOut = () => [...document.querySelectorAll<HTMLElement>('[data-back]')].filter((b) => b.checkVisibility()).at(-1);
/** A question on top of everything else that has to be answered first. */
const unanswered = () => { const top = [...document.querySelectorAll<HTMLElement>('.modal')].filter((m) => m.checkVisibility()).at(-1); return !!top && !top.querySelector('[data-back]'); };

/** How many times in a row Back works without a tap in between. */
const SPARES = 4;

/**
 * Makes the phone's back gesture mean "back" in the game rather than closing it. Spare history entries stand between
 * the game and the page before it, each numbered so a reload knows where it is. Going back uses one up, and the next tap
 * tops them up. It has to be a tap: Chrome skips entries a page adds by itself.
 */
export function handleBack() {
  let at = (history.state as number | null) ?? 0;
  addEventListener('click', (ev) => { if (ev.isTrusted) while (at < SPARES) history.pushState(++at, ''); }, true);
  // Native dialogs and the battle map have their own Escape behavior.
  addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || ev.defaultPrevented || ev.repeat || ev.isComposing || document.querySelector('dialog[open]')) return;
    const out = wayOut();
    if (out?.closest('.screen:not(.title), .modal[role=dialog]') && !unanswered()) {
      ev.preventDefault();
      out.click();
    }
  });
  addEventListener('popstate', (ev) => {
    const was = at;
    at = (ev.state as number | null) ?? 0;
    if (at > was || unanswered()) return;
    const out = wayOut();
    if (out) out.click(); else history.go(-at || -1);
  });
}
