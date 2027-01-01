<div align="center">
  <img src="./public/icon/brand-mark.svg" alt="CleanTok Logo" width="72" height="72" />
  <h1>CleanTok</h1>
  <p>
    <strong>Local, open-source 3-in-1 Chrome Side Panel extension for cleaning TikTok Likes, Favorites (All Posts &amp; Per Collection), and Reposts inside your own browser session.</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/version-1.0.1-111317?style=flat-square" alt="Version 1.0.1" />
    <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-111317?style=flat-square" alt="Chrome Manifest V3" />
    <img src="https://img.shields.io/badge/TypeScript-5.8%20Strict-111317?style=flat-square" alt="TypeScript 5.8 Strict" />
    <img src="https://img.shields.io/badge/privacy-100%25%20local-111317?style=flat-square" alt="100% Local" />
    <img src="https://img.shields.io/badge/license-MIT-111317?style=flat-square" alt="MIT License" />
  </p>
  <p>
    <a href="#preview">Preview</a> &middot;
    <a href="#features">Features</a> &middot;
    <a href="#installation">Installation</a> &middot;
    <a href="#safety-model">Safety Model</a> &middot;
    <a href="#privacy-and-permissions">Privacy</a> &middot;
    <a href="#architecture">Architecture</a> &middot;
    <a href="#troubleshooting">Troubleshooting</a> &middot;
    <a href="#contributing">Contributing</a>
  </p>
</div>

> [!IMPORTANT]
> CleanTok is an independent, community-maintained open-source tool. It is not affiliated with, endorsed by, or connected to TikTok or ByteDance.

---

## Preview

<table align="center">
  <thead>
    <tr>
      <th align="center">Likes &middot; Light (EN)</th>
      <th align="center">Favorites by Collection &middot; Dark (EN)</th>
      <th align="center">Reposts &amp; Multi-Batch &middot; Dark (ID)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center" valign="top">
        <img src="./.github/assets/preview-likes-light.png" alt="CleanTok Side Panel in Light mode on the Likes tab" width="260" />
      </td>
      <td align="center" valign="top">
        <img src="./.github/assets/preview-favorites-dark.png" alt="CleanTok Side Panel in Dark mode showing Favorites By Collection" width="260" />
      </td>
      <td align="center" valign="top">
        <img src="./.github/assets/preview-reposts-dark.png" alt="CleanTok Side Panel in Dark mode running Reposts with multi-batch progress and live ETA" width="260" />
      </td>
    </tr>
  </tbody>
</table>

TikTok Web offers no bulk-remove action for liked videos, saved favorites, or reposts. CleanTok sits beside your already signed-in `tiktok.com` tab in Chrome's Side Panel and clicks real native controls one item at a time with randomized human pacing, dual state verification, and zero credential access.

---

## Features

### 3-in-1 Cleaning Engine

| Mode                            | TikTok Web Target                                             | Verification Signal                                                                                                             | Built-In Edge-Case Handling                                                                                                      |
| :------------------------------ | :------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------- |
| **Likes (`Disukai`)**           | Profile -> Liked tab                                          | Heart button `aria-pressed` & active red SVG fill + passive read-only `/api/commit/item/digg/` check                            | Supports `/video/` and `/photo/` carousels without getting trapped in photo slides; handles blank-grid async hydration           |
| **Favorites (`Favorit`)**       | **All Posts** (`Postingan`) or **Per Collection** (`Koleksi`) | Bookmark active gold fill (`#FACE15`) + passive read-only `/api/item/collect/` check                                            | Reads collection list passively, routes straight to `/collection/<name>-<id>`, and auto-detects manually opened collection pages |
| **Reposts (`Postingan ulang`)** | Profile -> Reposts tab                                        | 3-layer state check (`repost-tag`, localized `aria-label`, SVG checkmark path count) + passive `/tiktok/v1/upvote/delete` check | Recognizes TikTok's hidden `repost-tab` (`display: none` when empty) as cleanly completed instead of throwing a selector error   |

### Operator Controls

