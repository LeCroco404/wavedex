// Découpe le monde en cases d'environ 300 m. Une case = une seule requête.
import { offset } from './geo.js';

const CELL_METERS = 300;
const METERS_PER_DEGREE = 111320;
const LAT_STEP = CELL_METERS / METERS_PER_DEGREE;

function lngStep(row) {
  const middle = ((row + 0.5) * LAT_STEP * Math.PI) / 180;
  return LAT_STEP / Math.max(Math.cos(middle), 0.01);
}

export function cellAt([lat, lng]) {
  const row = Math.floor(lat / LAT_STEP);
  return `${row}:${Math.floor(lng / lngStep(row))}`;
}

export function cellBounds(id) {
  const [row, col] = id.split(':').map(Number);
  const step = lngStep(row);
  return {
    south: row * LAT_STEP, north: (row + 1) * LAT_STEP,
    west: col * step, east: (col + 1) * step,
  };
}

// Cases touchées par un carré autour du joueur (une à quatre en pratique).
export function cellsAround(position, meters) {
  const ids = new Set();
  for (const east of [-meters, meters]) {
    for (const north of [-meters, meters]) ids.add(cellAt(offset(position, east, north)));
  }
  return [...ids];
}
