/** Model requests arrive in groups. Keep a single way back to the pending scene. */
let waiting: Promise<void> | undefined;
function reconnect() {
  if (waiting) return waiting;
  waiting = new Promise<void>(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'panel download-recovery';
    dialog.setAttribute('aria-label', 'Scene paused');
    const heading = document.createElement('h2'), note = document.createElement('p'), retry = document.createElement('button');
    heading.textContent = 'Scene paused';
    const describe = () => {
      note.textContent = navigator.onLine
        ? 'Some scenery didn’t arrive. Try again to pick up where you left off.'
        : 'You’re offline. This scene will continue when you reconnect.';
    };
    const proceed = () => {
      window.removeEventListener('online', proceed);
      window.removeEventListener('offline', describe);
      dialog.close();
      dialog.remove();
      waiting = undefined;
      resolve();
    };
    describe();
    retry.textContent = 'Try again';
    retry.onclick = proceed;
    dialog.addEventListener('cancel', event => event.preventDefault());
    dialog.append(heading, note, retry);
    document.body.append(dialog);
    dialog.showModal();
    window.addEventListener('online', proceed);
    window.addEventListener('offline', describe);
  });
  return waiting;
}

/** Retry brief transport failures without changing the scene or repeating a game action. */
export async function download<T>(get: () => Promise<T>): Promise<T> {
  let delay = 200;
  for (;;) {
    try { return await get(); }
    catch (error) {
      const response = error instanceof Error && 'response' in error ? error.response : undefined;
      if (!(error instanceof TypeError || (response instanceof Response && response.status >= 500))) throw error;
      if (navigator.onLine && delay <= 800) {
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 4;
      } else {
        await reconnect();
        delay = 200;
      }
    }
  }
}