- **Creator Whitelist (`@username`):** Accepts `@handle`, `handle`, or full `https://www.tiktok.com/@handle` URLs. Matching creators are skipped automatically (`skipped_whitelisted`) before any click occurs across all three modes.
- **Real-Time Session ETA:** Uses an exponential moving average of actual completed item durations (activated once at least 2 real items finish), including expected micro-breaks and remaining batch cooldowns. Displays `Calculating live pace...` until real data exists.
- **Opt-In Multi-Batch Mode:** Off by default. When enabled, CleanTok rests for a randomized **10 to 15 minutes** between batches for up to **4 consecutive batches** and resets pagination refresh limits per batch.
- **Quiet Mode & Mini Window:** Automatically mutes the TikTok tab and pauses `<video>` playback while cleaning to cut CPU, RAM, and bandwidth usage, paired with a one-click **Move to mini window** action.
- **Bilingual UI & Theme Toggle:** Switch between **English (`EN`)** and **Indonesian (`ID`)**, plus **Light** and **Dark** themes verified to WCAG AA contrast ratios (`>= 4.5:1` text, `>= 3:1` control borders).
- **Local Action History & Export:** Retains up to 5,000 entries locally under the `cleantok:*` storage namespace, filterable by mode (`All`, `Likes`, `Favorites`, `Reposts`), with **CSV** (RFC 4180, UTF-8 BOM, CWE-1236 spreadsheet formula neutralization) and **JSON** export.

---

## Installation

### Browser Compatibility

| Browser                            | Support  | Notes                                   |
| :--------------------------------- | :------: | :-------------------------------------- |
| **Google Chrome** (114+)           |   Full   | Native Chrome Side Panel API            |
| **Microsoft Edge** (114+)          |   Full   | Native Side Panel support               |
| **Brave / Opera / Vivaldi / Arc**  |   Full   | Load via Chromium unpacked extensions   |
| **Android (Mises / Kiwi Browser)** | Optional | Enable **Desktop site** on `tiktok.com` |

### Option 1: Install from Release ZIP (Recommended)

1. Download `cleantok-1.0.1-chrome.zip` from the **Releases** tab and extract it to a permanent folder.
2. Navigate to `chrome://extensions` (or `edge://extensions`) and toggle **Developer mode** on.
3. Select **Load unpacked** and choose the extracted folder.
4. Pin **CleanTok** to the browser toolbar, open `https://www.tiktok.com`, and click the CleanTok icon to open the Side Panel.

### Option 2: Build from Source

Requires **Node.js >= 20 LTS**:

```bash
npm install
npm run build
```

Load `.output/chrome-mv3/` in `chrome://extensions` via **Load unpacked**. Run `npm run zip` to generate `.output/cleantok-1.0.1-chrome.zip`.

### Quick Usage

1. Open `https://www.tiktok.com` and sign in to your account normally.
2. Open the **CleanTok** Side Panel and pick **Likes**, **Favorites** (**All Posts** or **By Collection**), or **Reposts**.
3. _(Optional)_ Add protected creators under **Creator whitelist**, select a safety pace (**Ultra Safe** is recommended for large lists), and enable **Quiet mode** or **Auto-continue between batches**.
4. Click **Start cleaning**. Keep the TikTok window unminimized (you may place the mini window behind your work window) so Chrome does not throttle timers.

<details>
<summary><strong>Panduan Cepat Bahasa Indonesia</strong></summary>

1. Login ke akun TikTok milikmu di `https://www.tiktok.com` seperti biasa.
2. Buka `chrome://extensions`, aktifkan **Developer mode**, klik **Load unpacked**, lalu pilih folder hasil ekstrak ZIP (atau `.output/chrome-mv3`).
3. Klik ikon **CleanTok** di toolbar Chrome untuk membuka Side Panel, lalu pilih **Disukai**, **Favorit** (**Semua Postingan** atau **Per Koleksi**), atau **Repost**.
4. _(Opsional)_ Masukkan `@username` ke **Whitelist kreator** agar postingan kreator penting selalu dilewati, lalu pilih **Sangat Aman** untuk daftar besar.
5. Klik **Mulai bersihkan**. Gunakan **Pisahkan ke jendela mini** bila ingin meletakkan TikTok di belakang jendela kerjamu tanpa me-minimize.

</details>

---

## Safety Model

Every safety limit is enforced inside pure TypeScript (`src/core/presets.ts` and `src/core/config-validation.ts`) so invalid or aggressive values cannot bypass the minimum guardrails.

