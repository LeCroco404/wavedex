// Fiche d'un réseau : note, explication et conseils.
import { GRADES, diagnose } from './security.js';

const $ = (id) => document.getElementById(id);
const MONTH = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export const displayName = (network) => network.ssid || 'Nom masqué';

function formatMonth(value) {
  const [year, month] = (value ?? '').split('-').map(Number);
  return year && month ? MONTH.format(new Date(year, month - 1)) : 'date inconnue';
}

let opener = null;

// textContent partout : un nom de réseau est un texte venu de l'extérieur.
export function openCard(network) {
  const { grade, protocol, why, fix, defaultName } = diagnose(network);
  opener = document.activeElement;
  $('card').dataset.grade = grade;
  $('card-grade').textContent = GRADES[grade].label;
  $('card-name').textContent = displayName(network);
  $('card-facts').textContent = `${protocol}, vu pour la dernière fois en ${formatMonth(network.lastSeen)}`
    .replace('en date inconnue', 'à une date inconnue');
  $('card-why').textContent = why;
  $('card-fix').replaceChildren(...fix.map((text) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  $('card-default').hidden = !defaultName;
  $('card').hidden = false;
  $('card').scrollTop = 0;
  $('card-close').focus({ preventScroll: true });
}

export function closeCard() {
  if ($('card').hidden) return;
  $('card').hidden = true;
  opener?.focus?.({ preventScroll: true });
}

$('card-close').addEventListener('click', closeCard);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeCard();
});
