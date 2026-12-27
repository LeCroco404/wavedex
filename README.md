# WaveDex

Un petit jeu rétro pour découvrir la sécurité WiFi en marchant. La carte révèle les réseaux WiFi autour de soi, on les collectionne dans un pokédex, et chacun reçoit une note de sécurité avec des conseils pour mieux le protéger.

**Essayer la démo :** https://wavedex.netlify.app (choisir « Essayer en simulation »)

| La carte | Une fiche | La collection |
|---|---|---|
| ![Carte en pixel art avec le personnage et des réseaux colorés selon leur note](docs/carte.png) | ![Fiche d'un réseau noté Fragile, avec une explication et des conseils](docs/fiche.png) | ![Liste des réseaux capturés, avec les totaux par note](docs/collection.png) |

Tous les réseaux et fabricants de ces captures sont fictifs.

## 1. Principe

WaveDex ne scanne rien et n'attaque rien. L'application lit uniquement des données déjà cartographiées par la communauté [WiGLE](https://wigle.net). Elle explique pourquoi un réseau est fragile et comment le corriger, jamais comment l'exploiter.

On avance avec le GPS du téléphone ou en simulation, au clavier (flèches ou ZQSD) ou avec la croix à l'écran. Les réseaux connus apparaissent en silhouette et se révèlent à moins de 40 m. On peut alors les capturer.

## 2. Notes de sécurité

| Note | Réseaux |
|---|---|
| Rouge, fragile | Ouvert, WEP |
| Orange, à renforcer | WPA, WPA2 |
| Vert, bien protégé | WPA3 |
| Gris, inconnu | Protection non précisée |

La note vient du seul type de chiffrement : la solidité du mot de passe et l'état du WPS ne sont pas visibles. Les relevés peuvent dater, c'est pourquoi chaque fiche indique le mois du dernier. Un nom de réseau laissé par défaut est aussi signalé, car il révèle l'opérateur ou la marque de la box.

## 3. Fonctionnement

L'application est en HTML, CSS et JavaScript, sans framework ni étape de build.

1. **Carte.** Les tuiles OpenStreetMap sont redessinées dans le navigateur : chaque bloc de 4 × 4 pixels est rattaché à un type de terrain, puis repeint avec une palette limitée (`public/js/retro-layer.js`).
2. **Données.** Le monde est découpé en cases d'environ 300 m. Une case coûte une seule requête, limitée à 100 réseaux, puis reste 30 jours en cache sur l'appareil.
3. **Proxy.** Une fonction Netlify garde les identifiants WiGLE côté serveur, vérifie un code d'accès et ne renvoie que les champs utiles (`netlify/functions/networks.mjs`).
4. **Hors ligne.** Un service worker permet d'ouvrir l'application sans connexion. Les cartes demandent internet, car OpenStreetMap interdit l'usage hors ligne de ses tuiles.

## 4. Vie privée

Il n'y a ni compte, ni suivi, ni base de données. La collection reste dans le navigateur et n'enregistre jamais l'endroit d'une capture.

OpenStreetMap voit la zone de carte affichée, comme sur tout site utilisant ses tuiles. En mode GPS avec un code d'accès, l'application transmet aussi au proxy la case de 300 m où l'on se trouve, jamais la position exacte. Les cases visitées restent sur l'appareil ; « Oublier le code » les efface.

## 5. Lancer en local

```
python3 -m http.server 8000 --directory public
```

Puis ouvrir http://localhost:8000. Seuls les réseaux fictifs sont disponibles en local.

Les tests demandent Node.js 22 ou plus récent :

```
npm test
```

Tout nouveau fichier de `public/` doit être ajouté à la liste de `public/sw.js` ; un test le vérifie.

## 6. Utiliser les vraies données

La licence WiGLE est personnelle et non commerciale, et interdit de donner accès aux données à des tiers. La démo publique n'utilise donc que des réseaux fictifs.

Avec son propre compte WiGLE, il faut déployer sa copie sur Netlify et y définir les trois variables de `.env.example`, marquées comme secrètes. Le code d'accès se saisit ensuite une fois dans le menu du jeu et reste strictement personnel.

Sur iPhone, l'application s'installe depuis le menu Partager, puis « Sur l'écran d'accueil ».

## 7. Crédits

1. Carte : © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), affichée avec Leaflet (BSD-2-Clause)
2. Réseaux : WiGLE
3. Fabricants : registre IEEE, via oui-data (BSD-2-Clause)
4. Polices : Pixelify Sans et VT323 (OFL 1.1)
