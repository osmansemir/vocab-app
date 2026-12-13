# Vocab

A small Android app for building vocabulary. Look up a new word, save it, and
review it later as flashcards that come back just before you'd forget them.

Built with Expo (SDK 58), React Native and TypeScript.

## What it does

- **Search:** type a word to see its pronunciation, definitions grouped by part
  of speech, example sentences and similar words. Tap 🔊 to hear it.
- **Save:** "Save word" keeps the full entry on the phone (AsyncStorage), so saved
  words open without internet. Searching new words needs internet.
- **My words:** every saved word, newest first, with a filter box and when each
  one is next due.
- **Review:** flashcards for the words due today. Try to recall the meaning, tap
  "Show answer", then grade yourself: Again, Hard, Good or Easy. Each button shows
  when the word will come back. "Again" shows the card once more at the end of the
  session and brings it back tomorrow.
- **Daily reminder:** a notification at a time you pick (8:00 PM by default),
  only on days that have words due, saying how many are waiting. Set it from the
  Review tab when you're done: tap the time to pick one, or use − / + to move it
  by 15 minutes. Reminders are planned 30 days ahead and replanned whenever your
  words change, so open the app at least once a month to keep them coming.

## Scheduling

`src/lib/srs.ts` uses SM-2, the algorithm behind Anki and SuperMemo 2:

- A new word is due the day you save it.
- Passing it gives 1 day, then 6 days, then the last gap × the ease factor
  (2.5 to start). "Hard" grows the gap by 1.2× instead; "Easy" by ease × 1.3.
- "Again" resets the streak, brings the word back tomorrow and lowers the ease
  (never below 1.3), so words you keep forgetting come back more often.
- Gaps are capped at 3 years.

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
npm test           # scheduler and dictionary tests (Jest)
npm run typecheck  # TypeScript
```

```
App.tsx                      tabs and stacks (React Navigation)
src/context/WordsContext.tsx saved words, grading, reminder settings
src/lib/dictionary.ts        Free Dictionary API client and parser
src/lib/srs.ts               SM-2 scheduler
src/lib/storage.ts           AsyncStorage persistence
src/lib/reminderPlan.ts      which days get a reminder, and its text
src/lib/notifications.ts     schedules the reminders (expo-notifications)
src/screens/                 Search, WordDetail, Words, Review
```

Definitions come from Wiktionary (CC BY-SA 3.0) through the free
[Free Dictionary API](https://dictionaryapi.dev). It needs no key.
