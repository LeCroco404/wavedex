// Personnage 16x16 dessiné en texte : une lettre = une couleur.
const COLORS = {
  k: '#1d1b33', // contour
  h: '#2fb3a6', H: '#1f8a86', // capuche
  s: '#f2c9a0', // visage
  a: '#ffc94d', // antenne et badge
  c: '#4a6fc4', C: '#36539c', // manteau
  b: '#a8573a', // bottes
};

const ANTENNA = ['.......aa.......', '.......k........', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...'];

const BODY = {
  down: [...ANTENNA,
    '...khssssssHk...', '...khskssksHk...', '...khssssssHk...', '....khhhhhHk....',
    '...kcccaaccCk...', '...kcccaaccCk...', '...kscccccCsk...', '....kccccCCk....'],
  up: [...ANTENNA,
    '...khhhhhhhHk...', '...khhhhhhhHk...', '...khhhhhhHHk...', '....khhhhHHk....',
    '...kckaaaakCk...', '...kckaaaakCk...', '...ksckkkkCsk...', '....kccccCCk....'],
  right: [...ANTENNA,
    '...khhhhssssk...', '...khhhhssksk...', '...kHhhhssssk...', '....kHhhhhhk....',
    '....kcccccck....', '....kcCccack....', '....kcCsccck....', '....kCCcccck....'],
};
BODY.left = BODY.right.map((row) => [...row].reverse().join(''));

const LEGS = {
  idle: ['....kbbkkbbk....', '....kbbkkbbk....', '.....kk..kk.....'],
  stepA: ['....kbbkkbbk....', '.....kk.kbbk....', '.........kk.....'],
  stepB: ['....kbbkkbbk....', '....kbbk.kk.....', '.....kk.........'],
  sideIdle: ['.....kbbbbk.....', '.....kbbbbk.....', '......kkkk......'],
  sideStep: ['....kbbkkbbk....', '...kbbk..kbbk...', '...kkk....kkk...'],
};

function legs(direction, walking, frame) {
  if (direction === 'left' || direction === 'right') {
    return walking && frame % 2 ? LEGS.sideStep : LEGS.sideIdle;
  }
  if (!walking) return LEGS.idle;
  return [LEGS.stepA, LEGS.idle, LEGS.stepB, LEGS.idle][frame % 4];
}

export function createPlayer(canvas) {
  const ctx = canvas.getContext('2d');
  let drawn = '';
  let direction = 'down';
  let vertical = true;
  const heading = { x: 0, y: 0 }; // moyenne récente du mouvement

  return {
    face(dx, dy) {
      if (!dx && !dy) return;
      heading.x = heading.x * 0.8 + dx * 0.2;
      heading.y = heading.y * 0.8 + dy * 0.2;
      const x = Math.abs(heading.x);
      const y = Math.abs(heading.y);
      // En diagonale, on garde l'axe actuel tant que l'autre ne domine pas
      // nettement, sinon le personnage hésite entre deux directions.
      if (vertical ? x > y * 1.5 : y > x * 1.5) vertical = !vertical;
      if (vertical) direction = heading.y > 0 ? 'down' : 'up';
      else direction = heading.x > 0 ? 'right' : 'left';
    },
    draw(walking, now) {
      const frame = Math.floor(now / 140);
      const key = `${direction}:${walking ? frame % 4 : 'idle'}`;
      if (key === drawn) return;
      drawn = key;
      ctx.clearRect(0, 0, 16, 16);
      [...BODY[direction], ...legs(direction, walking, frame)].forEach((row, y) => {
        [...row].forEach((letter, x) => {
          if (letter === '.') return;
          ctx.fillStyle = COLORS[letter];
          ctx.fillRect(x, y, 1, 1);
        });
      });
    },
  };
}
