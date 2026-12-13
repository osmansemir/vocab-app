# Settings Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a ⚙ Settings tab controlling reminders (up to 3 a day), review pace, session size, pronunciation and a schedule reset, with richer reminder notifications that open the review.

**Architecture:** Pure logic (settings parsing/migration, paced SM-2, reminder planning and copy) lives in `src/lib/` with Jest tests. `WordsContext` owns one `Settings` object, persists it, and reschedules notifications. Screens read settings from the context.

**Tech Stack:** Expo SDK 58, React Native 0.88, TypeScript, React Navigation 7, expo-notifications, @react-native-community/datetimepicker, AsyncStorage, Jest (jest-expo).

**Spec:** `docs/superpowers/specs/2026-12-14-settings-page-design.md`

## Global Constraints

- At most 3 reminder times; kept sorted; no duplicate times.
- Defaults: one reminder at 8:00 PM, max cards Off (`null`), pace `normal`, pronunciation `en-US`.
- Pace factors: relaxed 1.25, normal 1, intensive 0.8. "Again" is always 1 day. Interval cap stays 3 years.
- Storage key `vocab.settings.v1`; migrate legacy `vocab.reminder.v1` once.
- Reminder days ahead: 30 on Android; `floor(60 / reminderCount)` elsewhere (capped at 30).
- Notification title `📚 N words to review` / `📚 1 word to review`; body `Starting with “<word>” · about M min`, M = `max(1, ceil(count × 20 / 60))`, count capped by max cards.
- Settings stay on the phone; no new dependencies.
- Before each commit: `npm run typecheck` and `npm test` pass; check `git diff --staged`. Tasks 1–3 only add code; Task 4 switches over and deletes the old reminder code.

## Review Focus

1. **Corrupt or partial stored settings** (bad JSON, wrong types, 5 reminder times, duplicate times) → each bad field falls back to its default; times are deduped, sorted, cut to 3. Test in Task 1.
2. **Legacy reminder turned off** → migrates to no reminder times, not the 8 PM default. Test in Task 1.
3. **Two reminders, the first already past today** → only the later one is planned today. Test in Task 3.
4. **More words due than max cards** → notification count and time use the cap; the session shows only the first N. Tests in Tasks 3 and 4.
5. **Pace at the edges** → intensive still moves a passed card ≥ 1 day past the last gap; relaxed never exceeds 3 years. Test in Task 2.

---

### Task 1: Settings model, validation and storage

**Files:**
- Create: `src/lib/settings.ts`, `src/lib/settings.test.ts`
- Modify: `src/lib/storage.ts`

**Interfaces:**
- Produces (in `settings.ts`):
  - `type ReminderTime = { hour: number; minute: number }`
  - `type Pace = 'relaxed' | 'normal' | 'intensive'`
  - `type Pronunciation = 'en-US' | 'en-GB'`
  - `type Settings = { reminderTimes: ReminderTime[]; maxCardsPerSession: number | null; pace: Pace; pronunciation: Pronunciation }`
  - `const MAX_REMINDERS = 3`, `const MAX_CARDS_OPTIONS = [null, 10, 20, 50] as const`, `const DEFAULT_SETTINGS: Settings`
  - `parseSettings(raw: unknown): Settings` — field-by-field validation
  - `migrateLegacyReminder(raw: unknown): Settings` — from `{ enabled, hour, minute }`
  - `normalizeTimes(times: ReminderTime[]): ReminderTime[]` — dedupe, sort, cut to 3
  - `nextFreeTime(times: ReminderTime[]): ReminderTime | null` — 20:00 if free, else first free whole hour from 0:00; `null` at 3
- Produces (in `storage.ts`): `loadSettings(): Promise<Settings>` (new key, else legacy migration, else defaults), `saveSettings(s: Settings): Promise<void>`. The old reminder functions stay until Task 4.

- [ ] **Step 1: Write failing tests in `settings.test.ts`**
  - `parseSettings(undefined)` and `parseSettings('junk')` equal `DEFAULT_SETTINGS`.
  - `parseSettings({ pace: 'fast', pronunciation: 'en-GB', maxCardsPerSession: 7 })` → pace `normal`, pronunciation `en-GB`, max `null`.
  - `parseSettings({ reminderTimes: [{hour:20,minute:0},{hour:8,minute:0},{hour:8,minute:0},{hour:25,minute:0},{hour:9,minute:15},{hour:7,minute:0}] })` → `[{7,0},{8,0},{9,15}]`.
  - `migrateLegacyReminder({ enabled: true, hour: 7, minute: 30 }).reminderTimes` → `[{hour:7,minute:30}]`; `{ enabled: false, ... }` → `[]`; other fields default.
  - `nextFreeTime([])` → `{20,0}`; `nextFreeTime([{20,0}])` → `{0,0}`; `nextFreeTime` of 3 times → `null`.