| Guardrail                         |         Ultra Safe _(Default)_         |                 Balanced                 |                  Custom                  |
| :-------------------------------- | :------------------------------------: | :--------------------------------------: | :--------------------------------------: |
| **Random delay per item**         |             `3.5s - 6.5s`              |              `2.0s - 4.0s`               |     `1.5s` _(hard floor)_ to `15.0s`     |
| **Micro-break cadence**           |   Every `25 - 35` items (`35 - 60s`)   |    Every `45 - 55` items (`20 - 35s`)    |      Configurable (`5 - 200` items)      |
| **Batch cap**                     |              `150` items               |               `300` items                | `50 - 1,000` (or unlimited with warning) |
| **Multi-batch cooldown (opt-in)** | `10 - 15 min`, max `4` batches (`600`) | `10 - 15 min`, max `4` batches (`1,200`) |     Enabled when batch cap is active     |
| **Snap-back circuit breaker**     |  Stops after `3` consecutive failures  |   Stops after `3` consecutive failures   |         Always active (`2 - 5`)          |
| **Captcha protection**            |     Auto-pauses (`PAUSED_CAPTCHA`)     |      Auto-pauses (`PAUSED_CAPTCHA`)      |              Always active               |

<details>
<summary><strong>Inspect the 7-step per-item execution cycle</strong></summary>

1. **Pre-flight check:** Confirms the FSM is `RUNNING` and scans for Captcha modals or TikTok rate-limit banners.
2. **Metadata & whitelist evaluation:** Extracts canonical URL and `@handle`; skips immediately (`skipped_whitelisted`) if matched.
3. **Pre-click active state verification:** Confirms the item is currently `LIKED`, `FAVORITED`, or `REPOSTED`. Already-clean or `UNKNOWN` states are skipped to prevent accidental re-toggles.
4. **Genuine DOM click:** Dispatches a click directly on TikTok's native control inside the modal.
5. **Dual post-click verification:** Confirms the DOM state transitions cleanly across a settle window (detecting silent snap-backs) and correlates any passive read-only network response observed from TikTok's own request.
6. **Deduplication & accounting:** Deduplicates by canonical post ID, updates local per-target statistics and live ETA, and checks micro-break / batch cooldown / circuit breaker rules.
7. **Advance & triangular jitter:** Moves to the next post (verifying the canonical post ID changed for `/photo/` carousel safety) and waits a randomized triangular delay.

</details>

---

## Privacy and Permissions

CleanTok requests the strict minimum Manifest V3 permissions needed to run:

| Permission                 | Scope & Justification                                                                     |
| :------------------------- | :---------------------------------------------------------------------------------------- |
| `sidePanel`                | Renders the CleanTok Side Panel UI next to TikTok Web                                     |
| `storage`                  | Persists settings, creator whitelist, statistics, and local logs on-device (`cleantok:*`) |
| `activeTab`                | Reads whether the active tab is `https://www.tiktok.com/*` and relays panel commands      |
| `https://www.tiktok.com/*` | Restricts content scripts strictly to TikTok Web                                          |

**What CleanTok never does:**

- Never requests passwords, login credentials, or cookie exports
- Never sends telemetry, analytics, or history to any external server
- Never forges TikTok request signatures (`X-Bogus`, `X-Gnarly`, `msToken`) or calls private write APIs directly
- Never attempts to bypass or solve Captchas

---

## Architecture

CleanTok is built with **WXT 0.21**, **React 19**, **Tailwind CSS v4**, **TypeScript (strict)**, and **Vitest**. ESLint automatically enforces modular file limits (`max-lines <= 300` effective lines on `src/**` and `entrypoints/**`) and a 100% DOM-free pure core (`no-restricted-globals` on `src/core/**`).

```mermaid
flowchart LR
  SP["Side Panel UI\n(React 19 + Tailwind v4)"] <-->|"Typed Runtime Protocol"| BG["Background Worker\n(Badge · Auto-Mute · Mini Window)"]
  BG <-->|"Tab Messaging"| CS["Content Script Runner\n(FSM · SafetyEngine · Whitelist · ETA)"]
  CS --> ST["3-in-1 Strategy Registry\n(Likes · Favorites · Reposts)"]
  ST --> DOM["Modular DOM Adapters\n(Selectors · Inspectors · Guards)"]
  NET["MAIN-World Observer\n(Read-Only: digg · collect · upvote · collection_list)"] -.->|"Passive Correlation"| DOM
  DOM --> TT["tiktok.com Web Page"]
  CS --> STORE["chrome.storage.local\n(cleantok:* · 5,000 log buffer)"]
```

### Module Boundaries

