// Intermédiaire entre l'app et l'API WiGLE. Les identifiants restent ici, côté
// serveur, et seul le détenteur du code d'accès peut l'utiliser : la licence
// WiGLE interdit d'ouvrir les données à des tiers.
import { createHash, timingSafeEqual } from 'node:crypto';
import { cellBounds } from '../../public/js/cells.js';

const WIGLE_URL = 'https://api.wigle.net/api/v2/network/search';
const CELL = /^-?\d{1,5}:-?\d{1,6}$/;
const MIN_CODE_LENGTH = 20;

const reply = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
});

// Comparaison à durée constante : le temps de réponse ne dit rien du code.
function sameText(a, b) {
  const digest = (text) => createHash('sha256').update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}

function parseCell(id) {
  if (!CELL.test(id)) return null;
  const bounds = cellBounds(id);
  const valid = bounds.south >= -85 && bounds.north <= 85 && bounds.west >= -181 && bounds.east <= 181;
  return valid ? bounds : null;
}

// Ne garde que les champs utiles à l'app.
function simplify(network) {
  const { netid, ssid, encryption, trilat, trilong, lasttime } = network;
  if (typeof netid !== 'string' || !Number.isFinite(trilat) || !Number.isFinite(trilong)) return null;
  return {
    id: netid.toUpperCase(),
    ssid: typeof ssid === 'string' ? ssid : '',
    encryption: typeof encryption === 'string' ? encryption : 'unknown',
    position: [trilat, trilong],
    lastSeen: /^\d{4}-\d{2}/.test(lasttime ?? '') ? lasttime.slice(0, 7) : null,
  };
}

export default async function handler(request) {
  const { WIGLE_API_NAME, WIGLE_API_TOKEN, WAVEDEX_ACCESS_CODE = '' } = process.env;
  if (request.method !== 'GET') return reply(405, { error: 'method' });
  if (!WIGLE_API_NAME || !WIGLE_API_TOKEN || WAVEDEX_ACCESS_CODE.length < MIN_CODE_LENGTH) {
    console.error('Configuration incomplète : voir .env.example');
    return reply(503, { error: 'config' });
  }
  if (!sameText(request.headers.get('x-wavedex-code') ?? '', WAVEDEX_ACCESS_CODE)) {
    return reply(401, { error: 'code' });
  }
  const bounds = parseCell(new URL(request.url).searchParams.get('cell') ?? '');
  if (!bounds) return reply(400, { error: 'cell' });

  const query = new URLSearchParams({
    onlymine: 'false',
    latrange1: bounds.south.toFixed(6),
    latrange2: bounds.north.toFixed(6),
    longrange1: bounds.west.toFixed(6),
    longrange2: bounds.east.toFixed(6),
    resultsPerPage: '100',
  });

  try {
    const response = await fetch(`${WIGLE_URL}?${query}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${Buffer.from(`${WIGLE_API_NAME}:${WIGLE_API_TOKEN}`).toString('base64')}`,
      },
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json().catch(() => ({}));
    const message = String(data.error ?? data.message ?? '');
    if (response.status === 429 || /too many/i.test(message)) return reply(429, { error: 'quota' });
    if (response.status === 401 || response.status === 403) {
      console.error('WiGLE refuse les identifiants');
      return reply(502, { error: 'credentials' });
    }
    if (!response.ok || data.success !== true || !Array.isArray(data.results)) {
      console.error('Réponse WiGLE inattendue, statut', response.status);
      return reply(502, { error: 'wigle' });
    }
    return reply(200, { networks: data.results.map(simplify).filter(Boolean) });
  } catch (error) {
    // Ni la case ni le code ne sont écrits dans les journaux.
    console.error('WiGLE injoignable :', error.name);
    return reply(502, { error: 'wigle' });
  }
}

export const config = {
  path: '/api/networks',
  // Freine les essais de codes au hasard.
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
