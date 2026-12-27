// Fabricant d'une box, déduit de l'OUI : les 3 premiers octets de son adresse.
// Ces préfixes commencent par 02, une plage jamais attribuée à un fabricant :
// les marques ci-dessous sont inventées pour la démo.
const VENDORS = new Map([
  ['02D001', 'Pixel & Fils'],
  ['02D002', 'Mégabit Frères'],
  ['02D003', 'Routeurs Réunis'],
  ['02D004', 'La Box en Bois'],
  ['02D005', 'Antenne Fantôme'],
  ['02D006', 'Ondes du Donjon'],
]);

export const DEMO_PREFIXES = [...VENDORS.keys()];

// null si l'adresse est invalide ou le préfixe absent de la table.
export function vendorOf(address) {
  const digits = String(address ?? '').replace(/[:.-]/g, '').toUpperCase();
  if (!/^[0-9A-F]{12}$/.test(digits)) return null;
  return VENDORS.get(digits.slice(0, 6)) ?? null;
}
