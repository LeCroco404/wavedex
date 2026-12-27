import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, cellBounds, cellsAround } from '../public/js/cells.js';
import { distance } from '../public/js/geo.js';

const PLACES = [[48.8462, 2.3372], [-33.86, 151.21], [0.001, -0.001], [64.1, -21.9]];

test('une position est dans les limites de sa case', () => {
  for (const [lat, lng] of PLACES) {
    const { south, north, west, east } = cellBounds(cellAt([lat, lng]));
    assert.ok(south <= lat && lat < north && west <= lng && lng < east);
  }
});

test('une case mesure environ 300 m de côté', () => {
  for (const place of PLACES) {
    const { south, north, west, east } = cellBounds(cellAt(place));
    assert.ok(Math.abs(distance([south, west], [north, west]) - 300) < 3);
    assert.ok(Math.abs(distance([south, west], [south, east]) - 300) < 3);
  }
});

test('le voisinage compte une à quatre cases, dont celle du joueur', () => {
  for (const place of PLACES) {
    const ids = cellsAround(place, 40);
    assert.ok(ids.length >= 1 && ids.length <= 4);
    assert.ok(ids.includes(cellAt(place)));
  }
});
