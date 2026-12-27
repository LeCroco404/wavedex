import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiveSource } from '../public/js/api.js';
import { vendorOf } from '../public/js/oui.js';

function setup(answer) {
  const rows = new Map();
  const state = { calls: 0, time: 1_000_000, answer };
  const options = {
    code: 'secret',
    cells: { get: async (id) => rows.get(id), put: async (row) => { rows.set(row.id, row); } },
    now: () => state.time,
    request: async () => {
      state.calls++;
      const [status, body] = state.answer;
      return new Response(JSON.stringify(body), { status });
    },
  };
  return { state, open: () => createLiveSource(options) };
}
const OK = [200, { networks: [{ id: 'A' }] }];

test('une case déjà téléchargée ne coûte plus de requête pendant 30 jours', async () => {
  const { state, open } = setup(OK);
  const first = open();
  await Promise.all([first.loadCell('1:1'), first.loadCell('1:1')]);
  await open().loadCell('1:1'); // nouvelle partie
  assert.equal(state.calls, 1);
  state.time += 31 * 86_400_000;
  await open().loadCell('1:1');
  assert.equal(state.calls, 2);
});

test('quota épuisé : une heure de pause, mais le cache reste lisible', async () => {
  const { state, open } = setup(OK);
  const source = open();
  await source.loadCell('1:1');
  state.answer = [429, { error: 'quota' }];
  await assert.rejects(source.loadCell('1:2'), /Quota/);
  await assert.rejects(source.loadCell('1:3'), /Quota/);
  assert.equal(state.calls, 2);
  assert.equal((await source.loadCell('1:1')).length, 1);
  state.time += 61 * 60_000;
  state.answer = OK;
  await source.loadCell('1:2');
  assert.equal(state.calls, 3);
});

test('un code refusé n’est pas réessayé en boucle', async () => {
  const { state, open } = setup([401, { error: 'code' }]);
  const source = open();
  for (let i = 0; i < 3; i++) await assert.rejects(source.loadCell('1:1'), /refusé/);
  assert.equal(state.calls, 1);
});

test('les vrais préfixes donnent la marque', () => {
  assert.equal(vendorOf('00:07:CB:11:22:33'), 'Freebox');
});
