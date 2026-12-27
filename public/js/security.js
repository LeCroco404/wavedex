// Diagnostic de sécurité d'un réseau : pourquoi il est fragile, comment le
// corriger. Jamais comment l'attaquer.

export const GRADES = {
  red: { label: 'Fragile', order: 0 },
  orange: { label: 'À renforcer', order: 1 },
  green: { label: 'Bien protégé', order: 2 },
  gray: { label: 'Inconnu', order: 3 },
};

const DIAGNOSES = {
  open: {
    grade: 'red',
    protocol: 'Réseau ouvert',
    why: 'Ce réseau n’a pas de mot de passe et son WiFi n’est pas chiffré. Ce qui passe sans HTTPS peut être lu par quelqu’un à proximité.',
    fix: [
      'Chez toi : active WPA3, ou WPA2 à défaut, avec un mot de passe.',
      'En visite : évite les opérations sensibles, ou passe en 4G/5G.',
    ],
  },
  wep: {
    grade: 'red',
    protocol: 'WEP',
    why: 'Cette protection des années 1990 est cassable en quelques minutes, même avec un bon mot de passe.',
    fix: [
      'Passe en WPA3, ou WPA2 à défaut, dans les réglages de la box.',
      'Si l’appareil ne le propose pas, il est à remplacer.',
    ],
  },
  wpa: {
    grade: 'orange',
    protocol: 'WPA',
    why: 'Cette première version du WPA est dépassée. Elle devient très vulnérable si le mot de passe est faible.',
    fix: [
      'Passe en WPA3, ou WPA2 à défaut.',
      'Choisis un mot de passe long et aléatoire.',
      'Désactive le WPS.',
    ],
  },
  wpa2: {
    grade: 'orange',
    protocol: 'WPA2',
    why: 'WPA2 reste solide, mais devient vulnérable si le mot de passe est faible. La carte ne permet pas de savoir s’il l’est.',
    fix: [
      'Choisis un mot de passe long et aléatoire.',
      'Désactive le WPS.',
      'Active WPA3 si la box le propose.',
    ],
  },
  wpa3: {
    grade: 'green',
    protocol: 'WPA3',
    why: 'C’est la protection recommandée aujourd’hui. Elle résiste bien mieux aux essais de mots de passe.',
    fix: ['Garde la box à jour et un mot de passe solide.'],
  },
  unknown: {
    grade: 'gray',
    protocol: 'Protection inconnue',
    why: 'Le relevé ne précise pas la protection de ce réseau. On ne peut donc pas lui donner de note.',
    fix: ['Si c’est le tien, vérifie dans les réglages de la box qu’il utilise WPA2 ou WPA3.'],
  },
};

// Écritures possibles du chiffrement -> clé de DIAGNOSES
const ALIASES = new Map([
  ['none', 'open'], ['open', 'open'], ['wep', 'wep'],
  ['wpa', 'wpa'], ['wpa2', 'wpa2'], ['wpa3', 'wpa3'],
]);

// Noms posés en usine par les opérateurs et fabricants courants
const DEFAULT_NAMES = [
  /^livebox[-_ ][0-9a-z]{4,}$/i,
  /^freebox[-_ ][0-9a-z]{4,}$/i,
  /^bbox[-_ ][0-9a-z]{4,}$/i,
  /^sfr[-_ ][0-9a-f]{4,}$/i,
  /^numericable[-_ ][0-9a-z]{4,}$/i,
  /^tp-link_[0-9a-f]{4,}(_5g)?$/i,
  /^netgear\d*(-5g)?$/i,
  /^linksys\d*$/i,
  /^d-?link([-_ ][0-9a-f]{4,})?$/i,
  /^asus(_[0-9a-f]{2,})?(_5g)?$/i,
  /^huawei[-_][0-9a-z]{4,}$/i,
  /^xiaomi_[0-9a-z]{4,}$/i,
];

export function hasDefaultName(ssid) {
  const name = (ssid ?? '').trim();
  return DEFAULT_NAMES.some((pattern) => pattern.test(name));
}

export function diagnose({ ssid, encryption }) {
  const key = ALIASES.get(String(encryption ?? '').trim().toLowerCase()) ?? 'unknown';
  return { ...DIAGNOSES[key], defaultName: hasDefaultName(ssid) };
}
