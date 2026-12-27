import test from 'node:test';
import assert from 'node:assert/strict';
import { GRADES, diagnose, hasDefaultName } from '../public/js/security.js';

test('chaque chiffrement reçoit la bonne note', () => {
  const expected = {
    none: 'red', wep: 'red', wpa: 'orange', wpa2: 'orange', wpa3: 'green', unknown: 'gray',
  };
  for (const [encryption, grade] of Object.entries(expected)) {
    assert.equal(diagnose({ ssid: 'Test', encryption }).grade, grade, encryption);
  }
});

test('une valeur absente ou imprévue reste sans note', () => {
  for (const encryption of [undefined, null, '', '???', 'constructor']) {
    assert.equal(diagnose({ ssid: 'Test', encryption }).grade, 'gray');
  }
});

test('la casse et les espaces ne changent rien', () => {
  assert.equal(diagnose({ encryption: ' WPA3 ' }).grade, 'green');
});

test('chaque diagnostic explique et conseille', () => {
  for (const encryption of ['none', 'wep', 'wpa', 'wpa2', 'wpa3', 'unknown']) {
    const { grade, why, fix } = diagnose({ encryption });
    assert.ok(GRADES[grade]);
    assert.ok(why.length > 0 && fix.length > 0);
  }
});

test('les noms d’usine sont reconnus', () => {
  for (const name of ['Livebox-A1B2', 'freebox-c3d4e5', 'Bbox-1234ABCD', 'SFR_12AB', 'TP-Link_9F3C', 'NETGEAR42', 'linksys']) {
    assert.equal(hasDefaultName(name), true, name);
  }
});

test('les noms choisis ne sont pas signalés', () => {
  for (const name of ['', null, undefined, 'La Tanière', 'Ma Livebox', 'Livebox', 'SFR WiFi FON', 'Asusena']) {
    assert.equal(hasDefaultName(name), false, String(name));
  }
});
