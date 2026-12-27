// Deux sources de position avec la même interface :
//   start({ onPosition, onError }) puis stop()

const METERS_PER_DEGREE = 111320;

export function offset([lat, lng], east, north) {
  return [
    lat + north / METERS_PER_DEGREE,
    lng + east / (METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180)),
  ];
}

export function distance([lat1, lng1], [lat2, lng2]) {
  const x = (lng2 - lng1) * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
  return Math.hypot(x, lat2 - lat1) * METERS_PER_DEGREE;
}

const WINDS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];

export function windTo([lat1, lng1], [lat2, lng2]) {
  const east = (lng2 - lng1) * Math.cos((lat1 * Math.PI) / 180);
  const turn = Math.atan2(east, lat2 - lat1) / (2 * Math.PI);
  return WINDS[(Math.round(turn * 8) + 8) % 8];
}

export function createGps() {
  let watchId = null;
  return {
    start({ onPosition, onError }) {
      if (!window.isSecureContext) return onError('insecure');
      if (!navigator.geolocation) return onError('unavailable');
      watchId = navigator.geolocation.watchPosition(
        ({ coords }) => onPosition([coords.latitude, coords.longitude], coords.accuracy),
        (error) => onError(error.code === 1 ? 'denied' : error.code === 3 ? 'timeout' : 'unavailable'),
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
      );
    },
    stop() {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      watchId = null;
    },
  };
}

// Touches physiques : ZQSD sur un clavier français, WASD sur un clavier anglais.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
const VECTORS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };

export function createSimulator(start, dpad) {
  const SPEED = 12; // mètres par seconde : plus rapide qu'un vrai piéton
  const pressed = new Set();
  let position = start;
  let frame = null;
  let last = 0;
  let listeners = null;

  function tick(now, onPosition) {
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    let east = 0, north = 0;
    for (const direction of pressed) {
      east += VECTORS[direction][0];
      north += VECTORS[direction][1];
    }
    const length = Math.hypot(east, north);
    if (length) {
      const meters = (SPEED * seconds) / length;
      position = offset(position, east * meters, north * meters);
      onPosition(position, 0);
    }
    frame = requestAnimationFrame((t) => tick(t, onPosition));
  }

  return {
    start({ onPosition }) {
      listeners = new AbortController();
      const { signal } = listeners;
      window.addEventListener('keydown', (event) => {
        const direction = KEYS[event.code];
        if (event.target.closest?.('#dex')) return; // les flèches y font défiler la liste
        if (!direction || event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        pressed.add(direction);
      }, { signal });
      window.addEventListener('keyup', (event) => pressed.delete(KEYS[event.code]), { signal });
      window.addEventListener('blur', () => pressed.clear(), { signal });
      for (const button of dpad.querySelectorAll('[data-dir]')) {
        const { dir } = button.dataset;
        button.addEventListener('pointerdown', (event) => {
          button.setPointerCapture(event.pointerId);
          pressed.add(dir);
        }, { signal });
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
          button.addEventListener(type, () => pressed.delete(dir), { signal });
        }
        button.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
      }
      last = performance.now();
      onPosition(position, 0);
      frame = requestAnimationFrame((t) => tick(t, onPosition));
    },
    stop() {
      cancelAnimationFrame(frame);
      listeners?.abort();
      pressed.clear();
    },
  };
}
