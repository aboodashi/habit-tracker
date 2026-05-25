# Streaks — Habit Tracker

A habit tracker built as part of a fellowship assessment. Two versions of the same product: a web app and a React Native mobile app, sharing the same design language and data logic.

---

## Web App

Pure HTML/CSS/JS — no build step, no dependencies.

```bash
# open directly
open web/index.html

# or serve locally
npx serve web/
```

Persists via `localStorage`.

## Mobile App (React Native / Expo)

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your phone. Persists via `AsyncStorage`.

---

## Features

- Add, rename, and delete habits
- Weekly grid with toggleable checkmarks
- Today's column highlighted at a glance
- Streak counter per habit (streak stays alive until end of day)
- Week navigation — previous, next, back to today
- History preserved across weeks and page reloads
- Empty state with clear call to action
- Summary bar: completion %, best streak, total checks

---

## Screenshots

| Web | Mobile |
|-----|--------|
| ![Web](screenshots/web.png) | ![Mobile](screenshots/mobile.png) |

---

## Project structure

```
habit-tracker/
├── ANSWERS.md          # Design decisions and tradeoffs
├── web/
│   └── index.html      # Complete web app, single file
└── mobile/
    ├── App.js
    └── src/
        ├── HabitTracker.js   # Main screen and all components
        └── storage.js        # Persistence, streak logic, date utils
```

---

## Design decisions

Full reasoning in [`ANSWERS.md`](./ANSWERS.md). Short version:

- **Week starts Monday** — aligns to workweek rhythm, weekend sits visibly on the right
- **Streak counts from yesterday if today is unchecked** — doesn't punish you at 8 AM for not having done your habit yet
- **Full column highlight for today** — a tinted header alone disappears when the list is long; the full vertical stripe keeps your anchor visible

---

## Stack

| | Web | Mobile |
|---|---|---|
| Framework | Vanilla JS | React Native (Expo) |
| Persistence | localStorage | AsyncStorage |
| Styling | CSS custom properties | StyleSheet |
| Build | None | Expo Go |
