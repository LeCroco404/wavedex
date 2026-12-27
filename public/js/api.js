// Fournit les réseaux d'une case, avec un cache pour ne la charger qu'une fois.
// Pour l'instant les réseaux sont fictifs ; les vraies données passeront ici.
import { demoNetworks } from './demo.js';

const cache = new Map();

export function loadCell(id) {
  if (!cache.has(id)) {
    const request = Promise.resolve(id).then(demoNetworks);
    request.catch(() => cache.delete(id)); // un échec pourra être retenté
    cache.set(id, request);
  }
  return cache.get(id);
}
