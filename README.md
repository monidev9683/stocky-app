# Stocky

Appli pour gérer son stock à la maison, suivre son budget et planifier ses repas avec ce qu'on a.

"Projet imaginé et conçu par Morgane, codé avec l'aide de Claude. Je relis et j'étudie chaque partie du code pour la comprendre."

On dit ou on écrit une phrase, comme « j'ai pris 2 boîtes de tomates et du riz » ou « j'ai racheté 6 œufs, 14 € », et Stocky met à jour le stock, la liste de courses et le budget.

## Ce que fait l'appli

- **Stock** : les produits rangés par endroit (frigo, congélateur, placard, buanderie, salle de bain), avec des boutons − et +
- **Liste de départ** : les aliments du quotidien sont déjà là. Chacun organise son inventaire comme bon lui semble, en ajoutant ce qui manque et en supprimant ce qui est de trop
- **Commande vocale** : on touche le micro et on parle, par exemple « il me reste 6 œufs ». Il y a aussi un micro pour chercher un produit, dicter sa liste de courses, ses dépenses, ses factures et ses recettes
- **Explication à écouter** : le bouton « Comment ça marche » présente l'appli en 30 secondes, avec la voix de l'appareil
- **Dates** : Stocky signale ce qui est à manger vite et propose des repas pour l'utiliser
- **Courses** : un produit s'ajoute à la liste dès qu'il passe sous son minimum, ou à la main, avec un choix par magasin et par catégorie. Un sélecteur − / + règle la quantité à acheter. Un micro permet de dicter toute la liste d'un coup. La liste s'envoie par WhatsApp ou SMS, vers un numéro ou un contact, ou s'enregistre en PDF
- **Ticket de caisse** : une photo du ticket range les produits et note la dépense. La lecture se fait dans le navigateur avec [Tesseract.js](https://github.com/naptha/tesseract.js), et Stocky retient les corrections
- **Repas** : une recette du jour et trois idées qui changent chaque jour, avec deux onglets : « Avec mon stock » (tout est là) et « Repas pas chers » (quelques courses à faire), avec quantités, épices et étapes. Il y a aussi des repas végétariens, des risottos, des plats tout-en-un, du batch cooking, un mode pour les enfants difficiles, un planning de la semaine, et les ingrédients manquants envoyés dans les courses
- **Budget** : ce qu'il reste en tout et par jour, d'une paie à la suivante, avec les factures fixes déduites du salaire, une courbe des dépenses, des enveloppes et une médaille quand le budget a tenu
- **Phrases en français** : analysées dans le navigateur par `parser.js`, sans service payant. En cas de doute, Stocky demande.
- **Deux interfaces, une seule appli** : Fun (étagères et dessins) ou Carré (liste compacte et icônes au trait), selon la personnalité de celui qui l'utilise. Chacune a ses cinq palettes : vives pour Fun, sombres et métallisées pour Carré
- **Avec les enfants** : en style Fun, ils comptent ce qu'il y a dans les placards. Quand on lui parle au micro, Stocky répond à voix haute
- Fonctionne hors ligne et s'installe sur l'écran d'accueil

## Données

Tout est enregistré dans le navigateur de l'utilisateur (`localStorage`). Rien n'est envoyé à un serveur de l'appli. On peut télécharger et importer une sauvegarde. Le bouton micro utilise la reconnaissance vocale du navigateur, qui peut passer par les serveurs de son éditeur.

## Technique

HTML, CSS et JavaScript, sans framework ni compilation.

```
npm start   # http://localhost:8080
npm test    # tests de l'analyse des phrases
```
