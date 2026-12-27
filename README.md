# WaveDex

Une petite PWA de sensibilisation à la sécurité WiFi, façon jeu rétro : on marche, la carte révèle les réseaux WiFi déjà cartographiés autour de soi, et chaque réseau reçoit une note de sécurité simple avec un conseil pour le corriger.

## 1. Principe

WaveDex ne scanne rien et n'attaque rien. L'application lit uniquement des données publiques déjà cartographiées par la communauté WiGLE. Elle explique pourquoi un réseau est fragile et comment le protéger, jamais comment l'exploiter.

## 2. État du projet

1. Carte rétro et déplacement (GPS ou simulation) : fait
2. Diagnostic de sécurité sur données fictives : fait
3. Pokédex local : fait
4. Données WiGLE via une fonction serverless : fait
5. Installation en PWA et silhouettes des réseaux lointains : fait

## 3. Lancer en local

```
python3 -m http.server 8000 --directory public
```

Puis ouvrir http://localhost:8000. Il n'y a ni dépendance à installer ni étape de build.

En simulation, on se déplace avec les flèches, ZQSD ou la croix à l'écran.

Les tests demandent Node.js 20 ou plus récent :

```
npm test
```

Sur iPhone, WaveDex s'installe depuis le menu Partager, puis « Sur l'écran d'accueil ». L'app s'ouvre alors même sans connexion, mais les cartes et les nouvelles zones en demandent une : la politique d'OpenStreetMap interdit de télécharger ses tuiles pour un usage hors ligne.

Tout nouveau fichier de `public/` doit être ajouté à la liste de `sw.js` ; un test le vérifie.

## 4. Notes de sécurité

| Note | Réseaux |
|---|---|
| Rouge | Ouvert, WEP |
| Orange | WPA, WPA2 |
| Vert | WPA3 |
| Gris | Protection inconnue |

La note vient du seul type de chiffrement : la solidité du mot de passe et l'état du WPS ne sont pas visibles. Sans code d'accès, tous les réseaux et fabricants affichés sont fictifs, même si certains noms imitent ceux des box courantes.

## 5. Données WiGLE

La licence WiGLE est personnelle et non commerciale : elle interdit de donner accès aux données à des tiers. La démo publique n'utilise donc que des réseaux fictifs. Pour utiliser les vraies données avec son propre compte WiGLE, il faut déployer sa propre copie sur Netlify et y définir les trois variables de `.env.example`.

La fonction `netlify/functions/networks.mjs` garde les identifiants côté serveur et vérifie le code d'accès. Le monde est découpé en cases d'environ 300 m : une case coûte une seule requête, puis reste 30 jours en cache sur l'appareil. Chaque case affiche 100 réseaux au maximum.

## 6. Vie privée

En simulation et sans code d'accès, l'application n'envoie aucune position à WiGLE. Avec un code, elle transmet la case de 300 m où l'on se trouve, jamais la position exacte. Les cases visitées restent 30 jours sur l'appareil ; « Oublier le code » les efface. Le chargement de la carte indique toutefois à OpenStreetMap la zone affichée, comme sur tout site utilisant ses tuiles.

La collection est stockée uniquement dans le navigateur (IndexedDB). Elle garde le nom, l'adresse, le chiffrement et le fabricant de chaque réseau capturé, mais jamais l'endroit de la capture.

## 7. Crédits

Réseaux : WiGLE. Fabricants : registre IEEE via oui-data (BSD-2-Clause). Données cartographiques © OpenStreetMap contributors (ODbL). Carte : Leaflet (BSD-2-Clause). Polices : Pixelify Sans et VT323 (OFL 1.1).
