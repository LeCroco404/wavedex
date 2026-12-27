// Révèle les réseaux proches du joueur.
import { loadCell } from './api.js';
import { cellsAround } from './cells.js';
import { distance } from './geo.js';

export const RANGE_METERS = 40;

export function createRadar({ onReveal, onRange }) {
  const cells = new Map(); // case -> réseaux
  const revealed = new Map(); // id -> { network, near }
  let position = null;

  function refresh() {
    for (const networks of cells.values()) {
      for (const network of networks) {
        const near = distance(position, network.position) <= RANGE_METERS;
        const known = revealed.get(network.id);
        if (!known && near) {
          revealed.set(network.id, { network, near });
          onReveal(network, revealed.size);
        } else if (known && known.near !== near) {
          known.near = near;
          onRange(network, near);
        }
      }
    }
  }

  return {
    isNear: (id) => revealed.get(id)?.near ?? false,

    async moveTo(next) {
      position = next;
      const missing = cellsAround(next, RANGE_METERS).filter((id) => !cells.has(id));
      await Promise.all(missing.map(async (id) => cells.set(id, await loadCell(id))));
      refresh();
    },
  };
}
