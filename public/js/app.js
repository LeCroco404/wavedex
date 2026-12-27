// Démarrage et boucle de jeu.
import { forgetCode, getCode, saveCode } from './access.js';
import { CACHE_DAYS, createDemoSource, createLiveSource } from './api.js';
import { closeCard, displayName, openCard, refreshCard } from './card.js';
import { createCollection } from './collection.js';
import { createDex } from './dex.js';
import { createMap } from './map.js';
import { createGps, createSimulator, distance, windTo } from './geo.js';
import { createPlayer } from './player.js';
import { RANGE_METERS, createRadar } from './radar.js';
import { GRADES, diagnose } from './security.js';
import { cells, store } from './store.js';
import { keepScreenOn, setupInstall } from './device.js';

const DEMO_START = [48.8555, 2.3636]; // un carrefour à Paris, près d'un parc
const TELEPORT_METERS = 250; // au-delà, on saute au lieu de glisser
const MAX_ACCURACY = 100; // position trop floue : ignorée
const PLAYER_SCALE = { 20: 3, 21: 4 }; // 2 aux autres zooms

const $ = (id) => document.getElementById(id);

const map = createMap($('map'), DEMO_START);
const player = createPlayer($('sprite'));
const collection = createCollection(store);
const unsaved = new Set(); // captures que le navigateur a refusé d'enregistrer
const DAY = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long' });

const dex = createDex(collection, {
  onSelect: (capture) => openCard(capture, releaseAction),
  async onClear() {
    const ids = collection.list().map(({ id }) => id);
    try {
      await collection.clear();
      ids.forEach((id) => map.setCaptured(id, false));
    } catch {
      setStatus('Effacement impossible');
    }
    dex.refresh();
  },
});

// Action proposée par la fiche quand on l'ouvre depuis la carte
function captureAction(network) {
  const capture = collection.get(network.id);
  if (capture) {
    return {
      label: 'Dans ta collection',
      note: unsaved.has(capture.id)
        ? 'Non sauvegardé : ce réseau disparaîtra à la fermeture. Es-tu en navigation privée ?'
        : `Capturé le ${DAY.format(new Date(capture.capturedAt))}`,
    };
  }
  if (!radar?.isNear(network.id)) return { label: 'Capturer', note: 'Trop loin : rapproche-toi à moins de 40 m.' };
  return {
    label: 'Capturer',
    async run() {
      const saving = collection.capture(network);
      map.setCaptured(network.id, true);
      dex.refresh();
      refreshCard();
      try {
        await saving;
        // Demande au navigateur de ne pas effacer la collection tout seul.
        navigator.storage?.persist?.().catch(() => {});
      } catch {
        unsaved.add(network.id);
        refreshCard();
      }
    },
  };
}

// Action proposée quand on l'ouvre depuis la collection
function releaseAction(capture) {
  return {
    label: 'Relâcher',
    quiet: true,
    note: `Capturé le ${DAY.format(new Date(capture.capturedAt))}`,
    async run() {
      try {
        await collection.release(capture.id);
        map.setCaptured(capture.id, false);
      } catch {
        return setStatus('Suppression impossible');
      }
      closeCard();
      dex.refresh();
      $('dex-close').focus();
    },
  };
}

let radar = null;
let hud = { total: 0, live: false, problem: null, hint: '' };

function renderCount() {
  const { total, live, problem } = hud;
  const plural = total > 1;
  const count = `${total} réseau${plural ? 'x' : ''}${live ? '' : ` fictif${plural ? 's' : ''}`}`;
  const text = problem ?? count;
  if ($('count').textContent !== text) $('count').textContent = text;
  $('count').hidden = false;
  if ($('hint').textContent !== hud.hint) $('hint').textContent = hud.hint;
  $('hint').hidden = !hud.hint || Boolean(problem);
}

const radarEvents = {
  onReveal(network, total) {
    const { grade } = diagnose(network);
    const label = `${displayName(network)} : ${GRADES[grade].label}`;
    map.addNetwork(network, {
      grade,
      label,
      captured: collection.has(network.id),
      onSelect: () => openCard(network, captureAction),
    });
    hud.total = total;
    renderCount();
  },
  onRange(network, near) {
    map.setNear(network, near);
    refreshCard();
  },
  onSpot: map.addShadow,
  // Rien à portée : on indique où aller, ou que la zone est vide.
  onNearest(nearest, position) {
    if (!nearest) hud.hint = hud.loaded ? 'Aucun réseau connu ici' : 'Recherche…';
    else if (nearest.meters <= RANGE_METERS) hud.hint = '';
    else hud.hint = `À ${Math.round(nearest.meters / 10) * 10} m, ${windTo(position, nearest.position)}`;
    renderCount();
  },
  onProblem(problem) {
    if (!hud.loaded) {
      hud.loaded = true;
      if (hud.hint === 'Recherche…') hud.hint = 'Aucun réseau connu ici';
    }
    hud.problem = problem;
    renderCount();
  },
};

function startRadar(code) {
  const { loadCell } = code ? createLiveSource({ code, cells }) : createDemoSource();
  hud = { total: 0, live: Boolean(code), problem: null, hint: '', loaded: false };
  map.clearNetworks();
  map.creditWigle(hud.live);
  radar = createRadar({ loadCell, ...radarEvents });
  renderCount();
}

