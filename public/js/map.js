// Carte Leaflet, toujours centrée sur le joueur.
import { iconFor, iconUrl } from './icons.js';
import { RetroLayer } from './retro-layer.js';

const { L } = window;

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const START_ZOOM = 19;
const OPTIONS = {
  minZoom: 16,
  maxNativeZoom: 19, // limite d'OpenStreetMap ; au-delà, on agrandit
  maxZoom: 21,
  crossOrigin: 'anonymous',
  attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
};

export function createMap(element, start) {
  const map = L.map(element, {
    center: start,
    zoom: START_ZOOM,
    minZoom: OPTIONS.minZoom,
    maxZoom: OPTIONS.maxZoom,
    zoomControl: false,
    // Le joueur reste au centre : c'est lui qui bouge, pas la carte.
    dragging: false,
    touchZoom: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    boxZoom: false,
    keyboard: false,
    zoomAnimation: false,
    fadeAnimation: false,
  });
  map.attributionControl.setPrefix(false);

  const retro = new RetroLayer(TILE_URL, OPTIONS).addTo(map);
  const plain = L.tileLayer(TILE_URL, OPTIONS);

  // Leaflet ne déplace la carte que par pixels entiers. La caméra garde la
  // position exacte et le reste est appliqué en CSS, sinon les diagonales
  // avancent en escalier.
  let camera = null;

  function applyCamera() {
    const zoom = map.getZoom();
    const gap = camera.subtract(map.project(map.getCenter(), zoom));
    const whole = gap.round();
    if (whole.x || whole.y) map.panBy(whole, { animate: false });
    const rest = camera.subtract(map.project(map.getCenter(), zoom));
    const dpr = window.devicePixelRatio || 1;
    const snap = (value) => Math.round(-value * dpr) / dpr;
    element.style.transform = `translate(${snap(rest.x)}px, ${snap(rest.y)}px)`;
  }

  const onTileError = (callback) => {
    retro.on('tileerror', callback);
    plain.on('tileerror', callback);
  };

  const markers = new Map();
  const shadows = new Map();

  return {
    onTileError,

    // Silhouette sans nom ni note : le réseau existe, mais il faut s'approcher.
    addShadow(network) {
      shadows.set(network.id, L.marker(network.position, {
        icon: iconFor('shadow'), alt: '', interactive: false, keyboard: false, zIndexOffset: -10000, opacity: 0.45,
      }).addTo(map));
    },

    addNetwork(network, { grade, label, captured, onSelect }) {
      shadows.get(network.id)?.remove();
      shadows.delete(network.id);
      const marker = L.marker(network.position, { icon: iconFor(grade, captured), alt: label }).addTo(map);
      marker.on('click', onSelect);
      marker.on('keypress', ({ originalEvent }) => {
        if (originalEvent.key === 'Enter') onSelect();
      });
      markers.set(network.id, { marker, grade });
    },

    setNear(network, near) {
      markers.get(network.id)?.marker.getElement()?.classList.toggle('far', !near);
    },

    clearNetworks() {
      for (const { marker } of markers.values()) marker.remove();
      markers.clear();
      for (const shadow of shadows.values()) shadow.remove();
      shadows.clear();
    },

    creditWigle(active) {
      const credit = '<a href="https://wigle.net">WiGLE</a>';
      map.attributionControl.removeAttribution(credit);
      if (active) map.attributionControl.addAttribution(credit);
    },

    setCaptured(id, captured) {
      const entry = markers.get(id);
      if (!entry) return;
      // On change l'image sans recréer l'élément, pour garder le focus clavier.
      entry.marker.options.icon = iconFor(entry.grade, captured);
      entry.marker.getElement().src = iconUrl(entry.grade, captured);
    },

    jumpTo(position) {
      map.setView(position, map.getZoom(), { animate: false });
      camera = map.project(position, map.getZoom());
      applyCamera();
    },

    // Rapproche la vue de la cible. Renvoie le déplacement en pixels.
    stepTowards(position, ratio) {
      const target = map.project(position, map.getZoom());
      camera ??= target;
      const delta = target.subtract(camera);
      const close = Math.hypot(delta.x, delta.y) < 0.5;
      const move = close ? L.point(0, 0) : delta.multiplyBy(ratio);
      camera = close ? target : camera.add(move);
      applyCamera();
      return move;
    },

    zoomBy(amount) {
      const before = map.getZoom();
      const exact = camera && map.unproject(camera, before);
      map.setZoom(before + amount, { animate: false });
      const zoom = map.getZoom();
      if (exact) {
        camera = map.project(exact, zoom);
        applyCamera();
      }
      // Au-delà du zoom 19, Leaflet réutilise les tuiles : il faut les repeindre.
      if (Math.max(before, zoom) > OPTIONS.maxNativeZoom && map.hasLayer(retro)) retro.redraw();
      return { zoom, atMin: zoom <= OPTIONS.minZoom, atMax: zoom >= OPTIONS.maxZoom };
    },

    toggleStyle() {
      const showPlain = map.hasLayer(retro);
      map.removeLayer(showPlain ? retro : plain);
      map.addLayer(showPlain ? plain : retro);
      return showPlain;
    },
  };
}
