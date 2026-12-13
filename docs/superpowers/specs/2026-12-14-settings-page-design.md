# Settings page — design

## Intent

Give the app one place to control how it behaves, mainly the review schedule
and the reminders, instead of values fixed in code. Today the only setting is a
single reminder (on/off and time), hidden at the bottom of the Review tab and
only visible once a review is finished.

## Goals

- A Settings tab with all user settings in one place.
- Up to 3 reminders a day, each a nudge that only fires when words are due.
- Notifications that say how many words are waiting, name the first one, and
  open the review when tapped.
- Control over review pace and session size, in plain terms.

## Non-goals

- Exposing raw SM-2 numbers (ease factor, first steps, interval cap).
- Splitting one day's review across reminders: each reminder offers whatever
  is still due, not a share of it.
- Syncing settings between devices. Settings stay on the phone like the words.

## Anti-goals

- A changed setting silently rewriting dates already set on saved words
  (only "Reset schedule" does that, and only after you confirm).
- Reminders that fire when nothing is due.

## Approaches considered

1. **Settings tab (chosen).** A fourth tab, ⚙ Settings. Always one tap away,
   and room to grow.
2. **Gear icon in the Review header opening a Settings screen.** Keeps three
   tabs, but hides settings that aren't about reviewing (pronunciation).
3. **Keep settings inline on the Review tab.** No new screen, but it is only
   reachable once you are caught up, which is today's problem.

## The page

```
Reminders
  8:00 AM                     ✕
  8:00 PM                     ✕
  + Add reminder              (hidden at 3)
Review
  Max cards per session       Off · 10 · 20 · 50
  Pace                        Relaxed · Normal · Intensive
Other
  Pronunciation               US · UK
  Reset schedule for all words…
```

- Reminders are on when the list has at least one time. Removing the last one
  turns them off; "+ Add reminder" turns them back on. Tapping a time opens the
  Android time picker. New reminders default to 8:00 PM, or the first whole
  hour not taken. The same time can't be added twice; the list is kept sorted.
- The reminder box is removed from the Review tab. Its "all caught up / next
  review" text stays.

## Behaviour

**Reminders.** Planned as today (`planReminders`): for each day ahead and each
reminder time, skip times already past, and schedule a notification only if
words are due that day. Replanned whenever words or settings change. Planned
30 days ahead on Android; on iOS `floor(60 / number of reminders)` days, to stay
under its 64-notification limit.

**Notification text.**
- Title: `📚 5 words to review` (`1 word to review` for one).
- Body: `Starting with “ephemeral” · about 2 min`.
- The count is capped by max cards per session. The first word is the first
  one the review would show on that day (most overdue, then oldest saved). The
  time is `ceil(count × 20 s / 60)` minutes, at least 1.

**Tapping a notification** opens the Review tab and starts a session.

**Max cards per session.** Default Off (today's behaviour). A session takes the
first N due words in the usual order; the rest stay due and come first next
time. "Again" still re-shows a card once at the end of the session.

**Pace.** A multiplier on every passing interval, applied when a word is
graded: Relaxed ×1.25, Normal ×1 (today's behaviour), Intensive ×0.8. The
result is rounded, at least 1 day, still at least one day longer than the last
gap from the third pass on, and still capped at 3 years. "Again" is always
1 day. The grade buttons show the paced interval. Existing due dates are not
changed.

**Pronunciation.** US (`en-US`, default) or UK (`en-GB`) for every 🔊 button.

**Reset schedule.** Asks for confirmation ("Every word will start over and be
due today."), then gives every saved word a fresh schedule due today.

## Storage

One settings object under a new key `vocab.settings.v1`:

```ts
type Settings = {
  reminderTimes: { hour: number; minute: number }[]; // 0–3, sorted
  maxCardsPerSession: number | null;                  // null = Off
  pace: 'relaxed' | 'normal' | 'intensive';
  pronunciation: 'en-US' | 'en-GB';
};
```

Defaults: one reminder at 8:00 PM, Off, Normal, US. On first load, an existing
`vocab.reminder.v1` is migrated: enabled → its one time; disabled → no times.
Stored values are validated on load; anything invalid falls back to its default.

## Left to the builder

- Component structure of the Settings screen, and styling within `theme.ts`.
- How the notification tap reaches the Review screen (navigation ref and a
  route param are the expected route).
