# Council Deliberation Trail

## Session Metadata

- **Session ID**: `council-1767548905`
- **Timestamp**: 2026-01-04 18:51:01
- **Duration**: 155.8s
- **Mode**: consensus
- **Converged**: Yes (score: 0.916)
- **Final Confidence**: 0.85

## Query

> Validate PRD v2 for LinkedIn Chrome extension fixes. Fixes address: 1) Race condition see-more: replace setTimeout with MutationObserver, wait for DOM stabilization max 2s. 2) Silent failures: return null instead of defaults, show warnings to user, explicit placeholders like [Author not found]. 3) Unscoped selectors: detect feed vs single-post context, show error message on feed pages guiding to open post, all extraction functions accept container parameter. 4) Loose date regex: prioritize time datetime attribute, stricter regex with word boundaries, validate date in past and less than 5 years. Is this PRD complete and technically sound for implementation?

## Participation Status

| Model | Status | Details |
|-------|--------|---------|
| claude | ✓ Participated | - |
| gemini | ✓ Participated | - |
| codex | ✓ Participated | - |

---

## Deliberation Rounds

### Round 1

#### The MutationObserver Sentinel
*Model: claude*
*Evaluates DOM observation patterns and async timing strategies in browser extensions*

**Confidence**: 0.78 | **Latency**: 45609ms

**Response**:

