// Démarrage et boucle de jeu.
import { closeCard, displayName, openCard } from './card.js';
import { createMap } from './map.js';
import { createGps, createSimulator, distance } from './geo.js';
import { createPlayer } from './player.js';
import { createRadar } from './radar.js';
import { GRADES, diagnose } from './security.js';

const DEMO_START = [48.8462, 2.3372]; // un jardin public à Paris
const TELEPORT_METERS = 250; // au-delà, on saute au lieu de glisser
const MAX_ACCURACY = 100; // position trop floue : ignorée
const PLAYER_SCALE = { 20: 3, 21: 4 }; // 2 aux autres zooms

const $ = (id) => document.getElementById(id);

const map = createMap($('map'), DEMO_START);
const player = createPlayer($('sprite'));
const radar = createRadar({
  onReveal(network, total) {
    const { grade } = diagnose(network);
    const label = `${displayName(network)} : ${GRADES[grade].label}`;
    map.addNetwork(network, grade, label, () => openCard(network));
    $('count').textContent = `${total} réseau${total > 1 ? 'x fictifs' : ' fictif'}`;
    $('count').hidden = false;
  },
  onRange: map.setNear,
});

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
  source?.stop();
  source = null;
  target = null;
}

function setTarget(position) {
  if (!target || distance(target, position) > TELEPORT_METERS) map.jumpTo(position);
  target = position;
  radar.moveTo(position).catch(() => setStatus('Réseaux indisponibles'));
}

function startGps() {
  stop();
  setStatus('Recherche GPS…');
  showPlaying(false);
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

$('start-gps').addEventListener('click', startGps);
$('start-sim').addEventListener('click', startSimulation);
$('zoom-in').addEventListener('click', () => zoom(1));
$('zoom-out').addEventListener('click', () => zoom(-1));
$('style-toggle').addEventListener('click', (event) => {
  const plain = map.toggleStyle();
  event.currentTarget.textContent = plain ? 'Rétro' : 'Plan';
  event.currentTarget.setAttribute('aria-pressed', String(plain));
});
map.onTileError(() => {
  if (!navigator.onLine) setStatus('Hors ligne : carte figée');
});

requestAnimationFrame(loop);
