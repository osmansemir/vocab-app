<p align="center"><img src="assets/brand/logo.png" alt="Vocahoarder" width="480"></p>

# Vocahoarder

**Collect words. Keep them forever.**

A small Android app for building vocabulary. Look up a new word, save it, and
review it later as flashcards that come back just before you'd forget them.

Built with Expo (SDK 58), React Native and TypeScript.

## What it does

- **Search:** type a word to see its pronunciation, definitions grouped by part
  of speech, example sentences and similar words. Tap 🔊 US or 🔊 UK to
  hear it in each accent; flashcards have both buttons too. Suggestions drop down
  as you type, with words you've already saved first.
- **Slang and rarer words:** if the main dictionary doesn't have a word, the app
  tries Wiktionary. If neither has it, the app says sorry and offers a Google
  search in your browser.
- **Word of the day:** a new word on the Search screen each day, from the learner
  levels you choose (A1 to C2). Tap 🔀 Shuffle for another one, or tap the word to
  open it. It's only added to your words if you save it.
- **Save:** "Save word" keeps the full entry on the phone (AsyncStorage), so saved
  words open without internet. Searching new words needs internet.
- **My words:** every saved word, newest first, with a filter box and when each
  one is next due.
- **Review:** flashcards for the words due today. Try to recall the meaning, tap
  "Show answer", then grade yourself: Again, Hard, Good or Easy. Each button shows
  when the word will come back. "Again" shows the card once more at the end of the
  session and brings it back tomorrow. The answer starts with the first three
  definitions; "Show all" reveals the rest.
- **Reminders:** review reminders and a word of the day reminder, set separately.
  Review reminders come up to 3 times a day (8:00 PM by default), only on days
  that have words due. A later reminder is skipped once you've done your review. The
  notification says how many words are waiting and which one comes first
  (`📚 5 words to review · Starting with “ephemeral” · about 2 min`); tapping it
  opens Review and starts a session. The word of the day reminder is off until
  you add it; it names the day's word, and tapping it opens that word. Reminders
  are planned 30 days ahead and replanned whenever your words or settings change,
  so open the app at least once a month to keep them coming.
- **Settings:** light or dark theme (or follow the phone), reminder times, a limit on cards per session (Off, 10, 20 or
  50), review pace (Relaxed, Normal or Intensive), which accent is shown first,
  the levels the word of the day comes from, and a reset that starts every word over.

## Back up your words

Words are stored only on your phone. In **Settings → Backup**:

- **Export words** makes a `vocahoarder-YYYY-MM-DD.json` file with every word and
  its review progress, and opens the share sheet so you can save or send it.
- **Import words…** adds the words from a backup. It never removes any. If a word
  is already on the phone, the most recently reviewed copy is kept.

Settings aren't part of the backup.

## Scheduling

`src/lib/srs.ts` uses SM-2, the algorithm behind Anki and SuperMemo 2:

- A new word is due the day you save it.
- Passing it gives 1 day, then 6 days, then the last gap × the ease factor
  (2.5 to start). "Hard" grows the gap by 1.2× instead; "Easy" by ease × 1.3.
- "Again" resets the streak, brings the word back tomorrow and lowers the ease
  (never below 1.3), so words you keep forgetting come back more often.
- Gaps are capped at 3 years.
- Pace scales every passing gap: Relaxed ×1.25, Normal ×1, Intensive ×0.8.
  It applies from each word's next review; existing due dates don't move.

## Run it on your Android phone (Expo Go)

1. Install **Expo Go** from the Play Store.
2. On your computer, in this folder:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code with Expo Go. Phone and computer need to be on the same
   Wi-Fi; if they aren't, use `npx expo start --tunnel`.

The daily reminder works in Expo Go (it's a local notification). Allow
notifications when the app asks.

## Make an installable APK

This needs a free Expo account and uses Expo's cloud build service (EAS):

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

When the build finishes, EAS gives you a link to download the `.apk` to your
phone. The `preview` profile in `eas.json` builds an APK; `production` builds an
`.aab` for the Play Store. The Android package name is set in `app.json`
(`dev.osmansemir.vocab`); change it before your first build if you want another.

## Develop

```bash
npm test           # scheduler, backup, settings, reminders and theme tests (Jest)
npm run typecheck  # TypeScript
```

Colours, type sizes and fonts live in `src/theme.ts`; a test checks every text
colour against its background for WCAG AA contrast, in both themes. The app icons and splash
image are made from the two originals in `assets/brand/` (the full logo and the
chest on its own) by `scripts/make-brand-assets.sh`, which needs ImageMagick 7.
Re-run it after replacing either original.

```
App.tsx                      tabs and stacks (React Navigation)
src/context/WordsContext.tsx saved words, grading, reminder settings
src/context/ThemeContext.tsx light and dark theme, themed styles
src/lib/dictionary.ts        Free Dictionary API client and parser
src/lib/wiktionary.ts        looks up words the Free Dictionary API lacks
src/lib/srs.ts               SM-2 scheduler
src/lib/speech.ts            says words in a US or UK voice
src/lib/storage.ts           AsyncStorage persistence
src/lib/suggestions.ts       search suggestions from saved words and Datamuse
src/lib/wordOfDay.ts         today's word: how long it lasts, reading it back
src/lib/wordLevels.ts        random words by level
src/hooks/useWordOfDay.ts    picks, looks up and shuffles today's word
src/data/                    word lists by level (see the README there)
src/lib/backup.ts            backup format, validation and merging
src/lib/backupFile.ts        shares and picks backup files
src/lib/settings.ts          settings, defaults and validation
src/lib/reminderPlan.ts      which reminders fire, and their text
src/lib/notifications.ts     schedules the reminders (expo-notifications)
src/screens/                 Search, WordDetail, Words, Review, Settings
```

Definitions come from Wiktionary (CC BY-SA 3.0) through the free
[Free Dictionary API](https://dictionaryapi.dev). It needs no key. Words it
doesn't have are looked up on [Wiktionary](https://en.wiktionary.org) itself
(CC BY-SA 4.0), also without a key.

Search suggestions come from the [Datamuse API](https://www.datamuse.com/api/),
which also needs no key. What you type in the search box is sent there as you
type, from the second letter on.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run
`npm test` and `npm run typecheck`, and keep each commit to one change.

## License

The code is released under the [MIT License](LICENSE). Copyright (c) 2026
Osman Semir.

The Vocahoarder name and logo, and the icons made from them, are **not** under
the MIT License: they're reserved. If you publish your own version of the app,
use your own name and artwork. See [TRADEMARKS.md](TRADEMARKS.md).

Third-party content:

- [Fredoka](https://github.com/hafontia/Fredoka-One) (Copyright 2016 The Fredoka Project Authors) font, installed from npm
  (`@expo-google-fonts/fredoka`), under the SIL Open Font License 1.1.
- The word of the day comes from *The CEFR-J Wordlist Version 1.5* (compiled by
  Yukio Tono, Tokyo University of Foreign Studies) and the Octanove Vocabulary
  Profile C1/C2 (CC BY-SA 4.0). See [src/data/README.md](src/data/README.md).
- Word definitions are fetched at runtime from the
  [Free Dictionary API](https://dictionaryapi.dev) and come from Wiktionary,
  under CC BY-SA 3.0, or from Wiktionary directly, under CC BY-SA 4.0. None are
  stored in this repository.
