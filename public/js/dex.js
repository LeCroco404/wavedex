// Écran de la collection : totaux par note, filtre et liste.
import { displayName } from './card.js';
import { iconUrl } from './icons.js';
import { GRADES, diagnose } from './security.js';

const $ = (id) => document.getElementById(id);
const BEHIND = ['map', 'hud', 'tools', 'dpad', 'menu'];
const CLEAR_LABEL = 'Vider la collection';

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function createDex(collection, { onSelect, onClear }) {
  let filter = null;
  let confirming = false;

  function render() {
    const entries = collection.list().map((capture) => ({ capture, ...diagnose(capture) }));
    if (filter && !entries.some(({ grade }) => grade === filter)) filter = null;

    const plural = entries.length > 1 ? 's' : '';
    $('dex-total').textContent = entries.length
      ? `${entries.length} réseau${plural && 'x'} capturé${plural}`
      : 'Aucun réseau capturé pour l’instant. Approche-toi d’une box, touche-la, puis capture-la.';

    $('dex-filters').hidden = !entries.length;
    $('dex-filters').replaceChildren(...Object.entries(GRADES).map(([grade, { label }]) => {
      const total = entries.filter((entry) => entry.grade === grade).length;
      const button = make('button', 'filter');
      button.dataset.grade = grade;
      button.disabled = !total;
      button.setAttribute('aria-pressed', String(filter === grade));
      button.append(make('strong', '', total), make('span', '', label));
      button.addEventListener('click', () => {
        filter = filter === grade ? null : grade;
        render();
        $('dex-filters').querySelector(`[data-grade="${grade}"]`).focus();
      });
      return button;
    }));

    $('dex-list').replaceChildren(...entries
      .filter(({ grade }) => !filter || grade === filter)
      .map(({ capture, grade, protocol }) => {
        const button = make('button', 'entry');
        const image = make('img');
        image.src = iconUrl(grade);
        image.alt = GRADES[grade].label;
        const text = make('span', 'entry-text');
        text.append(
          make('span', 'entry-name', displayName(capture)),
          make('span', 'entry-facts', `${capture.demo ? 'Fictif, ' : ''}${protocol}, ${capture.vendor ?? 'fabricant inconnu'}`),
        );
        button.append(image, text, make('span', 'entry-number', `N°${String(capture.number).padStart(3, '0')}`));
        button.addEventListener('click', () => onSelect(capture));
        const item = make('li');
        item.append(button);
        return item;
      }));

    $('dex-clear').hidden = !entries.length;
    $('dex-clear').textContent = confirming ? 'Tout effacer ? Touche encore pour confirmer' : CLEAR_LABEL;
  }

  function setOpen(open) {
    confirming = false;
    $('dex').hidden = !open;
    for (const id of BEHIND) $(id).inert = open;
    if (open) {
      render();
      $('dex').scrollTop = 0;
      $('dex-close').focus();
    } else $('dex-open').focus();
  }

  $('dex-open').addEventListener('click', () => setOpen(true));
  $('dex-close').addEventListener('click', () => setOpen(false));
  $('dex-clear').addEventListener('click', () => {
    confirming = !confirming;
    if (!confirming) onClear();
    render();
  });
  $('dex-clear').addEventListener('blur', () => {
    if (!confirming) return;
    confirming = false;
    $('dex-clear').textContent = CLEAR_LABEL;
  });

  return {
    get isOpen() { return !$('dex').hidden; },
    close: () => setOpen(false),
    refresh() {
      $('dex-count').textContent = collection.size;
      if (!$('dex').hidden) render();
    },
  };
}
