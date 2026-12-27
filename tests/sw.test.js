import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const PUBLIC = new URL('../public/', import.meta.url);

test('le service worker connaît tous les fichiers de l’app', () => {
  const source = readFileSync(new URL('sw.js', PUBLIC), 'utf8');
  const listed = source.match(/FILES = \[(.*?)\]/s)[1].match(/'[^']+'/g).map((path) => path.slice(1, -1));
  const present = readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/^(LICENSE.*|sw\.js|\..*)$/.test(entry.name))
    .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('//', '/').split('/public/')[1])
    .map((path) => (path === 'index.html' ? '/' : `/${path}`));
  assert.deepEqual(listed.toSorted(), present.toSorted());
});