- [ ] **Step 2: Run** `npx jest src/lib/settings.test.ts` — expect FAIL (module not found).
- [ ] **Step 3: Implement `settings.ts` and the storage functions.** Valid hour 0–23, minute 0–59, integers.
- [ ] **Step 4: Run** `npx jest src/lib/settings.test.ts` — expect PASS.
- [ ] **Step 5: Commit** `Add settings model with validation and legacy migration`.

### Task 2: Pace in the scheduler

**Files:**
- Modify: `src/lib/srs.ts`, `src/lib/srs.test.ts`

**Interfaces:**
- Consumes: `Pace` from Task 1.
- Produces: `PACE_FACTOR: Record<Pace, number>`; `previewInterval(state: SrsState, grade: Grade, pace: Pace = 'normal'): number`; `review(state: SrsState, grade: Grade, now: Date, pace: Pace = 'normal'): SrsState`; `dueWords<T extends Pick<SavedWord, 'srs' | 'savedAt'>>(words: T[], now: Date): T[]`.

- [ ] **Step 1: Write failing tests** in `srs.test.ts`:
  - Existing tests unchanged (normal pace = today's numbers).
  - First pass "good": relaxed 1, intensive 1. Second pass "good": relaxed 8 (`round(6×1.25)`), intensive 5 (`round(6×0.8)`).
  - "again" is 1 for every pace.
  - Intensive from the third pass: interval ≥ last gap + 1 (state `{repetitions: 3, intervalDays: 2, ease: 1.3}`, "hard" → 3).
  - Relaxed "easy" from `{repetitions: 5, intervalDays: 1000, ease: 2.5}` → 1095.
  - `review(..., 'relaxed').intervalDays === previewInterval(..., 'relaxed')`.
- [ ] **Step 2: Run** `npx jest src/lib/srs.test.ts` — expect FAIL on the paced cases.
- [ ] **Step 3: Implement.** Apply the factor to the unpaced interval, round, `max(1, …)`, then the existing "≥ base + 1" rule (from the third pass) and the 3-year cap.
- [ ] **Step 4: Run** `npx jest src/lib/srs.test.ts` — expect PASS.
- [ ] **Step 5: Commit** `Add review pace to the scheduler`.

### Task 3: Multi-reminder planning and notification copy

**Files:**
- Modify: `src/lib/reminderPlan.ts`, `src/lib/reminderPlan.test.ts`, `src/lib/notifications.ts`

**Interfaces:**
- Consumes: `Settings`, `ReminderTime` (Task 1), `dueWords` (Task 2).
- Produces:
  - `type PlannedNotification = { date: Date; dueCount: number; firstWord: string }`
  - `planNotifications(words: Pick<SavedWord, 'srs' | 'savedAt' | 'word'>[], settings: Pick<Settings, 'reminderTimes' | 'maxCardsPerSession'>, now: Date, daysAhead: number): PlannedNotification[]` — `dueCount` capped by max cards; `firstWord` = first of `dueWords` on that day; sorted by date.
  - `reminderDaysAhead(platform: string, reminderCount: number): number`
  - `notificationTitle(count: number): string`, `notificationBody(firstWord: string, count: number): string`
  - `applyReminders(settings: Settings, words: SavedWord[], opts?: { askIfNeeded?: boolean }): Promise<boolean>` in `notifications.ts`, added next to the old `applyReminder` and sharing its serialized queue. Notifications carry `data: { screen: 'Review' }`. With no times: cancel all and return `true`.
  - The old `planReminders`, `reminderBody` and `applyReminder` stay until Task 4; keep `formatTime`.

- [ ] **Step 1: Add a `planNotifications` block to `reminderPlan.test.ts`** with the existing cases adapted to `reminderTimes`, plus:
  - Times 8:00 and 20:00, now 2027-01-01 09:00, word due 2027-01-01, `daysAhead` 2 → dates `[Jan 1 20:00, Jan 2 08:00, Jan 2 20:00]`.
  - `reminderTimes: []` → `[]`.
  - 30 words due, `maxCardsPerSession: 20` → `dueCount` 20.
  - `firstWord` is the most overdue word (dueDates `2027-01-01` "beta", `2026-12-20` "alpha" → `"alpha"`).
  - `reminderDaysAhead('android', 3)` → 30; `('ios', 2)` → 30; `('ios', 3)` → 20; `('ios', 0)` → 30.
  - `notificationTitle(1)` → `📚 1 word to review`; `notificationTitle(5)` → `📚 5 words to review`.
  - `notificationBody('ephemeral', 5)` → `Starting with “ephemeral” · about 2 min`; `notificationBody('x', 1)` → `… · about 1 min`.
- [ ] **Step 2: Run** `npx jest src/lib/reminderPlan.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** the new plan functions, then `applyReminders` (keep the serialized queue; use `reminderDaysAhead(Platform.OS, n)`).
- [ ] **Step 4: Run** `npx jest src/lib/reminderPlan.test.ts` — expect PASS.
- [ ] **Step 5: Commit** `Plan several reminders a day with word count and first word`.

### Task 4: Context, Review screen and pronunciation

**Files:**
- Modify: `src/context/WordsContext.tsx`, `src/screens/ReviewScreen.tsx`, `src/screens/WordDetailScreen.tsx`, `src/navigation.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces (context value; `reminder`/`setReminder` removed):
  - `settings: Settings`
  - `updateSettings(patch: Partial<Settings>): Promise<boolean>` — merges, normalizes times, saves, reschedules with `askIfNeeded: true` when `reminderTimes` changed; returns `applyReminders`' result (true otherwise)
  - `resetSchedule(): void` — every word gets `newSrsState(now)`
  - `gradeWord` uses `settings.pace`
- `TabParamList.Review` becomes `{ startAt?: number } | undefined`; add `Settings: undefined`.
- New pure helper in `srs.ts`: `sessionQueue(words: SavedWord[], now: Date, max: number | null): string[]` — ids of `dueWords`, first `max`.

- [ ] **Step 1: Write failing test** in `srs.test.ts`: `sessionQueue` of 5 due words with `max` 3 → the first 3 ids in due order; `max` `null` → all 5.
- [ ] **Step 2: Run** `npx jest src/lib/srs.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `sessionQueue`, the context changes (load with `loadSettings`, reschedule with `applyReminders`), and the screens: ReviewScreen builds its queue with `sessionQueue`, starts a new session when `route.params.startAt` changes, shows paced intervals on the grade buttons, and drops the reminder box (keep the caught-up text); both 🔊 buttons use `settings.pronunciation`. Launch reschedule keeps `askIfNeeded: true` on the first run only, as now. Then delete what nothing uses any more: `ReminderSettings` (types.ts), `loadReminder`/`saveReminder`/`DEFAULT_REMINDER` (storage.ts; keep the legacy key constant for migration), old `planReminders`/`reminderBody`/`REMINDER_DAYS_AHEAD` and their tests, and `applyReminder`.
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expect all PASS, no type errors.
- [ ] **Step 5: Commit** `Use settings for pace, session size and pronunciation`.

### Task 5: Settings tab and notification tap

**Files:**
- Create: `src/screens/SettingsScreen.tsx`
- Modify: `App.tsx`, `README.md`

**Interfaces:**
- Consumes: `settings`, `updateSettings`, `resetSchedule` (Task 4); `MAX_REMINDERS`, `MAX_CARDS_OPTIONS`, `nextFreeTime` (Task 1); `formatTime` (Task 3).

- [ ] **Step 1: Build `SettingsScreen`** with the three sections from the spec. Reminder rows: tap time → `DateTimePickerAndroid.open` (Android only), ✕ removes; "+ Add reminder" uses `nextFreeTime`, hidden at 3. If `updateSettings` returns false after adding a time, show the existing "Notifications are off" alert. Segmented choices for max cards (`Off · 10 · 20 · 50`), pace, pronunciation. Reset → `Alert.alert` with Cancel / "Reset" (destructive), message `Every word will start over and be due today.`
- [ ] **Step 2: Wire `App.tsx`:** fourth tab `Settings` with icon `⚙`; a `navigationRef`; `Notifications.useLastNotificationResponse()` — when its `data.screen === 'Review'`, navigate to `Review` with `{ startAt: Date.now() }` (once per response id).
- [ ] **Step 3: Update `README.md`:** Daily reminder → reminders section (up to 3, nudge behaviour, notification text, tap opens Review); add Settings to "What it does"; add `SettingsScreen` and `settings.ts` to the file list.
- [ ] **Step 4: Verify** `npm test && npm run typecheck` pass, then on the phone in Expo Go: add/remove/edit reminders, change pace (grade buttons change), set max 10, switch to UK voice, reset schedule (confirm prompt), and tap a test notification → Review starts.
- [ ] **Step 5: Commit** `Add settings tab and open review from notifications`.
