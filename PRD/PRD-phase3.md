# PRD - LinkDown Phase 3 (v1.5.0)

## Objectif
Passer de 8.5/10 à 9.5/10 en corrigeant la limitation CJK et ajoutant la validation.

## Problème identifié par le Council

**CJK Word Boundary Issue:**
- JavaScript regex `\b` ne fonctionne pas avec les scripts idéographiques
- Les caractères CJK (中文, 日本語, 한국어) n'ont pas de transitions word/non-word
- Affecte ~1.4B utilisateurs potentiels

---

## Scope

### 3.1 Fix CJK Word Boundaries

**Solution: Détection intelligente sans word boundaries pour CJK**

```javascript
// Detect if text contains CJK characters
function containsCJK(text) {
  return /[\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/.test(text);
}

// Smart indicator matching (handles CJK properly)
function matchesSponsoredIndicator(text, indicator) {
  const lowerText = text.toLowerCase();
  const lowerIndicator = indicator.toLowerCase();

  // For CJK indicators, use simple includes (no word boundaries needed)
  if (containsCJK(indicator)) {
    return lowerText.includes(lowerIndicator);
  }

  // For alphabetic scripts, use word boundaries
  const regex = new RegExp('\\b' + escapeRegex(lowerIndicator) + '\\b', 'i');
  return regex.test(lowerText);
}

// Escape special regex characters
function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
```

**Modifier les checks dans isExcludedElement():**
```javascript
// Replace:
const regex = new RegExp('\\b' + indicator + '\\b', 'i');
if (regex.test(text)) return true;

// With:
if (matchesSponsoredIndicator(text, indicator)) return true;
```

### 3.2 Séparer indicateurs CJK vs alphabétiques

**Organisation plus claire:**
```javascript
const SPONSORED_INDICATORS_ALPHABETIC = [
  'promoted', 'sponsored', 'ad',
  'sponsorisé', 'publicité', 'promu',
  // ... autres langues alphabétiques
];

const SPONSORED_INDICATORS_CJK = [
  // Japanese
  '広告', 'プロモーション', 'スポンサー',
  // Korean
  '광고', '홍보', '스폰서',
  // Chinese
  '广告', '推广', '廣告', '贊助'
];

const SPONSORED_TEXT_INDICATORS = [
  ...SPONSORED_INDICATORS_ALPHABETIC,
  ...SPONSORED_INDICATORS_CJK
];
```

### 3.3 Tests de validation inline

**Ajouter une fonction de self-test (dev mode):**
```javascript
// Self-test function for development validation
function runSelfTests() {
  const tests = [
    // CJK detection
    { fn: () => containsCJK('広告'), expected: true, name: 'CJK detect JP' },
    { fn: () => containsCJK('promoted'), expected: false, name: 'CJK detect EN' },

    // Indicator matching
    { fn: () => matchesSponsoredIndicator('This is promoted content', 'promoted'), expected: true, name: 'EN match' },
    { fn: () => matchesSponsoredIndicator('これは広告です', '広告'), expected: true, name: 'JP match' },
    { fn: () => matchesSponsoredIndicator('promotedextra', 'promoted'), expected: false, name: 'EN no partial' },

    // Activity ID extraction
    { fn: () => extractActivityIdFromUrl.call({location:{href:'https://linkedin.com/feed/update/urn:li:activity:123456/'}}) !== null, expected: true, name: 'URN extract' },
  ];

  let passed = 0;
  for (const test of tests) {
    try {
      const result = test.fn();
      if (result === test.expected) {
        passed++;
        console.log(`✓ ${test.name}`);
      } else {
        console.error(`✗ ${test.name}: got ${result}, expected ${test.expected}`);
      }
    } catch (e) {
      console.error(`✗ ${test.name}: ${e.message}`);
    }
  }
  console.log(`LinkDown self-test: ${passed}/${tests.length} passed`);
  return passed === tests.length;
}

// Expose for manual testing in dev console (removed in production build)
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
  window.__linkdownTest = runSelfTests;
}
```

---

## Fichiers modifiés

| Fichier | Modifications |
|---------|---------------|
| `manifest.json` | Version 1.5.0 |
| `content.js` | containsCJK(), matchesSponsoredIndicator(), escapeRegex(), réorganisation indicateurs, self-tests |
| `CLAUDE.md` | Documentation Phase 3 |

## Critères de validation

1. `containsCJK()` détecte correctement les caractères idéographiques
2. `matchesSponsoredIndicator()` utilise includes pour CJK, word boundaries pour alphabétique
3. Les indicateurs japonais/coréens/chinois matchent correctement
4. Pas de faux positifs sur "promotedextra" (partial match)
5. Self-tests passent tous

## Version cible
**1.5.0**
