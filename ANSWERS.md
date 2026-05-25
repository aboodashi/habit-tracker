# ANSWERS.md

## 1. How to run

### Web App
No build step. No dependencies.

```bash
# Option A — double-click index.html directly
# Option B — local dev server
npx serve .
# or
python3 -m http.server 8080
# then open http://localhost:8080
```

Works in Chrome, Firefox, Safari, Edge. Uses `localStorage` for persistence.

### Mobile App (React Native / Expo)

**Requirements:** Node.js 18+, and Expo Go installed on your phone.

```bash
cd habit-tracker-mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** (iOS) or the Camera app (Android).  
Tested on iOS. Uses `AsyncStorage` for persistence.

---

## 2. Stack & design choices

**Web — Vanilla HTML/CSS/JS**  
My background is Flutter. For a web deliverable that must open in a browser with zero setup, vanilla JS is the right call — no build pipeline, no npm install, just open the file. Flutter Web would require either a compiled artifact the reviewer has to trust, or the Flutter SDK installed locally. The tradeoff is manual DOM work, but for a tracker this size the code stays readable.

**Mobile — React Native (Expo)**  
React Native was chosen over Flutter for two reasons: the fellowship manager explicitly recommended it, and it produces a single codebase that works on iOS and Android without platform-specific build configurations. Expo reduces the setup burden further — no Xcode or Android Studio required to run during review.

**Visual decision 1 — Week starts Monday, not Sunday**  
Mon → Sun. Habit tracking aligns to the workweek. Most habits (exercise, reading, journaling) follow a Mon–Fri rhythm, and Saturday–Sunday sitting as a visible block on the right lets you instantly see "did I hold up during the busy part of the week." This affects `weekDates()` in `storage.js`, which anchors the week to `(getDay() + 6) % 7` so Monday = index 0.

**Visual decision 2 — Full-column highlight for today, not just the header**  
The today column gets a background tint applied to every cell in that column — not just the day number header. On a list with 8–12 habits, the highlighted header disappears from peripheral vision when you're reading habit names in the middle of the list. The full vertical stripe keeps "here is now" visible at any scroll position. On web this is a CSS class on each cell; on mobile it's a `backgroundColor` on the `dayCell` View.

---

## 3. Responsive & accessibility

**Web: 360 px phone vs. 1440 px laptop**  
The grid uses CSS custom properties (`--habit-col`, `--day-col`, `--streak-col`) that shrink at two breakpoints (≤ 640 px and ≤ 400 px). On 360 px the habit name truncates with ellipsis, day columns compress to 36 px, and edit/delete buttons are hidden (too small to tap reliably). The grid has `min-width: 500px` with `overflow-x: auto` so it scrolls horizontally on narrow screens rather than breaking. On 1440 px the habit name column expands via `minmax()` and the layout breathes.

**Mobile: adapts to screen width dynamically**  
`DAY_W` is calculated at runtime from `Dimensions.get('window').width` minus the fixed widths of the name column and streak column, divided by 7. This means the grid fills any phone width correctly — no hardcoded values per device.

**Accessibility handled — semantic roles and state**  
On web: every interactive element is a `<button>`, check buttons carry `aria-pressed`, day headers have `aria-label` with full day name and date, the week label uses `aria-live="polite"`, and focus rings use `:focus-visible`. On mobile: `accessibilityRole="checkbox"` and `accessibilityState={{ checked }}` on every check button so VoiceOver announces the correct state.

**Accessibility knowingly skipped — reorder habits**  
There is no drag-to-reorder. Implementing it correctly (keyboard-accessible, with live-region announcements of position changes) would take longer than the assessment window allows and the spec doesn't require it. The workaround is delete and re-add.

---

## 4. AI usage

| Where | Tool | What I asked | What it gave me |
|---|---|---|---|
| Streak calculation edge case | Claude | "Should today count toward the streak if it's unchecked?" | Suggested always counting from today |
| Week grid layout on mobile | Claude | "How do I fit 7 columns + name + streak on a 390px screen?" | Gave fixed pixel values per column |
| AsyncStorage persistence pattern | Claude | "How do I persist state with AsyncStorage in React Native?" | Gave a load/save pattern with try/catch |
| Empty state copy | Claude | "Write microcopy for an empty habit tracker" | Gave "No habits yet. Start building your streak." |
| `KeyboardAvoidingView` behavior | Claude | "Why does the keyboard cover the input on iOS?" | Suggested `behavior="padding"` for iOS |

**One thing I changed — streak logic:**  
The AI's first answer counted today always, meaning at 8 AM if you hadn't checked yet, your 14-day streak would show 0. I changed the logic to: *if today is unchecked, count from yesterday; if today is checked, include it.* This keeps the streak alive until the day ends, which matches how users think — "I haven't broken it yet." The fix lives in `calcStreak()` in `storage.js`.

**One thing I changed — mobile column widths:**  
The AI gave me fixed pixel values (`DAY_W = 40`) for the day columns. On an iPhone SE this clipped the streak column off-screen. I replaced it with a dynamic calculation: `Math.floor((SCREEN_W - 32 - 100 - 64) / 7)` so the columns always fill the available width regardless of device size.

---

## 5. Honest gap

**Rename UX on mobile is a shortcut, not a solution.**  
Long-pressing a habit name triggers `Alert.prompt` — which only works on iOS. On Android it silently does nothing. The right solution is a proper bottom sheet modal with a `TextInput`, a Save button, and a Cancel button — visible, cross-platform, and accessible. I used `Alert.prompt` because it's three lines of code and works for the iOS demo, but it's not shippable. With another day I'd build a `RenameModal` component using `Modal` from React Native, position it above the keyboard with `KeyboardAvoidingView`, and add `accessibilityViewIsModal={true}` so VoiceOver traps focus inside it correctly.
