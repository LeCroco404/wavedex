// Transforme les tuiles OpenStreetMap en pixel art, dans le navigateur.
//
// 1. Chaque pixel est rattaché à un type de terrain selon sa couleur.
// 2. Chaque bloc de 4x4 pixels prend le terrain majoritaire (les textes et
//    icônes, minoritaires, disparaissent presque tous).
// 3. Le bloc est peint avec une palette limitée et un petit motif.
//
// Au-delà du zoom maximal d'OpenStreetMap, le terrain est agrandi puis repeint :
// les pixels gardent la même taille à l'écran.

const { L } = window;

const TILE = 256;
const BLOCK = 4;
const GRID = TILE / BLOCK;

const GROUND = 0, ROAD = 1, MAIN = 2, BUILDING = 3, GRASS = 4, TREES = 5, WATER = 6, PLAZA = 7;
const TERRAINS = 8;
const IGNORE = 255;

// Couleurs du style standard d'OpenStreetMap -> terrain
const SOURCE = [
  ['f2efe9', GROUND], ['e0dfdf', GROUND], ['f2dad9', GROUND], ['ffd6d1', GROUND],
  ['ebdbe8', GROUND], ['ffffe5', GROUND], ['eef0d5', GROUND], ['f5e9c6', GROUND],
  ['ffffff', ROAD],
  ['f7fabf', MAIN], ['fcd6a4', MAIN], ['f9b29c', MAIN], ['e892a2', MAIN],
  ['d9d0c9', BUILDING], ['c4b6ab', BUILDING],
  ['cdebb0', GRASS], ['c8facc', GRASS], ['88e0be', GRASS], ['c8d7ab', GRASS], ['dffce2', GRASS],
  ['add19e', TREES], ['aedfa3', TREES], ['9dca8a', TREES],
  ['aad3df', WATER],
  ['dddde8', PLAZA], ['eeeeee', PLAZA],
].map(([hex, terrain]) => [...rgb(hex), terrain]);

// Palette du jeu : volontairement sourde, pour que le vert, l'orange et le
// rouge des réseaux ressortent.
const PALETTE = {
  ground: '#d9cda4', groundDot: '#cbbd92',
  road: '#f6ecd2',
  main: '#e6c88a',
  roof: '#8d84ad', roofLine: '#7d749e', wall: '#575080',
  grass: '#93b88a', tuft: '#7ca578',
  trees: '#5f9079', leaf: '#4c7a69',
  water: '#6fa5cf', wave: '#9cc6e2',
  plaza: '#c5bfc4', plazaLine: '#b7b0b8',
};
const COLORS = Object.fromEntries(
  Object.entries(PALETTE).map(([name, hex]) => [name, rgb(hex.slice(1))]),
);

function rgb(hex) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

const cache = new Map();

function terrainOf(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  let terrain = cache.get(key);
  if (terrain === undefined) {
    let best = 900; // au-delà de cet écart : texte, icône ou contour
    terrain = IGNORE;
    for (const [sr, sg, sb, t] of SOURCE) {
      const d = (r - sr) ** 2 + (g - sg) ** 2 + (b - sb) ** 2;
      if (d < best) { best = d; terrain = t; }
    }
    // Le bord des textes bruns ressemble à un bâtiment : on exige une couleur
    // presque exacte.
    if (terrain === BUILDING && best > 120) terrain = IGNORE;
    if (cache.size > 50000) cache.clear();
    cache.set(key, terrain);
  }
  return terrain;
}

function readTerrain(pixels) {
  const cells = new Uint8Array(GRID * GRID);
  const votes = new Uint8Array(TERRAINS);
  for (let cy = 0; cy < GRID; cy++) {
    for (let cx = 0; cx < GRID; cx++) {
      votes.fill(0);
      for (let y = 0; y < BLOCK; y++) {
        for (let x = 0; x < BLOCK; x++) {
          const i = ((cy * BLOCK + y) * TILE + cx * BLOCK + x) * 4;
          const t = terrainOf(pixels[i], pixels[i + 1], pixels[i + 2]);
          if (t !== IGNORE) votes[t]++;
        }
      }
      let winner = IGNORE;
      let max = 0;
      for (let t = 0; t < TERRAINS; t++) if (votes[t] > max) { max = votes[t]; winner = t; }
      cells[cy * GRID + cx] = winner;
    }
  }
  return smooth(cells);
}

