import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'streaks_v1';

export async function loadState() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : { habits: [], checks: {} };
  } catch {
    return { habits: [], checks: {} };
  }
}

export async function saveState(state) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function dateKey(d) {
  return d.toISOString().slice(0, 10);
}

export function todayKey() {
  return dateKey(new Date());
}

/** Monday of the week + offset */
export function weekDates(offset = 0) {
  const today = new Date();
  const dow = (today.getDay() + 6) % 7;
  const mon = new Date(today);
  mon.setDate(today.getDate() - dow + offset * 7);
  mon.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

export function calcStreak(habitId, checks) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayChecked = !!checks[habitId + '_' + dateKey(today)];
  let cursor = new Date(today);
  if (!todayChecked) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (true) {
    const key = habitId + '_' + dateKey(cursor);
    if (checks[key]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else break;
  }
  return streak;
}