# PRD - LinkDown Phase 2 (v1.4.0)

## Objectif
Passer de 8.5/10 à 9.5/10 en implémentant les améliorations moyennes identifiées par le council.

## Faiblesses à corriger

| Problème | Solution |
|----------|----------|
| Couverture i18n insuffisante (5 langues vs 25+) | Ajouter indicateurs pour toutes les locales LinkedIn majeures |
| Angle mort siblings | Vérifier aussi les éléments frères du container |
| Corrélation URN/URL absente | Extraire ID activité de l'URL et cibler le bon container |

---

## Scope

### 2.1 Couverture i18n complète

**Indicateurs sponsorisés multilingues:**
```javascript
const SPONSORED_TEXT_INDICATORS = [
  // English
  'promoted', 'sponsored', 'ad',
  // French
  'sponsorisé', 'publicité', 'promu',
  // German
  'gesponsert', 'anzeige', 'werbung',
  // Spanish
  'promocionado', 'patrocinado', 'anuncio',
  // Italian
  'sponsorizzato', 'pubblicità', 'annuncio',
  // Portuguese
  'patrocinado', 'promovido', 'anúncio',
  // Dutch
  'gesponsord', 'advertentie',
  // Polish
  'promowane', 'sponsorowane', 'reklama',
  // Swedish
  'sponsrad', 'annons',
  // Norwegian
  'sponset', 'annonse',
  // Danish
  'sponsoreret', 'annonce',
  // Finnish
  'sponsoroitu', 'mainos',
  // Russian
  'реклама', 'продвигается',
  // Japanese
  '広告', 'プロモーション',
  // Korean
  '광고', '홍보',
  // Chinese
  '广告', '推广', '廣告',
  // Arabic
  'إعلان', 'ممول',
  // Hindi
  'प्रायोजित', 'विज्ञापन',
  // Turkish
  'sponsorlu', 'reklam',
  // Indonesian
  'disponsori', 'iklan'
];
```

### 2.2 Corrélation URN/URL

**Extraire l'ID d'activité de l'URL pour ciblage précis:**
```javascript
function extractActivityIdFromUrl() {
  const url = window.location.href;

  // Pattern: /feed/update/urn:li:activity:1234567890/
  const activityMatch = url.match(/urn:li:activity:(\d+)/);
  if (activityMatch) return activityMatch[1];

  // Pattern: /posts/username_activity-1234567890-xxxx/
  const postsMatch = url.match(/activity-(\d+)/);
  if (postsMatch) return postsMatch[1];

  return null;
}

function findPostContainerByActivityId(activityId) {
  if (!activityId) return null;

  // Cibler directement le container avec cet ID
  const selector = `[data-urn*="urn:li:activity:${activityId}"]`;
  const container = document.querySelector(selector);

  if (container && !isExcludedElement(container)) {
    return container;
  }
  return null;
}
```

**Modification de `findPostContainer()`:**
```javascript
function findPostContainer() {
  // Priority 1: Try to find by activity ID from URL (most precise)
  const activityId = extractActivityIdFromUrl();
  if (activityId) {
    const container = findPostContainerByActivityId(activityId);
    if (container) return container;
  }

  // Priority 2: Fallback to querySelectorAll with filtering
  for (const selector of SELECTORS.postContainer) {
    const containers = document.querySelectorAll(selector);
    for (const container of containers) {
      if (!isExcludedElement(container)) {
        return container;
      }
    }
  }
  return null;
}
```

### 2.3 Vérification siblings

**Améliorer `isExcludedElement()` pour vérifier les frères:**
```javascript
function isExcludedElement(element) {
  // ... existing checks (ancestors, self, descendants, text) ...

  // 5. Check siblings for sponsored indicators
  const parent = element.parentElement;
  if (parent) {
    for (const sibling of parent.children) {
      if (sibling === element) continue;
      // Check if sibling contains sponsored indicator
      for (const selector of EXCLUDED_PATTERNS) {
        try {
          if (sibling.matches(selector) || sibling.querySelector(selector)) {
            return true;
          }
        } catch (e) {}
      }
      // Check sibling text for sponsored indicators
      const siblingText = sibling.textContent?.toLowerCase() || '';
      for (const indicator of SPONSORED_TEXT_INDICATORS) {
        const regex = new RegExp('\\b' + indicator + '\\b', 'i');
        if (regex.test(siblingText)) return true;
      }
    }
  }

  return false;
}
```

---

## Fichiers modifiés

| Fichier | Modifications |
|---------|---------------|
| `manifest.json` | Version 1.4.0 |
| `content.js` | i18n indicators, extractActivityIdFromUrl(), findPostContainerByActivityId(), siblings check |
| `CLAUDE.md` | Documentation Phase 2 |

## Critères de validation

1. SPONSORED_TEXT_INDICATORS couvre 20+ langues
2. Extraction par ID activité fonctionne sur URLs /posts/ et /feed/update/
3. Vérification siblings détecte badges sponsorisés en éléments frères
4. Tests manuels sur pages avec contenu sponsorisé en différentes langues

## Version cible
**1.4.0**
