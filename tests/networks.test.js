import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import handler from '../netlify/functions/networks.mjs';

const CODE = 'code-de-test-assez-long';
const realFetch = globalThis.fetch;
let calls;

function wigleAnswers(body, status = 200) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return new Response(JSON.stringify(body), { status });
  };
}
const ask = (cell = '18128:570', code = CODE) => handler(
  new Request(`https://exemple.test/api/networks?cell=${encodeURIComponent(cell)}`, { headers: { 'x-wavedex-code': code } }),
);

beforeEach(() => {
  calls = [];
  console.error = () => {};
  Object.assign(process.env, { WIGLE_API_NAME: 'nom', WIGLE_API_TOKEN: 'jeton', WAVEDEX_ACCESS_CODE: CODE });
  wigleAnswers({ success: true, results: [] });
});
afterEach(() => { globalThis.fetch = realFetch; });

test('sans le bon code, WiGLE n’est jamais appelé', async () => {
  for (const code of ['', 'faux', `${CODE}x`]) assert.equal((await ask('18128:570', code)).status, 401);
  assert.equal(calls.length, 0);
});

test('un code trop court ou absent côté serveur bloque tout', async () => {
  for (const code of ['', 'court']) {
    process.env.WAVEDEX_ACCESS_CODE = code;
    assert.equal((await ask('18128:570', code)).status, 503);
  }
  assert.equal(calls.length, 0);
});

test('une case invalide est refusée', async () => {
  for (const cell of ['', 'abc', '1:2:3', '99999:0', '0:999999', '1:2&onlymine=true']) {
    assert.equal((await ask(cell)).status, 400, cell);
  }
  assert.equal(calls.length, 0);
});

test('seuls les champs utiles sont renvoyés, sans les identifiants', async () => {
  wigleAnswers({
    success: true,
    results: [
      { netid: 'aa:bb:cc:dd:ee:ff', ssid: null, encryption: 'wpa2', trilat: 48.85, trilong: 2.36, lasttime: '2024-05-06T10:00:00.000Z', road: 'Rue privée', userfound: false },
      { netid: 'aa:bb:cc:dd:ee:00', ssid: 'Sans position', trilat: null, trilong: null },
    ],
  });
  const response = await ask();
  const text = await response.text();
  assert.deepEqual(JSON.parse(text), {
    networks: [{ id: 'AA:BB:CC:DD:EE:FF', ssid: '', encryption: 'wpa2', position: [48.85, 2.36], lastSeen: '2024-05' }],
  });
  assert.match(calls[0].options.headers.Authorization, /^Basic /);
  assert.doesNotMatch(text, /jeton|Rue privée/);
  assert.match(response.headers.get('cache-control'), /no-store/);
});

test('le quota épuisé est reconnu, même annoncé avec un statut 200', async () => {
  wigleAnswers({ success: false, error: 'too many queries today' });
  assert.equal((await ask()).status, 429);
  wigleAnswers({}, 429);
  assert.equal((await ask()).status, 429);
});

test('une panne de WiGLE donne une erreur propre', async () => {
  globalThis.fetch = async () => { throw new TypeError('réseau'); };
  assert.equal((await ask()).status, 502);
  wigleAnswers({}, 401);
  assert.deepEqual(await (await ask()).json(), { error: 'credentials' });
});
