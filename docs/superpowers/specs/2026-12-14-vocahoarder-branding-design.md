# Vocahoarder branding — design

## Intent

Rename the app to **Vocahoarder** ("Collect words. Keep them forever.") and give
it the logo's look: a navy-and-gold treasure chest full of word cards. Replace
the generic indigo theme with one built from the logo, kept in one place.

## Goals

- The name Vocahoarder on the phone's home screen, the splash screen and in the README.
- An app icon, an Android adaptive icon (including the themed/monochrome one), a
  splash screen and a favicon made from the logo.
- Colours, type and spacing taken from the logo and defined once in `src/theme.ts`.
- A little personality where it costs nothing: the chest on the caught-up screen,
  "hoarded" wording.

## Non-goals

- Dark mode (later).
- Changing the Android package `dev.osmansemir.vocab`: an installed APK would
  become a different app and lose its saved words.
- Redesigning layouts or flows.

## Anti-goals

- Text that fails WCAG AA contrast (4.5:1 for body text, 3:1 for large text) on
  the new backgrounds.
- A display font on long text (definitions, examples): it stays the system font.

## Approaches considered

1. **Re-skin through theme tokens (chosen).** One palette and type scale in
   `theme.ts`; screens use tokens instead of ad-hoc sizes and hex values.
2. **Re-colour only.** Swap the hex values in `theme.ts`. Cheapest, but leaves
   ad-hoc font sizes and two hard-coded `#fff` values, and no brand font.
3. **Adopt a UI kit.** Too heavy for six screens, and the user's rules say not
   to add another UI library.

## Palette (from the logo)

| Token | Hex | Use |
|---|---|---|
| `navy` / `text` | `#0F2B5B` | text, headers |
| `primary` (chest blue) | `#1E4C9A` | main buttons, selected tab, links |
| `gold` | `#FFB800` | badge, highlights, selected segments |
| `goldDeep` | `#9A5B00` | gold-coloured text on light backgrounds (contrast) |
| `background` (cream) | `#FBF6EA` | screen background |
| `card` | `#FFFFFF` | cards, sections |
| `muted` | `#5B6478` | secondary text |
| `border` | `#E7DFCC` | dividers |
| `primarySoft` | `#E6EDF8` | soft fills |
| grades | again `#C62828`, hard `#9A5B00`, good `#2F7A08` (bookmark green, darkened), easy `#1E4C9A` |

Text on gold uses navy. All text/background pairs are checked by a unit test.

## Type

- **Fredoka** (Google Fonts, rounded, close to the logo's lettering), weights
  600 and 700, for screen titles, section titles, the word on cards and the word
  page, big numbers and buttons.
- System font for everything else.
- Sizes as tokens: `display 36`, `title 24`, `heading 18`, `body 16`, `small 14`, `caption 12`.
- The app waits for the fonts before hiding the splash screen.

## Assets

Made from the supplied logo (1536×1024, white background). The wordmark's "h"
overlaps the chest's base, so the chest is cut just above it, leaving a flat
bottom edge; compositions hide that edge.

- `icon.png` 1024²: chest on cream, its flat edge on the bottom edge of the icon.
- Adaptive icon: foreground = chest on transparent, base on the canvas bottom
  (the round mask hides it); background = solid cream; monochrome = chest
  silhouette.
- `splash-icon.png`: the full logo with name and tagline; splash background white
  (matches the logo's own background).
- `favicon.png` 48²: from the icon.
- `assets/brand/chest.png`: transparent chest for in-app use, shown above a gold
  swoosh (as in the logo) that hides the flat edge.

A higher-resolution or chest-only original would make sharper icons; the
pipeline is a script so it can be re-run.

## Copy

- App and README name: Vocahoarder; README tagline: "Collect words. Keep them forever."
- Review caught-up screen: chest image; after a session "12 words hoarded today"
  (1 → "1 word hoarded today"); otherwise "All caught up".
- Notification title prefix stays 📚.

## Left to the builder

- Exact crop and padding numbers, within the composition rules above.
- Which components get the display font, within the list above.