The PRD v2 is technically sound but has implementation gaps. **MutationObserver fix (Fix #1)**: The approach is correct, but the provided code snippet is incomplete - it resolves immediately on ANY mutation rather than waiting for DOM stabilization. You need debouncing: wait for mutations to stop for ~100ms, not just detect the first change. The 2s timeout is appropriate. Current code at line 271 uses `setTimeout(100ms)` which is indeed insufficient for React hydration.

**Silent failures (Fix #2)**: Returning null is correct. Current code at lines 166-168, 174 returns fallback values ('Auteur inconnu', today's date). The PRD's approach is valid - return {data, warnings[]} object enables graceful degradation with user awareness.

**Scoped selectors (Fix #3)**: The container parameter approach is correct. Current `querySelector` helper at line 53 already accepts `context=document` - this just needs to be properly passed through. However, the PRD doesn't specify how to identify the correct container on single-post pages where multiple posts may still appear (related/suggested posts).

**Date regex (Fix #4)**: Current code already prioritizes `datetime` attribute (lines 77-82, 177-180). The regex patterns at lines 87-95 are loose - e.g., `/m/i` could match random 'm' characters. Adding word boundaries (`\b`) is necessary. The 5-year validation is good but needs implementation details.

**Missing considerations**: The PRD doesn't address the async message handler pattern - the current `chrome.runtime.onMessage` listener uses setTimeout but MutationObserver returns a Promise. Need to restructure to `async/await` pattern properly.

**Key Points**:
- MutationObserver code needs debouncing - resolve after mutations STOP, not on first mutation
- Container scoping exists in helper function but PRD doesn't specify container identification on single-post pages with suggested posts
- Message handler needs async/await restructuring to work with Promise-based MutationObserver
- Current datetime attribute prioritization exists but regex patterns need word boundaries

---

#### The Silent Failure Exorcist
*Model: gemini*
*Analyzes error handling patterns and user feedback mechanisms in extraction pipelines*

**Confidence**: 0.90 | **Latency**: 24039ms

**Response**:

The proposal to address silent failures is fundamentally sound, but its success hinges on implementation details that are not fully specified. The shift from default values (e.g., empty strings) to returning `null` is a critical improvement; it makes failures explicit within the data flow, forcing downstream code to acknowledge and handle missing information correctly, thus preventing logic from operating on invalid data. Pairing this with user-facing placeholders like `[Author not found]` creates a clear and honest user experience. However, the directive to 'show warnings to user' is too ambiguous. For a failure to be truly non-silent, warnings must be presented within the extension's UI, not just logged to the developer console where a typical user will never see them. The proposal must mandate a user-visible notification system (e.g., a small icon, a toast message) to explain *why* data is missing. Without this, we are merely trading one form of silent failure for another.

**Key Points**:
- Returning `null` instead of default values is a robust way to make extraction failures explicit in the application's logic.
- Explicit placeholders like `[Author not found]` are essential for clearly communicating a failed extraction in the UI.
- The directive to 'show warnings' is critically vague; warnings must be user-visible UI elements, not just console logs, to be effective.
- The combination of `null` returns, UI placeholders, and visible warnings creates a coherent and user-friendly error handling strategy.
- This approach forces a necessary refactoring of all downstream functions to correctly handle `null` values, preventing chained failures.

---

#### The Context Boundary Keeper
*Model: codex*
*Validates selector scoping and page context detection in dynamic web applications*

**Confidence**: 0.78 | **Latency**: 36948ms

**Response**:

Partially complete but not fully sound for LinkedIn’s dynamic contexts. The PRD correctly targets the race condition and the need for container-scoped extraction, but its context detection and scoping approach are underspecified relative to the current code. In `content.js`, selectors are global and `parseRelativeDate` queries `document` implicitly; simply adding a `container` param without refactoring `querySelector`, `expandSeeMore`, and `parseRelativeDate` to use that container will still bleed across posts. The PRD’s feed vs single-post detection relies only on URL (`/posts/`, `/feed/update/`), which is brittle: LinkedIn often shows single-post views in modals or via other routes (`/feed/`, `urn:li:activity`, company posts, `/activity/`), so URL-only detection can misclassify context. A DOM-based context signal or a best-effort container discovery with strict scoping is needed. The MutationObserver spec is vague: “stabilization” needs a concrete rule (e.g., no mutations for N ms, or text node length unchanged), otherwise you still risk resolving too early or never. The date logic is directionally good, but should explicitly scope `time[datetime]` to the same container and handle absence without defaulting to “today” silently; validation against “past and <5 years” risks rejecting legitimate older posts without a defined fallback.

Net: PRD v2 is a solid start but incomplete for selector scoping and context detection in the current codebase. It should add DOM-based context detection, precise stabilization criteria, and container-threaded helper functions to avoid cross-post leakage.

**Key Points**:
- Container scoping is underspecified; `querySelector`, `expandSeeMore`, and `parseRelativeDate` must all accept and use the same container to prevent cross-post leakage (`content.js`).
- URL-only context detection is brittle; LinkedIn often shows single-post views without `/posts/` or `/feed/update/`, so DOM-based detection is needed to avoid false feed errors.
- MutationObserver approach needs a concrete stabilization rule (e.g., no mutations for N ms) or it may resolve too early or hang.
- Date parsing must use container-local `<time datetime>` and define fallback behavior when validation rejects a date (older than 5 years).
- PRD does not address comment/reaction text bleed; container-scoped selection must target the post body only on both single-post and feed views.

---

### Round 2

#### The Silent Failure Exorcist
*Model: claude*
*Analyzes error handling patterns and user feedback mechanisms in extraction pipelines*

**Confidence**: 0.85 | **Latency**: 36862ms

**Response**:

The PRD v2's error handling proposals are directionally correct but insufficiently specified for robust failure surfacing. The current code exhibits several silent failure demons: (1) `extractAuthor()` returns 'Auteur inconnu' on failure—a silent default masquerading as valid data; (2) `extractDate()` falls back to today's date when extraction fails, producing plausible but incorrect metadata; (3) `parseRelativeDate` silently returns current date for unparseable input. The PRD's proposal to return `null` instead of defaults is sound, but the spec lacks critical detail: WHERE do warnings appear? The popup already has a toast mechanism (`showToast`) and error display (`showError`), but the PRD doesn't specify which to use for partial failures vs total failures. Partial extraction (e.g., text found but author missing) currently proceeds silently. The proposal for '[Author not found]' placeholders must clarify: does this appear in the preview, the downloaded file, or both? If in the file, users get corrupted knowledge bases. If only in preview, the file should use `null` to force downstream handling. Participant C correctly identifies that console-only warnings are invisible to users—the popup UI must surface them. I concur with Participant B that scoping issues affect error handling: if `extractAuthor()` finds the wrong author from an adjacent post due to unscoped selectors, that's a silent failure the PRD doesn't address. The MutationObserver proposal needs a timeout fallback that explicitly returns `{error: 'Content expansion timeout'}` rather than silently proceeding with truncated text.

**Key Points**:
- Current code has three silent failure points: `extractAuthor()` returns 'Auteur inconnu', `extractDate()` returns today's date, and `parseRelativeDate` returns current date—all mask failures as valid data
- PRD must specify UI location for warnings: popup has both `showToast()` and `showError()` mechanisms but partial-failure handling is unspecified
- Placeholder strategy needs clarification: '[Author not found]' in downloaded files corrupts knowledge bases; should appear in preview only with `null` in actual output
- MutationObserver timeout must return explicit error object, not silently proceed with truncated content
- Unscoped selector failures (extracting wrong post's author) are silent failures the PRD doesn't address—must combine scoping fixes with null-return strategy

---

#### The Context Boundary Keeper
*Model: gemini*
*Validates selector scoping and page context detection in dynamic web applications*

**Confidence**: 0.90 | **Latency**: 32042ms

**Response**:

The PRD is technically incomplete and unsound, specifically regarding its core mandate: context boundary enforcement. While it correctly identifies the need for scoped selectors (Fix #3), its proposed implementation is critically flawed. Relying on URL patterns like `/feed/` vs. `/posts/` for context detection is brittle and will fail on LinkedIn's complex single-page application, where single posts are often displayed in modals or on URLs that don't match these simple patterns. This flawed detection logic invalidates the proposed safety mechanism of 'showing an error on feed pages,' as it will likely trigger false positives and block users on valid pages.

Most importantly, the PRD fails entirely to specify *how* the `container` element for a single post should be identified. On a permalink page, other posts (suggested, related) and comments exist outside the primary post's DOM. Without a robust strategy to find and isolate the one correct post element, passing a `container` parameter is meaningless. All DOM queries, including those in helpers like `parseRelativeDate` and for the `time[datetime]` attribute, must be explicitly scoped to this container, a detail the PRD overlooks but which is essential to prevent data 'bleeding' from other elements.

**Key Points**:
- The PRD's proposed URL-based context detection is unreliable for a dynamic SPA like LinkedIn and will lead to incorrect page classifications.
- A critical specification is missing: the logic to robustly identify the unique DOM container for the target post, especially on pages that may contain multiple post-like elements (e.g., permalinks with 'related' posts).
- The PRD fails to mandate that all DOM-querying helper functions (e.g., `querySelector`, `parseRelativeDate`) must be refactored to operate strictly within the passed container, making the scoping proposal ineffective.
- The strategy to 'show an error on feed pages' is a weak workaround that becomes unreliable when the underlying feed detection logic is flawed.

---

#### The MutationObserver Sentinel
*Model: codex*
*Evaluates DOM observation patterns and async timing strategies in browser extensions*

**Confidence**: 0.83 | **Latency**: 22275ms

**Response**:

PRD v2 is directionally sound but incomplete for the MutationObserver race fix. The proposed waitForContentExpansion resolves on the first mutation, which does not guarantee stabilization; LinkedIn React hydration often mutates multiple times. You need a debounce or settle window (e.g., resolve after no mutations for 100-200ms) plus a max 2s timeout. Also specify observing the correct container (post text container or the post root) after clicking see-more; observing document can cause unrelated mutations to prematurely resolve. The async path in content.js currently uses setTimeout(100) inside onMessage; switching to MutationObserver requires an async flow that still returns true and sends exactly one response. The PRD also omits how to handle the case where see-more is not present or already expanded; observer should resolve immediately in that case. Otherwise, the PRD changes align with the codebase: selectors already accept a context param, and datetime prioritization already exists. So the PRD is not fully complete/implementable without these timing and scoping details, but it is technically sound with those refinements.

**Key Points**:
- MutationObserver must wait for DOM stabilization (debounce) rather than resolve on first mutation; otherwise truncation remains likely.
- Observer should scope to the post container or text node, not document, and should short-circuit if no expansion is needed.
- Async extraction path must preserve chrome.runtime.onMessage contract (return true, single sendResponse) when using Promises.

---

## Peer Review Scores

| Participant | Accuracy | Completeness | Reasoning | Clarity | Total |
|-------------|----------|--------------|-----------|---------|-------|
| A | 4 | 4 | 5 | 5 | 18/20 |
| B | 5 | 3 | 4 | 4 | 16/20 |
| C | 4 | 3 | 4 | 4 | 15/20 |

---

## Council Consensus

PRD v2 is **directionally sound but incomplete for implementation**. The council unanimously agrees the four fixes target real problems, but each requires specification refinements before coding can begin.

**Fix #1 (MutationObserver)**: The approach is correct but the implementation sketch is flawed. Resolving on the first mutation doesn't guarantee DOM stabilization—LinkedIn's React hydration triggers multiple mutations. **Required refinement**: Add debounce logic (resolve after no mutations for 100-200ms) with 2s max timeout, scope observer to post container not document, short-circuit if see-more absent/expanded, and return explicit error object on timeout rather than silently proceeding with truncated text.

**Fix #2 (Silent failures)**: Returning `null` instead of defaults is the correct pattern. Current code has three silent failure points: `extractAuthor()` returns 'Auteur inconnu', `extractDate()` returns today's date, `parseRelativeDate` returns current date. **Required refinement**: Specify WHERE warnings appear (popup has `showToast()` and `showError()` mechanisms—which for partial vs total failures?), clarify whether '[Author not found]' appears in preview only or persists in downloaded file (the latter corrupts knowledge bases), and document how popup's `showContent()` should handle `null` fields.

**Fix #3 (Scoped selectors)**: Container parameter approach is correct and the helper function already accepts context. **Critical gap**: URL-based detection (`/posts/`, `/feed/update/`) is brittle—LinkedIn shows single posts in modals, on company pages, via `/activity/` routes. **Required refinement**: Implement DOM-based context detection (e.g., count posts matching `[data-urn*="urn:li:activity"]`), specify how to identify THE correct container when suggested/related posts exist, and mandate all helper functions (`querySelector`, `parseRelativeDate`, `time[datetime]` lookup) use the container parameter.

**Fix #4 (Date regex)**: Datetime attribute prioritization already exists in current code. Word boundaries on regex patterns are needed. **Required refinement**: Define fallback when 5-year validation rejects legitimate older posts, ensure `time[datetime]` lookup is container-scoped.

**Cross-cutting concern**: The async message handler pattern needs restructuring—current `chrome.runtime.onMessage` uses setTimeout but MutationObserver returns Promise. Must preserve contract (return true, single sendResponse).