// Un bloc isolé (reste de texte ou d'icône) prend le terrain de ses voisins.
function smooth(cells) {
  const out = cells.slice();
  const votes = new Uint8Array(TERRAINS);
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const self = cells[y * GRID + x];
      let same = 0;
      votes.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
          const t = cells[ny * GRID + nx];
          if (t === IGNORE) continue;
          votes[t]++;
          if (t === self) same++;
        }
      }
      if (self !== IGNORE && same >= 3) continue;
      let winner = self === IGNORE ? GROUND : self;
      let max = 0;
      for (let t = 0; t < TERRAINS; t++) if (votes[t] > max) { max = votes[t]; winner = t; }
      out[y * GRID + x] = winner;
    }
  }
  return out;
}

// Agrandit la grille par deux en gardant des diagonales nettes (Scale2x).
function enlarge(cells, size) {
  const big = size * 2;
  const out = new Uint8Array(big * big);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = cells[y * size + x];
      const up = y > 0 ? cells[(y - 1) * size + x] : c;
      const down = y < size - 1 ? cells[(y + 1) * size + x] : c;
      const left = x > 0 ? cells[y * size + x - 1] : c;
      const right = x < size - 1 ? cells[y * size + x + 1] : c;
      const sharp = up !== down && left !== right;
      const i = y * 2 * big + x * 2;
      out[i] = sharp && left === up ? left : c;
      out[i + 1] = sharp && up === right ? right : c;
      out[i + big] = sharp && left === down ? left : c;
      out[i + big + 1] = sharp && down === right ? right : c;
    }
  }
  return out;
}

function colorOf(cells, size, x, y) {
  const t = cells[y * size + x];
  const px = x % 8, py = y % 8; // motif répété : aucune couture entre tuiles
  switch (t) {
    case ROAD: return COLORS.road;
    case MAIN: return COLORS.main;
    case BUILDING: {
      const facade = y + 1 < size && cells[(y + 1) * size + x] !== BUILDING;
      if (facade) return COLORS.wall;
      return py % 4 === 3 ? COLORS.roofLine : COLORS.roof;
    }
    case GRASS:
      return (px === 1 && py === 2) || (px === 2 && py === 1) || (px === 5 && py === 6) || (px === 6 && py === 5)
        ? COLORS.tuft : COLORS.grass;
    case TREES: return (px % 4 < 2) === (py % 4 < 2) ? COLORS.leaf : COLORS.trees;
    case WATER:
      return (py === 2 && px < 3) || (py === 6 && px > 3 && px < 7) ? COLORS.wave : COLORS.water;
    case PLAZA: return px % 4 === 0 || py % 4 === 0 ? COLORS.plazaLine : COLORS.plaza;
    default: return (px === 2 && py === 5) || (px === 6 && py === 1) ? COLORS.groundDot : COLORS.ground;
  }
}

function paint(canvas, image, enlargements) {
  const source = document.createElement('canvas');
  source.width = source.height = TILE;
  const sctx = source.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(image, 0, 0, TILE, TILE);
  let cells = readTerrain(sctx.getImageData(0, 0, TILE, TILE).data);
  let size = GRID;
  for (let i = 0; i < enlargements; i++) {
    cells = enlarge(cells, size);
    size *= 2;
  }
  canvas.width = canvas.height = size;

  const ctx = canvas.getContext('2d');
  const out = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const [r, g, b] = colorOf(cells, size, x, y);
      out.data[i] = r;
      out.data[i + 1] = g;
      out.data[i + 2] = b;
      out.data[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

export const RetroLayer = L.GridLayer.extend({
  initialize(url, options) {
    this._url = url;
    L.setOptions(this, options);
  },

  createTile({ x, y, z }, done) {
    const canvas = document.createElement('canvas');
    const enlargements = Math.max(0, this._map.getZoom() - z);
    const image = new Image();
    image.crossOrigin = 'anonymous'; // nécessaire pour lire les pixels
    image.onload = () => {
      try {
        paint(canvas, image, enlargements);
        done(null, canvas);
      } catch (error) {
        done(error, canvas);
      }
    };
    image.onerror = () => done(new Error('Tuile indisponible'), canvas);
    image.src = L.Util.template(this._url, { x, y, z });
    return canvas;
  },
});
