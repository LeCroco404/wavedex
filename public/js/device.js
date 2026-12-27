// Installation sur l'écran d'accueil et écran maintenu allumé.
let wanted = false;
let lock = null;

async function requestLock() {
  if (!wanted || lock || document.visibilityState !== 'visible') return;
  try {
    const acquired = await navigator.wakeLock.request('screen');
    if (!wanted) return acquired.release();
    lock = acquired;
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* non pris en charge, ou refusé en économie d'énergie */ }
}

export function keepScreenOn(on) {
  wanted = on;
  if (on) requestLock();
  else lock?.release();
}

// Le navigateur relâche le verrou quand on quitte l'app : on le redemande.
document.addEventListener('visibilitychange', requestLock);

export function setupInstall(help) {
  const installed = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  help.hidden = installed || !ios;

  // Pas en local : le service worker gênerait d'autres projets sur le même port.
  if (['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}
