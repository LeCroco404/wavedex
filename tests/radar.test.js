import test from 'node:test';
import assert from 'node:assert/strict';
import { offset, windTo } from '../public/js/geo.js';
import { createRadar } from '../public/js/radar.js';

const HERE = [43.45, 5.68];

function setup(networks) {
  const seen = { revealed: [], spotted: [], nearest: null };
  const radar = createRadar({
    loadCell: async () => networks,
    onReveal: (network) => seen.revealed.push(network.id),
    onRange() {},
    onSpot: (network) => seen.spotted.push(network.id),
    onProblem() {},
    onNearest: (nearest) => { seen.nearest = nearest; },
  });
  return { radar, seen };
}

test('un réseau hors de portée est signalé sans être révélé', async () => {
  const { radar, seen } = setup([{ id: 'loin', position: offset(HERE, 120, 0) }]);
  await radar.moveTo(HERE);
  assert.deepEqual(seen.revealed, []);
  assert.ok(Math.abs(seen.nearest.meters - 120) < 1);
  await radar.moveTo(offset(HERE, 100, 0));
  assert.deepEqual(seen.revealed, ['loin']);
  await radar.moveTo(HERE);
  assert.deepEqual(seen.spotted, ['loin'], 'une seule silhouette, jamais après la révélation');
});

test('une zone vide ne signale rien', async () => {
  const { radar, seen } = setup([]);
  await radar.moveTo(HERE);
  assert.equal(seen.nearest, null);
});

test('la direction est juste', () => {
  const cases = { nord: [0, 100], 'nord-est': [70, 70], est: [100, 0], sud: [0, -100], ouest: [-100, 0], 'sud-ouest': [-70, -70] };
  for (const [wind, [east, north]] of Object.entries(cases)) {
    assert.equal(windTo(HERE, offset(HERE, east, north)), wind);
  }
});
