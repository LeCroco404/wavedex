// Révèle les réseaux proches du joueur. Un radar dure le temps d'une partie.
import { cellsAround } from './cells.js';
import { distance } from './geo.js';

export const RANGE_METERS = 40;

export function createRadar({ loadCell, onReveal, onRange, onSpot, onProblem, onNearest }) {
  const cells = new Map(); // case -> réseaux
  const revealed = new Map(); // id -> { network, near }
  const spotted = new Set(); // réseaux déjà montrés en silhouette
  let position = null;
  let stopped = false;

  function refresh() {
    let nearest = null; // réseau connu le plus proche, même hors de portée
    for (const networks of cells.values()) {
      for (const network of networks) {
        const meters = distance(position, network.position);
        const near = meters <= RANGE_METERS;
        if (!nearest || meters < nearest.meters) nearest = { meters, position: network.position };
        const known = revealed.get(network.id);
        if (!known && near) {
          revealed.set(network.id, { network, near });
          onReveal(network, revealed.size);
        } else if (known && known.near !== near) {
          known.near = near;
          onRange(network, near);
        } else if (!known && !spotted.has(network.id)) {
          spotted.add(network.id);
          onSpot(network);
        }
      }
    }
    onNearest(nearest, position);
  }

  return {
    isNear: (id) => revealed.get(id)?.near ?? false,

    async moveTo(next) {
      position = next;
      refresh(); // les cases déjà chargées n'attendent pas les autres
      const missing = cellsAround(next, RANGE_METERS).filter((id) => !cells.has(id));
      if (!missing.length) return onProblem(null);
      const results = await Promise.allSettled(missing.map(loadCell));
      if (stopped) return;
      results.forEach(({ value }, i) => { if (value) cells.set(missing[i], value); });
      refresh();
      onProblem(results.find(({ reason }) => reason)?.reason.message ?? null);
    },

    stop() { stopped = true; },
  };
}
