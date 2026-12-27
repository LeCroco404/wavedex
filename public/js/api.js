// Deux sources de réseaux avec la même fonction : loadCell(id) -> réseaux.
import { demoNetworks } from './demo.js';

const MINUTE = 60_000;
export const CACHE_DAYS = 30;
const CACHE_MS = CACHE_DAYS * 24 * 60 * MINUTE;

const FAILURES = {
  code: ['Code d’accès refusé', Infinity],
  quota: ['Quota WiGLE du jour épuisé', 60 * MINUTE],
  config: ['Serveur à configurer', 10 * MINUTE],
  credentials: ['Clé WiGLE refusée', 10 * MINUTE],
  other: ['Réseaux indisponibles', MINUTE],
};

// Une case n'est demandée qu'une fois, même si le joueur y repasse.
function once(load) {
  const pending = new Map();
  return (id) => {
    if (!pending.has(id)) {
      const request = load(id);
      request.catch(() => pending.delete(id)); // un échec pourra être retenté
      pending.set(id, request);
    }
    return pending.get(id);
  };
}

export const createDemoSource = () => ({ loadCell: once(async (id) => demoNetworks(id)) });

export function createLiveSource({ code, cells, request = (...args) => fetch(...args), now = Date.now }) {
  let failure = null; // { error, until } : on n'insiste pas après un échec

  async function load(id) {
    const saved = await cells.get(id).catch(() => undefined);
    if (saved && now() - saved.fetchedAt < CACHE_MS) return saved.networks;
    if (failure && now() < failure.until) throw failure.error;

    let reason = 'other';
    try {
      const response = await request(`/api/networks?cell=${encodeURIComponent(id)}`, {
        headers: { 'X-WaveDex-Code': code },
      });
      const body = await response.json();
      if (response.ok) {
        failure = null;
        await cells.put({ id, fetchedAt: now(), networks: body.networks }).catch(() => {});
        return body.networks;
      }
      if (Object.hasOwn(FAILURES, body.error)) reason = body.error;
    } catch { /* hors ligne ou réponse illisible */ }

    const [message, delay] = FAILURES[reason];
    failure = { error: new Error(message), until: now() + delay };
    throw failure.error;
  }

  return { loadCell: once(load) };
}
