# Vocahoarder Branding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the app Vocahoarder and re-theme it from the supplied logo: icons, splash, palette, type and a few lines of copy.

**Architecture:** All colours, type sizes and fonts live in `src/theme.ts`; a unit test checks contrast for every text/background pair. Brand images are generated from the logo by a re-runnable ImageMagick script. Screens switch from ad-hoc values to tokens.

**Tech Stack:** Expo SDK 58, React Native, TypeScript, expo-font, expo-splash-screen, @expo-google-fonts/fredoka, ImageMagick 7 (`magick`), Jest.

**Spec:** `docs/superpowers/specs/2026-12-14-vocahoarder-branding-design.md`

## Global Constraints

- Palette exactly as the spec's table: navy `#0F2B5B`, primary `#1E4C9A`, gold `#FFB800`, goldDeep `#9A5B00`, background `#FBF6EA`, card `#FFFFFF`, muted `#5B6478`, border `#E7DFCC`, primarySoft `#E6EDF8`, again `#C62828`, hard `#9A5B00`, good `#2F7A08`, easy `#1E4C9A`.
- Type sizes: display 36, title 24, heading 18, body 16, small 14, caption 12. Fredoka 600/700 only for titles, section titles, card/word headings, big numbers and buttons.
- WCAG AA: 4.5:1 for text under 18.66 px bold / 24 px regular, else 3:1.
- Android package stays `dev.osmansemir.vocab`. No dark mode.
- No hex colour literals outside `src/theme.ts`.
- Before each commit: `npm test` and `npm run typecheck` pass; check `git diff --staged`.

## Review Focus

1. **Fonts fail to load** (offline first launch, font error) → the app still opens, with the system font, instead of a blank screen. Task 1.
2. **Text on gold** (tab badge, selected segment) → navy text, never white. Task 1's contrast test covers the pair; Task 3 uses it.
3. **Icon in a circular mask** → the whole chest, sparkles included, stays inside the visible circle. Task 2 checks the generated foreground.
4. **One word reviewed** → "1 word hoarded today", not "1 words". Task 3.
5. **Long words in Fredoka** (e.g. "incomprehensibilities") on the card and word page → wrap or shrink, not clip. Task 3.

---

### Task 1: Theme tokens, contrast test and fonts

**Files:**
- Modify: `src/theme.ts`, `App.tsx`, `package.json`, `app.json` (plugins)
- Create: `src/theme.test.ts`

**Interfaces:**
- Produces in `theme.ts`: `colors` (spec tokens plus `text` = navy, `onPrimary` `#FFFFFF`, `onGold` = navy, `danger` = again), `spacing`, `radius` (unchanged values), `fontSize` (the six sizes), `fonts: { display: 'Fredoka_700Bold'; displaySemi: 'Fredoka_600SemiBold' }`, `contrastRatio(fg: string, bg: string): number`.

- [ ] **Step 1: Write failing `theme.test.ts`:** `contrastRatio('#000000', '#FFFFFF')` ≈ 21; `contrastRatio('#FFFFFF','#FFFFFF')` = 1; each pair ≥ 4.5: text/background, text/card, muted/background, muted/card, primary/card, primary/background, onPrimary/primary, onGold/gold, goldDeep/card, again/card, hard/card, good/card, easy/card.
- [ ] **Step 2: Run** `npx jest src/theme.test.ts` — expect FAIL (no `contrastRatio`).
- [ ] **Step 3: Implement** the tokens and `contrastRatio` (WCAG relative luminance).
- [ ] **Step 4: Run** `npx jest src/theme.test.ts` — expect PASS.
- [ ] **Step 5: Fonts.** `npx expo install expo-font expo-splash-screen @expo-google-fonts/fredoka`. In `App.tsx`: `SplashScreen.preventAutoHideAsync()` at module load; `useFonts({ Fredoka_600SemiBold, Fredoka_700Bold })`; hide the splash and render once fonts are loaded **or errored**. Navigation theme colours from tokens. Tab badge: gold background, navy text.
- [ ] **Step 6: Run** `npm test && npm run typecheck` — PASS. **Commit** `Add Vocahoarder theme tokens and Fredoka font`.

### Task 2: Brand assets and app name

**Files:**
- Create: `scripts/make-brand-assets.sh`, `assets/brand/logo.png` and `assets/brand/chest-source.png` (the two supplied images), `assets/brand/chest.png`
- Modify: `assets/icon.png`, `assets/android-icon-foreground.png`, `assets/android-icon-background.png`, `assets/android-icon-monochrome.png`, `assets/splash-icon.png`, `assets/favicon.png`, `app.json`

- [ ] **Step 1: Write `scripts/make-brand-assets.sh`** (bash, `set -euo pipefail`, `magick`): chest = `chest-source.png` trimmed. Outputs at the sizes the current files have (icon 1024², foreground/background 512², monochrome 432², favicon 48², splash 1024² from the full logo on white). Icon: chest centred at 80% width on cream. Foreground: chest centred, fitting within 60% of the canvas. Monochrome: the chest's alpha as a single colour, same placement.
- [ ] **Step 2: Run** it; check sizes with `identify` match the old files, and check that a masked preview (centred circle, 66% of the canvas) shows the whole chest.
- [ ] **Step 3: `app.json`:** `name` `Vocahoarder`; adaptive `backgroundColor` `#FBF6EA`; `expo-splash-screen` plugin with `image ./assets/splash-icon.png`, `backgroundColor #FFFFFF`, `imageWidth 280`.
- [ ] **Step 4: Verify** `npx expo export --platform android` exits 0. **Commit** `Add Vocahoarder icons, splash screen and name`.

### Task 3: Apply the theme to screens, plus copy

**Files:**
- Modify: `src/components/Button.tsx`, `src/components/SenseList.tsx`, all files in `src/screens/`, `src/lib/srs.ts`, `src/lib/srs.test.ts`

**Interfaces:**
- Consumes: Task 1 tokens; `assets/brand/chest.png` (Task 2).
- Produces: `hoardedMessage(count: number): string` in `srs.ts`.

- [ ] **Step 1: Write failing test:** `hoardedMessage(12)` → `12 words hoarded today`; `hoardedMessage(1)` → `1 word hoarded today`.
- [ ] **Step 2: Run** `npx jest src/lib/srs.test.ts` — FAIL.
- [ ] **Step 3: Implement** `hoardedMessage`; restyle every screen with tokens (no hex literals, `fontSize` tokens, Fredoka where the spec lists); the card word and word-page title get `adjustsFontSizeToFit`/`minimumFontScale 0.6` or wrap; Review caught-up screen shows `chest.png` (≈160 px wide) above a gold swoosh bar, title `hoardedMessage(n)` after a session else `All caught up`; selected segments gold with navy text.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — PASS; `grep -rn "'#" src App.tsx | grep -v theme` → nothing. `npx expo export --platform android` exits 0.
- [ ] **Step 5: Commit** `Apply Vocahoarder theme to all screens`.

### Task 4: README

- [ ] Rename to Vocahoarder with the tagline and logo image at the top; mention `scripts/make-brand-assets.sh` in Develop. **Commit** `Rename README to Vocahoarder`.
