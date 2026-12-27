// La collection du joueur, gardée en mémoire et recopiée dans le stockage.
import { vendorOf } from './oui.js';

export function createCollection(store, now = () => new Date()) {
  const captures = new Map();

  return {
    async load() {
      for (const capture of await store.all()) {
        if (!captures.has(capture.id)) captures.set(capture.id, capture);
      }
    },

    has: (id) => captures.has(id),
    get: (id) => captures.get(id),
    get size() { return captures.size; },

    // De la capture la plus récente à la plus ancienne
    list: () => [...captures.values()].sort((a, b) => b.number - a.number),

    // La capture vaut pour la partie en cours même si l'écriture échoue :
    // l'erreur est renvoyée pour prévenir le joueur.
    async capture(network) {
      if (captures.has(network.id)) return;
      const last = Math.max(0, ...[...captures.values()].map(({ number }) => number));
      // La position n'est volontairement pas gardée : la collection ne doit
      // pas raconter où le joueur est passé.
      const capture = {
        id: network.id,
        number: last + 1,
        ssid: network.ssid,
        encryption: network.encryption,
        lastSeen: network.lastSeen,
        vendor: vendorOf(network.id),
        demo: Boolean(network.demo),
        capturedAt: now().toISOString(),
      };
      captures.set(capture.id, capture);
      await store.put(capture);
    },

    async release(id) {
      await store.remove(id);
      captures.delete(id);
    },

    async clear() {
      await store.clear();
      captures.clear();
    },
  };
}
