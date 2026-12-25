# Contributing to CleanTok

Thank you for helping keep **CleanTok** safe, modular, accurate, and accessible for everyone!

---

## Non-Negotiable Principles

Every contribution must preserve these invariants:

1. **100% Local & Private:** No passwords, no cookies exported, no analytics, no telemetry, and no external network calls.
2. **Minimal Permissions:** Keep Chrome MV3 permissions strictly limited to `sidePanel`, `storage`, `activeTab`, and `host_permissions: ["https://www.tiktok.com/*"]`. Never request `<all_urls>`, `cookies`, or `webRequest`.
3. **Genuine DOM Automation Only:** Never forge TikTok signing tokens (`X-Bogus`, `X-Gnarly`, `X-Dynosaur`, `msToken`) or invoke undocumented write endpoints directly. The MAIN-world network observer must remain strictly read-only.
4. **Pre-Click Verification & Whitelist Safety:** Always verify the active state (`LIKED`, `FAVORITED`, `REPOSTED`) and evaluate the Creator Whitelist before clicking. Never perform blind toggle clicks.
5. **Respect Hard Safety Floors:** Keep the `1500ms` minimum delay floor, Captcha auto-pause (`PAUSED_CAPTCHA`), Post ID deduplication, and consecutive snap-back circuit breaker intact.
6. **Custom SVG Craft & Copy Hygiene:** Use custom SVG icons in `src/ui/components/Icons.tsx` (do not add stock icon libraries), keep WCAG AA contrast (`>= 4.5:1` text, `>= 3:1` controls), maintain 100% i18n key parity, and avoid em dashes in UI copy.

---

## Modular Architecture & Code Size Rules

CleanTok is intentionally structured into small, single-responsibility modules so contributors can work on one feature safely without touching unrelated code:

- **Target module size:** `80 to 220` lines per production file.
- **Hard ESLint cap:** `max-lines: 300` effective lines (excluding blank lines and comments) is enforced automatically on `src/**` and `entrypoints/**`.
- **Layer boundaries:**
  - `src/core/`: 100% pure TypeScript (`no-restricted-globals` enforced by ESLint: no `window`, `document`, `chrome`, or `browser`).
  - `src/dom/`: All TikTok DOM selectors (`selectors/<feature>.ts`), state inspectors (`inspectors/<feature>.ts`), guards, and click actions. Never call `document.querySelector` outside `src/dom/`.
  - `src/strategies/`: Shared modal automation (`modal-navigator.ts`, `base-modal-strategy.ts`) plus thin per-feature strategies registered in `registry.ts`.
  - `src/runtime/`: Typed message protocol, session persistence, and the FSM runner.
  - `src/storage/`: Namespaced `cleantok:*` storage wrapper and RFC 4180 CSV/JSON exporter.
  - `src/i18n/`: Typed translation dictionaries split by domain under `src/i18n/locales/<lang>/`.
  - `src/ui/`: React Side Panel components, custom SVG icons, and `services/runtimeClient.ts`.

---

## How to Fix a Broken TikTok Selector

TikTok Web updates its DOM periodically. Because selectors and inspectors are isolated per feature under `src/dom/`, fixes stay small and low-risk:

1. Open `https://www.tiktok.com` in Chrome, open DevTools (`F12`), and inspect the affected control.
2. Prefer stable selectors in priority order:
   - Official `data-e2e` attributes
   - Accessibility attributes (`role`, `aria-label`, `aria-pressed`, `aria-selected`)
   - Verified structural or chromatic SVG fallbacks
   - Avoid obfuscated bundler CSS classes as primary selectors.
3. Update only the relevant feature file:
   - Likes: `src/dom/selectors/likes.ts` and `src/dom/inspectors/likes.ts`
   - Favorites / Collections: `src/dom/selectors/favorites.ts`, `src/dom/inspectors/favorites.ts`, and `src/dom/inspectors/collections.ts`
   - Reposts: `src/dom/selectors/reposts.ts` and `src/dom/inspectors/reposts.ts`
4. Add or update a real-DOM HTML fixture test in `tests/dom/`.
5. Verify everything locally (see **Verification** below) and confirm with 2 to 3 gentle actions on a test account (never brute force).

---

## How to Add a New Cleaning Strategy

1. Add the new target identifier to `CleanerTargetType` in `src/core/types.ts`.
2. Add feature-specific selectors and inspectors under `src/dom/selectors/` and `src/dom/inspectors/`.
3. Implement a thin strategy extending `BaseModalStrategy` (or implementing `CleanerStrategy`) in `src/strategies/<your-strategy>.ts`.
4. Register it in `src/strategies/registry.ts` (1 line).
5. Add matching labels under `src/i18n/locales/en/` and `src/i18n/locales/id/`, plus unit, DOM fixture, and UI tests.

---

## How to Add a New Language

1. Copy `src/i18n/locales/en/` to `src/i18n/locales/<locale-code>/` and translate each domain file (`common.ts`, `cleaner.ts`, `settings.ts`, `history.ts`).
2. Register the new locale in `src/i18n/types.ts` and `src/i18n/index.ts`.
3. Run `npm run test` to verify 100% key parity via `tests/i18n/parity.test.ts`.

---

## Verification

Run all automated checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Commit & Pull Request Guidelines

- Use Conventional Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- Keep PRs focused on a single concern.
- Include before/after notes or screenshots (Light and Dark themes) for UI changes.