let source = null;
let target = null; // dernière position connue
let lastMove = 0;
let lastFrame = 0;

const GPS_ERRORS = {
  insecure: 'Le GPS exige une adresse en https (ou localhost). La simulation fonctionne ici.',
  denied: 'La localisation est refusée. Autorise-la pour ce site dans les réglages du navigateur, puis réessaie.',
  unavailable: 'Position introuvable. Réessaie dehors, ou passe en simulation.',
  timeout: 'Le GPS ne répond pas. Réessaie dehors, ou passe en simulation.',
};

function setStatus(text) {
  if ($('status').textContent !== text) $('status').textContent = text;
}

function showPlaying(simulated) {
  $('menu').hidden = true;
  $('tools').hidden = false;
  $('dpad').hidden = !simulated;
}

function stop() {
  closeCard();
  keepScreenOn(false);
  source?.stop();
  radar?.stop();
  source = null;
  target = null;
}

function setTarget(position) {
  if (!target || distance(target, position) > TELEPORT_METERS) map.jumpTo(position);
  target = position;
  radar.moveTo(position);
}

function startGps() {
  stop();
  setStatus('Recherche GPS…');
  showPlaying(false);
  startRadar(getCode());
  keepScreenOn(true); // le GPS s'arrête quand l'écran s'éteint
  source = createGps();
  source.start({
    onPosition(position, accuracy) {
      const meters = Math.round(accuracy);
      if (accuracy > MAX_ACCURACY) return setStatus(`GPS imprécis (${meters} m)`);
      setStatus(`GPS à ${meters} m près`);
      // À l'arrêt, le GPS tremble de quelques mètres : on ne bouge pas pour ça.
      if (target && distance(target, position) < Math.min(accuracy / 2, 5)) return;
      setTarget(position);
    },
    onError(reason) {
      // Une coupure passagère (tunnel) ne doit pas interrompre la partie.
      if (target && reason !== 'denied') return setStatus('Signal GPS perdu');
      stop();
      setStatus('GPS indisponible');
      $('menu-text').textContent = GPS_ERRORS[reason];
      $('menu').hidden = false;
    },
  });
}

function startSimulation() {
  stop();
  setStatus('Simulation');
  showPlaying(true);
  startRadar(null); // la simulation n'utilise jamais les vraies données
  source = createSimulator(DEMO_START, $('dpad'));
  source.start({ onPosition: setTarget });
}

function loop(now) {
  const elapsed = Math.min(now - lastFrame, 100);
  lastFrame = now;
  if (target) {
    const move = map.stepTowards(target, 1 - Math.exp(-elapsed / 180));
    if (move.x || move.y) {
      player.face(move.x, move.y);
      lastMove = now;
    }
  }
  player.draw(lastMove > 0 && now - lastMove < 120, now);
  requestAnimationFrame(loop);
}

function zoom(amount) {
  const { zoom: level, atMin, atMax } = map.zoomBy(amount);
  $('player').style.setProperty('--scale', PLAYER_SCALE[level] ?? 2);
  $('zoom-in').disabled = atMax;
  $('zoom-out').disabled = atMin;
}

function renderAccess() {
  const active = Boolean(getCode());
  $('access-form').hidden = active;
  $('access-active').hidden = !active;
}

$('access-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const code = $('access-code').value.trim();
  if (!code) return;
  saveCode(code);
  $('access-code').value = '';
  renderAccess();
});
$('access-forget').addEventListener('click', async () => {
  forgetCode();
  renderAccess();
  await cells.clear().catch(() => {});
});
renderAccess();

$('menu-open').addEventListener('click', () => {
  stop();
  setStatus('En pause');
  $('tools').hidden = true;
  $('dpad').hidden = true;
  $('menu').hidden = false;
});
$('start-gps').addEventListener('click', startGps);
$('start-sim').addEventListener('click', startSimulation);
$('zoom-in').addEventListener('click', () => zoom(1));
$('zoom-out').addEventListener('click', () => zoom(-1));
$('style-toggle').addEventListener('click', (event) => {
  const plain = map.toggleStyle();
  event.currentTarget.textContent = plain ? 'Rétro' : 'Plan';
  event.currentTarget.setAttribute('aria-pressed', String(plain));
});
window.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || closeCard()) return;
  if (dex.isOpen) dex.close();
});
map.onTileError(() => {
  if (!navigator.onLine) setStatus('Hors ligne : carte figée');
});

setupInstall($('install'));
requestAnimationFrame(loop);

collection.load().then(() => {
  // Des réseaux ont pu être révélés avant la fin de la lecture.
  collection.list().forEach(({ id }) => map.setCaptured(id, true));
  dex.refresh();
  refreshCard();
}).catch(() => setStatus('Collection illisible'));

// Efface les zones trop anciennes, qui contiennent aussi des lieux visités.
cells.all().then((saved) => Promise.all(saved
  .filter(({ fetchedAt }) => Date.now() - fetchedAt > CACHE_DAYS * 86_400_000)
  .map(({ id }) => cells.remove(id)))).catch(() => {});
