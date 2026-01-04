# PRD v3 - Fix Détection Contexte Page Post Unique

## Bug reporté

**URL testée:** `https://www.linkedin.com/posts/lionel-louis-ll_claude-code-13-tips-activity-7413592245548896257-qR1u/`

**Symptôme:** L'extension affiche "Plusieurs posts détectés. Ouvrez le post dans un nouvel onglet pour l'extraire." alors que l'utilisateur EST sur une page de post unique.

## Cause racine

LinkedIn affiche des **posts suggérés/recommandés** en bas des pages de post unique. La fonction `countPostContainers()` compte tous les éléments `[data-urn*="urn:li:activity"]` sur la page, incluant ces posts suggérés.

**Logique actuelle (bugguée):**
```javascript
if (isSinglePostUrl && postCount <= 1) {
  return { type: 'single-post', canExtract: true };
}
if (postCount > 1) {
  return { type: 'feed', canExtract: false, error: '...' };
}
```

Sur `/posts/`, `postCount` peut être > 1 à cause des suggestions → la première condition échoue → erreur affichée.

## Solution

**Faire confiance à l'URL** : Si l'URL contient `/posts/`, `/feed/update/` ou `/activity/`, c'est forcément une page de post unique. On autorise l'extraction sans compter les containers.

**Nouvelle logique:**
```javascript
// Si URL indique post unique → autoriser directement
if (isSinglePostUrl) {
  return { type: 'single-post', canExtract: true };
}

// Seulement sur pages non-post (feed principal), compter
const postCount = countPostContainers();
// ... reste de la logique
```

## Fichier à modifier

`content.js` - fonction `getPageContext()` (lignes 63-92)

## Changement exact

```javascript
// AVANT (lignes 69-80)
const postCount = countPostContainers();

if (isSinglePostUrl && postCount <= 1) {
  return { type: 'single-post', canExtract: true };
}

if (postCount > 1) {
  return {
    type: 'feed',
    canExtract: false,
    error: 'Plusieurs posts détectés...'
  };
}

// APRÈS
// FIX: Si URL indique post unique, faire confiance à l'URL
// Les posts suggérés sont présents mais le post principal reste extractible
if (isSinglePostUrl) {
  return { type: 'single-post', canExtract: true };
}

// Seulement sur les pages sans pattern d'URL post (feed principal)
const postCount = countPostContainers();

if (postCount > 1) {
  return {
    type: 'feed',
    canExtract: false,
    error: 'Plusieurs posts détectés. Ouvrez le post dans un nouvel onglet pour l\'extraire.'
  };
}
```

## Critères d'acceptation

- [ ] URL `/posts/...` → extraction autorisée
- [ ] URL `/feed/update/...` → extraction autorisée
- [ ] URL `/activity/...` → extraction autorisée
- [ ] Feed principal (linkedin.com/feed/) avec multiple posts → erreur maintenue
- [ ] Le premier container trouvé est toujours le post principal

## Risques

**Aucun** - Sur les pages de post unique, le premier `[data-urn*="urn:li:activity"]` est toujours le post principal. Les posts suggérés sont en dessous dans le DOM.
