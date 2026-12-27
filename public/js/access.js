// Code d'accès personnel, gardé sur cet appareil.
const KEY = 'wavedex-code';
let memory = null; // si le navigateur refuse le stockage

export function getCode() {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

export function saveCode(code) {
  memory = code;
  try {
    localStorage.setItem(KEY, code);
  } catch { /* valable jusqu'à la fermeture */ }
}

export function forgetCode() {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch { /* rien à effacer */ }
}
