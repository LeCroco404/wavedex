// Petites box WiFi en pixel art. La couleur ET le symbole donnent la note,
// pour rester lisible sans distinguer les couleurs.
const COLORS = { red: '#e5484d', orange: '#f0882e', green: '#2fa84f', gray: '#8f8ca6', shadow: '#1d1b33' };
const SHADES = { red: '#b02f3a', orange: '#bd6019', green: '#1f7d3b', gray: '#6b6885', shadow: '#1d1b33' };

const BOX = [
  '..kk........kk..',
  '..kw........wk..',
  '..kw........wk..',
  '..kw........wk..',
  '.kkkkkkkkkkkkkk.',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kccccccccccccccK',
  'kddddddddddddddK',
  '.kkkkkkkkkkkkkk.',
  '..kk........kk..',
];

const SYMBOLS = {
  red: ['..ww..', '..ww..', '..ww..', '......', '..ww..'],
  orange: ['......', '.w...w', 'w.w.w.', '...w..', '......'],
  green: ['.....w', '....ww', 'w..ww.', 'wwww..', '.ww...'],
  gray: ['.www..', '...ww.', '..ww..', '......', '..ww..'],
};
SYMBOLS.shadow = SYMBOLS.gray; // réseau repéré, pas encore révélé

// Étoile ajoutée au-dessus d'un réseau capturé
const STAR = ['..a..', '..a..', 'aaaaa', '.aaa.', '.a.a.'];

const SIZE = 24; // marge transparente : zone tactile de 48 px
const LEFT = 4;
const TOP = 5;

function draw(grade, captured) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  const palette = { k: '#1d1b33', K: '#1d1b33', w: '#fff8e6', a: '#ffc94d', c: COLORS[grade], d: SHADES[grade] };
  const stamp = (rows, left, top) => rows.forEach((row, y) => [...row].forEach((letter, x) => {
    if (letter === '.') return;
    ctx.fillStyle = palette[letter];
    ctx.fillRect(left + x, top + y, 1, 1);
  }));
  stamp(BOX, LEFT, TOP);
  stamp(SYMBOLS[grade], LEFT + 5, TOP + 6);
  if (captured) {
    // Même étoile décalée dans les quatre sens : cela fait son contour.
    const outline = STAR.map((row) => row.replaceAll('a', 'k'));
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) stamp(outline, 10 + dx, 2 + dy);
    stamp(STAR, 10, 2);
  }
  return canvas.toDataURL();
}

const urls = {};
export function iconUrl(grade, captured = false) {
  return (urls[`${grade}:${captured}`] ??= draw(grade, captured));
}

const icons = {};
export function iconFor(grade, captured = false) {
  return (icons[`${grade}:${captured}`] ??= window.L.icon({
    iconUrl: iconUrl(grade, captured),
    iconSize: [SIZE * 2, SIZE * 2],
    iconAnchor: [SIZE, (TOP + BOX.length) * 2],
    className: 'network',
  }));
}
