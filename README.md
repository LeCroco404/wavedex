# WaveDex

Une petite PWA de sensibilisation à la sécurité WiFi, façon jeu rétro : on marche, la carte révèle les réseaux WiFi déjà cartographiés autour de soi, et chaque réseau reçoit une note de sécurité simple avec un conseil pour le corriger.

## 1. Principe

WaveDex ne scanne rien et n'attaque rien. L'application lira uniquement des données publiques déjà cartographiées par la communauté WiGLE. Elle explique pourquoi un réseau est fragile et comment le protéger, jamais comment l'exploiter.

## 2. État du projet

1. Carte rétro et déplacement (GPS ou simulation) : fait
2. Diagnostic de sécurité sur données fictives : à venir
3. Pokédex local : à venir
4. Données WiGLE via une fonction serverless : à venir
5. Installation en PWA : à venir

## 3. Lancer en local

```
python3 -m http.server 8000 --directory public
```

Puis ouvrir http://localhost:8000. Il n'y a ni dépendance à installer ni étape de build.

En simulation, on se déplace avec les flèches, ZQSD ou la croix à l'écran.

## 4. Vie privée

La position n'est ni enregistrée ni envoyée par l'application. Le chargement de la carte indique toutefois à OpenStreetMap la zone affichée, comme sur tout site utilisant ses tuiles.

## 5. Crédits

Données cartographiques © OpenStreetMap contributors (ODbL). Carte : Leaflet (BSD-2-Clause). Police : Pixelify Sans (OFL 1.1).
