# Sauvegarder un post LinkedIn en un clic dans ta base de connaissances

## Le besoin

Quand on publie régulièrement sur LinkedIn, le contenu finit souvent dispersé :

* difficile de retrouver un post précis
* compliqué de réutiliser une idée, une structure ou une formulation
* envie de constituer une bibliothèque de références (tes posts + ceux d’autres auteurs)

L’objectif : transformer n’importe quel post en note exploitable, immédiatement, sans friction.

## L’approche la plus simple

Une extension Chrome dédiée, avec un bouton unique qui :

1. récupère le texte du post affiché
2. capture les métadonnées utiles (auteur, date, URL)
3. génère un fichier Markdown propre (ou copie le contenu au presse-papier)

Résultat : une base de connaissances qui s’alimente en continu, en quelques secondes.

## Ce que fait l’extension

### 1) Extraction automatique sur un post

Sur une page qui affiche un post (exemples d’URL : `/posts/…` ou `/feed/update/…`) :

* texte complet du post (y compris la partie masquée derrière “voir plus”, si possible)
* nom de l’auteur
* date de publication
* URL source

### 2) Formatage en Markdown avec front matter

Le contenu est converti en Markdown avec un en-tête YAML standard, facile à indexer (Obsidian, Logseq, Notion via import, etc.).

Exemple de rendu :

```md
---
date: 2026-01-04
auteur: Nom Prénom
origine: LinkedIn
url: https://www.linkedin.com/feed/update/xxxxxxxx/
---

Texte du post…
```

### 3) Deux sorties possibles

* **Télécharger** : génère un fichier `.md` en local
* **Copier** : met l’ensemble (front matter + texte) dans le presse-papier

## Prompt prêt à copier pour générer l’extension (Claude ou ChatGPT)

```text
Tu es un développeur spécialisé en extensions Chrome (Manifest V3).

Objectif
Créer une extension Chrome qui capture le contenu d’un post LinkedIn affiché à l’écran et le transforme en note Markdown.

Contexte
L’utilisateur est sur une page LinkedIn affichant un post unique (URLs typiques : https://www.linkedin.com/posts/... ou https://www.linkedin.com/feed/update/...).
L’extension doit fonctionner quand la page est chargée et que le post est visible.

Exigences fonctionnelles
1) Extraction
- Récupérer le texte du post (gérer le “voir plus” si présent, en le déclenchant ou en récupérant la version complète quand c’est possible)
- Récupérer le nom de l’auteur
- Récupérer la date de publication (ou au minimum une valeur exploitable)
- Récupérer l’URL de la page comme source

2) Génération Markdown
- Produire un texte au format Markdown avec un front matter YAML :
  - date au format ISO (YYYY-MM-DD) si possible
  - auteur
  - origine: LinkedIn
  - url
- Puis le contenu du post en dessous

3) Interface
- Une popup simple avec :
  - un aperçu (optionnel, court)
  - deux boutons :
    a) “Télécharger .md” : télécharge un fichier sur le disque
    b) “Copier” : copie le Markdown complet dans le presse-papier

4) Nom du fichier
- Utiliser le début du post (par exemple la première phrase ou les premiers mots)
- Nettoyer le nom : pas de caractères interdits, longueur limitée
- Ajouter éventuellement la date au début pour trier facilement (ex : 2026-01-04_titre.md)

Exigences techniques
- Manifest V3
- Permissions minimales nécessaires (clipboardWrite, downloads, activeTab, scripting si besoin)
- Code robuste : LinkedIn change souvent le DOM, prévoir des sélecteurs tolérants et des fallbacks
- Commentaires courts et utiles

Livrable
- Fournir tout le code (manifest, popup, scripts)
- Structurer le projet
- Donner les instructions d’installation en mode développeur
- Fournir un zip prêt à être chargé (ou le contenu à zipper)
```

## Installation dans Chrome

1. Récupérer le dossier de l’extension (souvent fourni sous forme d’archive)
2. Décompresser l’archive
3. Ouvrir `chrome://extensions/`
4. Activer le **mode développeur**
5. Cliquer sur **Charger l’extension non empaquetée**
6. Sélectionner le dossier de l’extension

## Améliorations utiles (si tu veux aller plus loin)

* ajouter des champs `tags`, `thème`, `langue`, `type` dans le front matter
* permettre de choisir un dossier de téléchargement par défaut
* ajouter un raccourci clavier
* créer une troisième action “Envoyer vers…” (Notion, Google Drive, Obsidian vault synchronisé, etc.)
* intégrer une option “nettoyage” : suppression des lignes vides, normalisation des sauts de ligne, retrait des éléments d’interface