| Directory         | Responsibility                                                                                                           |
| :---------------- | :----------------------------------------------------------------------------------------------------------------------- |
| `entrypoints/`    | MV3 wiring: `background.ts`, `content.ts`, read-only `network-observer.content.ts`, and `sidepanel/`                     |
| `src/core/`       | Pure TypeScript domain logic: FSM, `SafetyEngine`, presets, validation, whitelist normalization, live ETA                |
| `src/dom/`        | Feature-isolated selectors (`selectors/<feature>.ts`), state inspectors (`inspectors/<feature>.ts`), guards, quiet media |
| `src/strategies/` | Shared `BaseModalStrategy` + `ModalNavigator` and thin plug-in strategies registered in `registry.ts`                    |
| `src/runtime/`    | Typed command protocol, command router, loop driver, session persistence, and `CleanerRunner`                            |
| `src/storage/`    | Namespaced `cleantok:*` repository (per-target daily & lifetime stats) and RFC 4180 CSV/JSON exporter                    |
| `src/i18n/`       | Domain-split `id` and `en` dictionaries verified by automated 100% key parity tests                                      |
| `src/ui/`         | Modular Side Panel components, custom geometric SVG icons (zero stock icon libraries), hooks, and runtime client         |

### Development Commands

```bash
npm run dev           # Start WXT dev server with hot reload
npm run typecheck     # Strict TypeScript check (tsc --noEmit)
npm run lint          # ESLint + max-lines <= 300 + pure-core boundary checks
npm run format:check  # Prettier formatting check
npm run test          # Vitest unit, DOM fixture, runtime, storage, i18n, and UI tests
npm run build         # Production Chrome MV3 bundle (.output/chrome-mv3/)
npm run zip           # Distributable archive (.output/cleantok-1.0.1-chrome.zip)
```

---

## Troubleshooting

| Symptom                                                                                      | Cause on TikTok Web                                                                                                                                                                                                                         | Resolution                                                                                                                                                                                                             |
| :------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Favorites `Posts` counter is higher than the visible grid (or stays non-zero when empty)** | TikTok keeps IDs of deleted, private (`status_self_see`), expired Spark Ads (`dark post`), and moderated/banned videos in its counter while hiding them from the Web grid and rejecting direct API unfavorite requests (`HTTP 400 / 10201`) | All visible active videos clean normally; check the TikTok mobile app for any removable "Unavailable" tiles, or organize remaining active videos into a fresh Collection folder whose counter reflects only live items |
| **Liked tab says empty on an older account**                                                 | TikTok caps active `Like List` history on its servers (commonly around the most recent few thousand likes), whereas Favorites are retained longer                                                                                           | Check again after 12 to 48 hours for server re-indexing, or verify via TikTok Settings -> **Account -> Download your data** (`user_data_tiktok.json`)                                                                  |
| **Liked or Favorites grid turns blank black**                                                | Known TikTok Web frontend quirk after removing hundreds of items consecutively                                                                                                                                                              | CleanTok waits up to 6 seconds and performs one soft tab-bounce automatically; if it stays blank, rest the account for 30 to 60 minutes and reload                                                                     |
| **Reposts tab does not appear on profile**                                                   | TikTok sets `display: none` on `[data-e2e="repost-tab"]` when you have zero reposts                                                                                                                                                         | Normal behavior; CleanTok detects this condition and completes cleanly with no errors                                                                                                                                  |
| **Captcha dialog appears mid-session**                                                       | TikTok anti-automation challenge                                                                                                                                                                                                            | CleanTok pauses immediately (`PAUSED_CAPTCHA`); solve the puzzle manually on `tiktok.com`, then click **Resume**                                                                                                       |
| **Delays slow down while working in another app**                                            | Chrome throttles timers in minimized or fully occluded background windows                                                                                                                                                                   | Use **Move to mini window** and keep the mini window unminimized behind your main window                                                                                                                               |

---

## Contributing

Contributions are welcome, especially TikTok Web selector updates and new language packs.

- Read [CONTRIBUTING.md](./CONTRIBUTING.md) for architecture boundaries, security invariants, and PR conventions.
- Use [Bug Report](./.github/ISSUE_TEMPLATE/bug_report.md), [Feature Request](./.github/ISSUE_TEMPLATE/feature_request.md), or [TikTok Selector Broken](./.github/ISSUE_TEMPLATE/selector_broken.md) when opening issues.
- Every commit and pull request runs automated verification via [GitHub Actions CI](./.github/workflows/ci.yml) (`typecheck`, `lint`, `test`, `build`, `zip`).

---

## License

CleanTok is released under the [MIT License](./LICENSE).
