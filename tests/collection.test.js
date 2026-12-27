import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollection } from '../public/js/collection.js';
import { vendorOf } from '../public/js/oui.js';

function fakeStore(saved = []) {
  const rows = new Map(saved.map((row) => [row.id, row]));
  return {
    all: async () => [...rows.values()],
    put: async (row) => { rows.set(row.id, row); },
    remove: async (id) => { rows.delete(id); },
    clear: async () => rows.clear(),
  };
}

const network = (end) => ({
  id: `02:D0:01:00:00:${end}`, ssid: 'Test', encryption: 'wpa2', lastSeen: '2024-05', position: [48.8, 2.3], demo: true,
});

test('une capture survit à un redémarrage', async () => {
  const store = fakeStore();
  await createCollection(store).capture(network('01'));
  const reopened = createCollection(store);
  await reopened.load();
  assert.equal(reopened.get('02:D0:01:00:00:01').vendor, 'Pixel & Fils');
});

test('la position n’est jamais enregistrée', async () => {
  const store = fakeStore();
  await createCollection(store).capture(network('01'));
  const [saved] = await store.all();
  assert.equal('position' in saved, false);
  assert.doesNotMatch(JSON.stringify(saved), /48\.8/);
});

test('un réseau ne se capture qu’une fois', async () => {
  const collection = createCollection(fakeStore());
  await Promise.all([collection.capture(network('01')), collection.capture(network('01'))]);
  assert.equal(collection.size, 1);
});

test('les numéros se suivent, le plus récent en tête', async () => {
  const collection = createCollection(fakeStore());
  for (const end of ['01', '02', '03']) await collection.capture(network(end));
  await collection.release('02:D0:01:00:00:02');
  await collection.capture(network('04'));
  assert.deepEqual(collection.list().map(({ number }) => number), [4, 3, 1]);
});

test('si l’écriture échoue, la capture reste en mémoire et l’erreur remonte', async () => {
  const collection = createCollection({ ...fakeStore(), put: async () => { throw new Error('plein'); } });
  await assert.rejects(collection.capture(network('01')));
  assert.equal(collection.has('02:D0:01:00:00:01'), true);
});

test('le fabricant vient des 3 premiers octets', () => {
  assert.equal(vendorOf('02:d0:02:aa:bb:cc'), 'Mégabit Frères');
  assert.equal(vendorOf('02-D0-02-AA-BB-CC'), 'Mégabit Frères');
  for (const address of ['FF:FF:FF:00:00:00', '02:D0:02', '', null]) assert.equal(vendorOf(address), null);
});
