# PRD - LinkDown Phase 1 (v1.3.0) - RÉVISÉ

## Objectif
Passer de 7.5/10 à 8.5/10 en implémentant les améliorations critiques à faible effort.

## Corrections suite à review Council

### Problèmes identifiés et solutions

| Problème Council | Solution |
|------------------|----------|
| `closest()` ne couvre que les ancêtres | Vérifier ancêtres ET descendants avec `querySelector` sur le conteneur |
| `findPostContainer()` non protégé | Appliquer filtrage au niveau du container principal |
| `querySelector` retourne premier match | Utiliser `querySelectorAll` + filtrage pour trouver container valide |
| CSP extension_pages ne protège pas content script | Documenter la limitation, garder pour conformité Chrome Web Store |
| Sélecteurs spéculatifs | Utiliser sélecteurs observés dans le DOM LinkedIn réel |

---

## Scope révisé

### 1.1 Filtrage des conteneurs sponsorisés/suggérés (RÉVISÉ)

**Sélecteurs d'exclusion basés sur patterns LinkedIn connus:**
```javascript
const EXCLUDED_PATTERNS = [
  // Attributs data LinkedIn pour contenu promu
  '[data-urn*="sponsoredActivity"]',
  '[data-urn*="promoted"]',
  // Classes CSS observées
  '.feed-shared-update-v2--e2e-promoted',
  '.sponsored-update',
  '.promoted-update',
  // Texte indicateur dans le DOM (vérification textContent)
  // Note: vérifié via fonction séparée
];

const SPONSORED_TEXT_INDICATORS = [
  'Promoted', 'Sponsorisé', 'Sponsored', 'Ad'
];
```

**Nouvelle fonction de validation multi-directionnelle:**
```javascript
function isExcludedElement(element) {
  if (!element) return false;

  // 1. Vérifier ancêtres (closest)
  for (const selector of EXCLUDED_PATTERNS) {
    if (element.closest(selector)) return true;
  }

  // 2. Vérifier si le conteneur lui-même match
  for (const selector of EXCLUDED_PATTERNS) {
    try {
      if (element.matches(selector)) return true;
    } catch (e) {}
  }

  // 3. Vérifier descendants (contient élément sponsorisé)
  for (const selector of EXCLUDED_PATTERNS) {
    if (element.querySelector(selector)) return true;
  }

  // 4. Vérifier texte indicateur dans la zone actor/meta
  const actorMeta = element.querySelector('.feed-shared-actor__sub-description, .update-components-actor__sub-description');
  if (actorMeta) {
    const text = actorMeta.textContent.toLowerCase();
    for (const indicator of SPONSORED_TEXT_INDICATORS) {
      if (text.includes(indicator.toLowerCase())) return true;
    }
  }

  return false;
}
```

**Modification de `findPostContainer()` pour filtrer:**
```javascript
function findPostContainer() {
  for (const selector of SELECTORS.postContainer) {
    const containers = document.querySelectorAll(selector);
    for (const container of containers) {
      // Ignorer les conteneurs sponsorisés/promus
      if (!isExcludedElement(container)) {
        return container;
      }
    }
  }
  return null;
}
```

**Modification de `extractAuthor()` et `extractDate()` pour valider fallback:**
```javascript
// Dans extractAuthor, après querySelector global:
if (authorEl && isExcludedElement(authorEl)) {
  authorEl = null; // Rejeter si dans conteneur exclu
}
```

### 2.1 CSP explicite dans manifest.json

**Note:** Le CSP `extension_pages` ne protège pas le content script (qui s'exécute dans le contexte LinkedIn). Ajouté pour conformité Chrome Web Store et protection de popup.html.

```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'none'"
  }
}
```

### 2.2 Supprimer exposition globale

Supprimer la ligne 445:
```javascript
// SUPPRIMER: window.__linkedInExtractor = { extractPost };
```

---

## Fichiers modifiés

| Fichier | Modifications |
|---------|---------------|
| `manifest.json` | Ajouter CSP, version 1.3.0 |
| `content.js` | Ajouter EXCLUDED_PATTERNS, SPONSORED_TEXT_INDICATORS, isExcludedElement(), modifier findPostContainer() avec querySelectorAll + filtrage, modifier extractAuthor/extractDate, supprimer window.__linkedInExtractor |

## Critères de validation

1. `findPostContainer()` ignore les conteneurs sponsorisés (querySelectorAll + filtrage)
2. `isExcludedElement()` vérifie ancêtres, élément, descendants, ET texte indicateur
3. Fallback global dans extractAuthor/extractDate rejette éléments dans containers exclus
4. CSP présent dans le manifest
5. Aucune exposition globale de l'extracteur
6. Tests manuels sur pages avec contenu sponsorisé visible

## Version cible
**1.3.0**
