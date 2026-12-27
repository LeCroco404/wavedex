// Réseaux entièrement fictifs. Une même case donne toujours les mêmes réseaux.
import { cellBounds } from './cells.js';

const PER_CELL = 90;

const CUSTOM_NAMES = [
  'La Tanière', 'Le Phare', 'Wifi du Dragon', 'Chez les Pixels', 'Zone 51 bis', 'Le Terrier',
  'Tour de Guet', 'Potion Magique', 'Taverne du Ping', 'Le Routeur Fou', 'Paquet Perdu',
  'Base Lunaire', 'Atelier 8 bits', 'Sous-marin Vert', 'La Grotte', 'Cartouche 16',
];
const DEFAULT_PREFIXES = ['Livebox-', 'Freebox-', 'Bbox-', 'SFR_', 'TP-Link_', 'NETGEAR'];

// Parts de chaque chiffrement, en pourcentage cumulé
const MIX = [[5, 'none'], [13, 'wep'], [21, 'wpa'], [74, 'wpa2'], [92, 'wpa3'], [100, 'unknown']];

// Générateur pseudo-aléatoire (mulberry32) initialisé par l'identifiant de case
function randomFrom(text) {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function demoNetworks(cellId) {
  const random = randomFrom(cellId);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const hex = (length) => Array.from({ length }, () => pick([...'0123456789ABCDEF'])).join('');
  const { south, north, west, east } = cellBounds(cellId);

  return Array.from({ length: PER_CELL }, () => {
    const kind = random();
    let ssid = pick(CUSTOM_NAMES);
    if (kind < 0.45) {
      const prefix = pick(DEFAULT_PREFIXES);
      ssid = prefix + (prefix === 'NETGEAR' ? Math.floor(random() * 90 + 10) : hex(4));
    } else if (kind > 0.95) ssid = ''; // nom masqué
    const roll = random() * 100;
    const month = String(Math.floor(random() * 12) + 1).padStart(2, '0');
    return {
      // Préfixe 02 : adresse « locale », jamais attribuée à un vrai fabricant
      id: ['02', hex(2), hex(2), hex(2), hex(2), hex(2)].join(':'),
      ssid,
      encryption: MIX.find(([limit]) => roll < limit)[1],
      position: [south + random() * (north - south), west + random() * (east - west)],
      lastSeen: `${2019 + Math.floor(random() * 7)}-${month}`,
    };
  });
}
