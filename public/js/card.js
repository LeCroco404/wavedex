// Fiche d'un réseau : note, explication, conseils et action (capturer, relâcher).
import { vendorOf } from './oui.js';
import { GRADES, diagnose } from './security.js';

const $ = (id) => document.getElementById(id);
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export const displayName = (network) => network.ssid || 'Nom masqué';

function seenText(value) {
  const [year, month] = (value ?? '').split('-').map(Number);
  return year && month ? `en ${MONTH.format(new Date(year, month - 1))}` : 'à une date inconnue';
}

let opener = null;
let current = null; // { network, getAction }

// getAction(network) -> { label, note, run, quiet }
// run absent = bouton inactif ; quiet = bouton discret
export function refreshCard() {
  if (!current) return;
  const { label, note, run, quiet = false } = current.getAction(current.network);
  $('card-action').textContent = label;
  $('card-action').disabled = !run;
  $('card-action').classList.toggle('quiet', quiet);
  $('card-note').textContent = note ?? '';
  $('card-note').hidden = !note;
}

// textContent partout : un nom de réseau est un texte venu de l'extérieur.
export function openCard(network, getAction) {
  const { grade, protocol, why, fix, defaultName } = diagnose(network);
  // D'une fiche à l'autre, on garde l'élément d'origine.
  if (!current) opener = document.activeElement;
  current = { network, getAction };
  $('card').dataset.grade = grade;
  $('card-grade').textContent = GRADES[grade].label;
  $('card-name').textContent = displayName(network);
  $('card-facts').textContent = `${protocol}, vu pour la dernière fois ${seenText(network.lastSeen)}`;
  $('card-vendor').textContent = `Fabricant : ${vendorOf(network.id) ?? 'inconnu'}`;
  $('card-why').textContent = why;
  $('card-fix').replaceChildren(...fix.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  $('card-default').hidden = !defaultName;
  refreshCard();
  $('card').hidden = false;
  $('card').scrollTop = 0;
  $('card-close').focus({ preventScroll: true });
}

// Renvoie true si une fiche était ouverte.
export function closeCard() {
  if (!current) return false;
  current = null;
  $('card').hidden = true;
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  return true;
}

$('card-close').addEventListener('click', closeCard);
$('card-action').addEventListener('click', () => current?.getAction(current.network).run?.());
