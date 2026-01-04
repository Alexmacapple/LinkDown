# PRD v2 - Corrections Extension LinkedIn → Markdown

## Contexte

Suite au code review du Council (87% confiance), l'extension v1 présente des bugs critiques empêchant la production-readiness.

## Bugs à corriger

### 1. Race Condition "Voir Plus" (CRITIQUE)
**Problème**: `setTimeout(100ms)` insuffisant pour React hydration (200-500ms)
**Impact**: ~60% contenu tronqué

**Solution**: Remplacer setTimeout par MutationObserver
```javascript
// Observer les changements DOM après clic
// Timeout max 2s, résolution dès que contenu stable
```

### 2. Échecs Silencieux (CRITIQUE)
**Problème**: Retourne "Auteur inconnu" / date du jour sur échec
**Impact**: Données corrompues sans avertissement

**Solution**:
- Retourner `null` sur échec d'extraction
- Afficher placeholders explicites: `[Auteur non trouvé]`, `[Date inconnue]`
- Avertir l'utilisateur dans la popup si données partielles

### 3. Sélecteurs Globaux Non-Scopés (MAJEUR)
**Problème**: Sur le feed, querySelector retourne le premier élément (mauvais post possible)
**Impact**: Cross-post mixing, mauvaise attribution

**Solution**:
- Détecter contexte: feed vs single-post (`/posts/`, `/feed/update/`)
- Sur feed: afficher message d'erreur guidant vers ouverture du post
- Toutes les fonctions d'extraction acceptent un `container` en paramètre

### 4. Regex Dates Trop Permissives (MOYEN)
**Problème**: False positives ("5m followers", articles français)
**Impact**: Dates incorrectes

**Solution**:
- Priorité absolue à `<time datetime>` attribute
- Regex plus strictes avec word boundaries
- Validation du résultat (date dans le passé, < 5 ans)

## Spécifications Techniques

### content.js - Modifications

```javascript
// 1. MutationObserver pour "voir plus"
function waitForContentExpansion(container, timeout = 2000) {
  return new Promise((resolve) => {
    const observer = new MutationObserver((mutations, obs) => {
      // Détecter stabilisation du contenu
      obs.disconnect();
      resolve();
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    setTimeout(() => { observer.disconnect(); resolve(); }, timeout);
  });
}

// 2. Extraction scopée
function extractPostText(container) { /* queries within container */ }
function extractAuthor(container) { /* queries within container */ }
function extractDate(container) { /* queries within container */ }

// 3. Retours explicites
// null au lieu de valeurs par défaut
// { data, warnings[] } pour feedback utilisateur

// 4. Détection contexte
function getPageContext() {
  const url = window.location.href;
  if (url.includes('/posts/') || url.includes('/feed/update/')) return 'single-post';
  return 'feed';
}
```

### popup.js - Modifications

```javascript
// Afficher warnings si données partielles
// Message d'erreur clair si contexte = feed
// État "partial" avec indicateurs visuels (icône warning)
```

### popup.html/css - Modifications

```html
<!-- Nouvel état: warning avec données partielles -->
<div id="warnings" class="warnings hidden">
  <ul id="warning-list"></ul>
</div>
```

## Critères d'Acceptation

- [ ] "Voir plus" attend la stabilisation DOM (MutationObserver)
- [ ] Aucune valeur par défaut silencieuse (null + warning)
- [ ] Feed page affiche message guidant vers post unique
- [ ] Toutes extractions scopées au container
- [ ] Dates: priorité datetime attribute, regex strictes
- [ ] Popup affiche warnings si données partielles
- [ ] Tests manuels sur /posts/ et /feed/update/

## Fichiers à modifier

1. `content.js` - Logique d'extraction
2. `popup.js` - Gestion warnings
3. `popup.html` - Section warnings
4. `popup.css` - Styles warning state
