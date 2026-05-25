import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  FlatList, StyleSheet, Dimensions, Platform, KeyboardAvoidingView,
  Animated, Alert, Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadState, saveState, uid, dateKey, todayKey, weekDates, calcStreak } from './storage';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const C = {
  bg:       '#0f0e0c',
  surface:  '#1a1915',
  surface2: '#242320',
  border:   '#2e2d29',
  muted:    '#5a5850',
  text:     '#e8e4d8',
  textDim:  '#8a8678',
  accent:   '#d4a847',
  accentHi: '#f0c84a',
  green:    '#4caf82',
  greenDim: '#1e3d2e',
  todayCol: '#1f1c10',
  danger:   '#c0544a',
};

function getColumns() {
  const w = Dimensions.get('window').width;
  const NAME_W   = 90;
  const STREAK_W = 60;
  const PADDING  = 32;
  const dayW = Math.floor((w - PADDING - NAME_W - STREAK_W) / 7);
  return { NAME_W, STREAK_W, DAY_W: Math.max(dayW, 30) };
}

function streakIcon(n) {
  if (n >= 14) return '🔥';
  if (n >= 7)  return '⚡';
  if (n >= 3)  return '✦';
  return '';
}
function streakColor(n) {
  if (n === 0) return C.muted;
  if (n < 4)   return C.accent;
  if (n < 10)  return C.accentHi;
  return C.green;
}

// ── Rename Modal (cross-platform) ─────────────────────────────────────────
function RenameModal({ visible, habit, onSave, onCancel }) {
  const [value, setValue] = useState('');
  useEffect(() => { if (visible) setValue(habit?.name ?? ''); }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={ms.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={ms.sheet}>
            <Text style={ms.title}>Rename habit</Text>
            <TextInput
              style={ms.input}
              value={value}
              onChangeText={setValue}
              autoFocus
              maxLength={60}
              placeholderTextColor={C.muted}
              selectionColor={C.accent}
              returnKeyType="done"
              onSubmitEditing={() => value.trim() && onSave(value.trim())}
            />
            <View style={ms.row}>
              <TouchableOpacity style={ms.btnCancel} onPress={onCancel}>
                <Text style={ms.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[ms.btnSave, !value.trim() && ms.btnDisabled]}
                onPress={() => value.trim() && onSave(value.trim())}
                disabled={!value.trim()}
              >
                <Text style={ms.btnSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const ms = StyleSheet.create({
  overlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet:        { backgroundColor: C.surface2, borderRadius: 16, padding: 24, width: '100%', gap: 16,
                  borderWidth: 1, borderColor: C.border },
  title:        { color: C.text, fontSize: 16, fontWeight: '600' },
  input:        { backgroundColor: C.surface, borderWidth: 1, borderColor: C.accent, borderRadius: 10,
                  color: C.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 10 },
  row:          { flexDirection: 'row', gap: 10 },
  btnCancel:    { flex: 1, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: C.border,
                  alignItems: 'center' },
  btnCancelText:{ color: C.textDim, fontSize: 14 },
  btnSave:      { flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: C.accent, alignItems: 'center' },
  btnDisabled:  { opacity: 0.4 },
  btnSaveText:  { color: '#0f0e0c', fontSize: 14, fontWeight: '600' },
});

// ── CheckButton ───────────────────────────────────────────────────────────
function CheckButton({ checked, onPress, isToday, isFuture, size }) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePress() {
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.35, duration: 90,  useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,    duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  }

  return (
    <TouchableOpacity onPress={handlePress} disabled={isFuture} activeOpacity={0.7}
      accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <Animated.View style={[
        s.checkBtn,
        { width: size, height: size, borderRadius: size * 0.28 },
        checked   && s.checkBtnChecked,
        isToday   && !checked && s.checkBtnToday,
        isFuture  && s.checkBtnFuture,
        { transform: [{ scale }] },
      ]}>
        {checked && <Text style={[s.checkMark, { fontSize: size * 0.52 }]}>✓</Text>}
      </Animated.View>
    </TouchableOpacity>
  );
}

// ── HabitRow ──────────────────────────────────────────────────────────────
function HabitRow({ habit, checks, dates, today, onToggle, onRename }) {
  const { NAME_W, STREAK_W, DAY_W } = getColumns();
  const streak = calcStreak(habit.id, checks);
  const btnSize = Math.min(DAY_W - 6, 30);

  return (
    <View style={s.habitRow}>
      <TouchableOpacity style={[s.nameCell, { width: NAME_W }]}
        onLongPress={() => onRename(habit)} activeOpacity={0.7}
        accessibilityLabel={`${habit.name}, long press to rename`}>
        <Text style={s.habitName} numberOfLines={2}>{habit.name}</Text>
      </TouchableOpacity>

      {dates.map((d) => {
        const dk       = dateKey(d);
        const isToday  = dk === today;
        const isFuture = dk > today;
        const checked  = !!checks[habit.id + '_' + dk];
        return (
          <View key={dk} style={[s.dayCell, { width: DAY_W }, isToday && s.dayCellToday]}>
            <CheckButton
              checked={checked} isToday={isToday} isFuture={isFuture}
              size={btnSize} onPress={() => onToggle(habit.id, dk)}
            />
          </View>
        );
      })}

      <View style={[s.streakCell, { width: STREAK_W }]}>
        {streak > 0 && <Text style={[s.streakIcon, { color: streakColor(streak) }]}>{streakIcon(streak)}</Text>}
        <Text style={[s.streakNum, { color: streakColor(streak) }]}>
          {streak > 0 ? `${streak}d` : '—'}
        </Text>
      </View>
    </View>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────
function EmptyState({ onAdd }) {
  return (
    <View style={s.emptyWrap}>
      <Text style={s.emptyGlyph}>◻</Text>
      <Text style={s.emptyTitle}>No habits yet</Text>
      <Text style={s.emptySub}>Build your first streak.{'\n'}Type a habit above and tap Add.</Text>
      <TouchableOpacity style={s.emptyCta} onPress={onAdd}>
        <Text style={s.emptyCtaText}>+ Add your first habit</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Summary Bar ───────────────────────────────────────────────────────────
function SummaryBar({ habits, checks, weekOffset }) {
  if (habits.length === 0) return null;
  const dates     = weekDates(weekOffset);
  const today     = todayKey();
  const pastDates = dates.filter(d => dateKey(d) <= today);
  let totalChecks = 0;
  habits.forEach(h => pastDates.forEach(d => { if (checks[h.id + '_' + dateKey(d)]) totalChecks++; }));
  const possible  = habits.length * pastDates.length;
  const pct       = possible ? Math.round(totalChecks / possible * 100) : 0;
  const topStreak = Math.max(...habits.map(h => calcStreak(h.id, checks)), 0);

  const stats = [
    { val: habits.length,  lbl: 'Habits' },
    { val: totalChecks,    lbl: 'Checks' },
    { val: `${pct}%`,      lbl: 'Done' },
    { val: `${topStreak}d`,lbl: 'Best streak' },
  ];

  return (
    <View style={s.summaryBar}>
      {stats.map(({ val, lbl }) => (
        <View key={lbl} style={s.stat}>
          <Text style={s.statVal}>{val}</Text>
          <Text style={s.statLbl}>{lbl}</Text>
        </View>
      ))}
    </View>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────
export default function HabitTracker() {
  const insets   = useSafeAreaInsets();
  const inputRef = useRef(null);

  const [habits,      setHabits]      = useState([]);
  const [checks,      setChecks]      = useState({});
  const [weekOffset,  setWeekOffset]  = useState(0);
  const [input,       setInput]       = useState('');
  const [loading,     setLoading]     = useState(true);
  const [renameTarget,setRenameTarget]= useState(null);

  useEffect(() => {
    loadState().then(s => { setHabits(s.habits); setChecks(s.checks); setLoading(false); });
  }, []);

  const persist = useCallback((h, c) => saveState({ habits: h, checks: c }), []);

  const dates    = weekDates(weekOffset);
  const today    = todayKey();
  const { NAME_W, STREAK_W, DAY_W } = getColumns();

  // Week label
  const mon = dates[0], sun = dates[6];
  const weekLabel = mon.getMonth() === sun.getMonth()
    ? mon.toLocaleString('en', { month: 'short', year: 'numeric' })
    : `${mon.toLocaleString('en',{month:'short'})} – ${sun.toLocaleString('en',{month:'short',year:'numeric'})}`;

  function addHabit() {
    const name = input.trim();
    if (!name) return;
    const newHabits = [...habits, { id: uid(), name }];
    setHabits(newHabits);
    setInput('');
    persist(newHabits, checks);
  }

  function deleteHabit(id) {
    Alert.alert('Delete habit', 'This will remove all its history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
          const newHabits = habits.filter(h => h.id !== id);
          const newChecks = { ...checks };
          Object.keys(newChecks).forEach(k => { if (k.startsWith(id + '_')) delete newChecks[k]; });
          setHabits(newHabits);
          setChecks(newChecks);
          persist(newHabits, newChecks);
      }},
    ]);
  }

  function toggleCheck(habitId, dk) {
    const key = habitId + '_' + dk;
    const newChecks = { ...checks };
    if (newChecks[key]) delete newChecks[key]; else newChecks[key] = true;
    setChecks(newChecks);
    persist(habits, newChecks);
  }

  function goWeek(dir) {
    const next    = weekOffset + dir;
    const nextMon = weekDates(next)[0];
    const now     = new Date(); now.setHours(0,0,0,0);
    if (dir > 0 && nextMon > now) return;
    setWeekOffset(next);
  }

  if (loading) return (
    <View style={[s.container, { justifyContent:'center', alignItems:'center', paddingTop: insets.top }]}>
      <Text style={{ color: C.muted, fontSize: 14 }}>Loading…</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[s.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.logo}>Streaks</Text>
          <Text style={s.logoSub}>habit tracker</Text>
        </View>
        <View style={s.weekNav}>
          <TouchableOpacity style={s.navBtn} onPress={() => goWeek(-1)} accessibilityLabel="Previous week">
            <Text style={s.navBtnText}>‹</Text>
          </TouchableOpacity>
          <Text style={s.weekLabel}>{weekLabel}</Text>
          <TouchableOpacity style={s.navBtn} onPress={() => goWeek(1)} accessibilityLabel="Next week">
            <Text style={s.navBtnText}>›</Text>
          </TouchableOpacity>
          {weekOffset !== 0 && (
            <TouchableOpacity style={s.todayBtn} onPress={() => setWeekOffset(0)}>
              <Text style={s.todayBtnText}>Today</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Add bar */}
      <View style={s.addBar}>
        <TextInput
          ref={inputRef}
          style={s.addInput}
          value={input}
          onChangeText={setInput}
          placeholder="Add a habit…"
          placeholderTextColor={C.muted}
          onSubmitEditing={addHabit}
          returnKeyType="done"
          accessibilityLabel="New habit name"
        />
        <TouchableOpacity
          style={[s.addBtn, !input.trim() && s.addBtnDisabled]}
          onPress={addHabit}
          disabled={!input.trim()}
          accessibilityLabel="Add habit"
        >
          <Text style={s.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Grid header */}
      <View style={s.gridHeader}>
        <View style={{ width: NAME_W }} />
        {dates.map((d, i) => {
          const isToday = dateKey(d) === today;
          return (
            <View key={i} style={[s.ghDay, { width: DAY_W }, isToday && s.ghDayToday]}>
              <Text style={[s.ghDayName, isToday && { color: C.accent }]}>{DAY_NAMES[i]}</Text>
              <View style={isToday ? s.todayPill : null}>
                <Text style={[s.ghDayNum, isToday && s.ghDayNumToday]}>{d.getDate()}</Text>
              </View>
            </View>
          );
        })}
        <View style={[s.ghStreakCell, { width: STREAK_W }]}>
          <Text style={s.ghStreak}>STK</Text>
        </View>
      </View>

      {/* Habit list or empty state */}
      {habits.length === 0 ? (
        <EmptyState onAdd={() => inputRef.current?.focus()} />
      ) : (
        <FlatList
          data={habits}
          keyExtractor={h => h.id}
          renderItem={({ item }) => (
            <HabitRow
              habit={item} checks={checks} dates={dates} today={today}
              onToggle={toggleCheck} onRename={setRenameTarget}
            />
          )}
          ItemSeparatorComponent={() => <View style={s.separator} />}
          contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
        />
      )}

      {/* Summary bar */}
      <View style={[s.summaryWrap, { paddingBottom: insets.bottom + 8 }]}>
        <SummaryBar habits={habits} checks={checks} weekOffset={weekOffset} />
      </View>

      {/* Rename modal */}
      <RenameModal
        visible={!!renameTarget}
        habit={renameTarget}
        onCancel={() => setRenameTarget(null)}
        onSave={(newName) => {
          const newHabits = habits.map(h => h.id === renameTarget.id ? { ...h, name: newName } : h);
          setHabits(newHabits);
          persist(newHabits, checks);
          setRenameTarget(null);
        }}
      />
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: C.bg },

  // Header
  header:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                  paddingHorizontal: 16, paddingVertical: 12,
                  borderBottomWidth: 1, borderBottomColor: C.border },
  logo:         { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
                  fontSize: 20, fontWeight: '700', color: C.accent, lineHeight: 24 },
  logoSub:      { color: C.muted, fontSize: 10, letterSpacing: 0.6, textTransform: 'lowercase' },
  weekNav:      { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navBtn:       { width: 30, height: 30, borderRadius: 8, backgroundColor: C.surface2,
                  borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  navBtnText:   { color: C.textDim, fontSize: 20, lineHeight: 26 },
  weekLabel:    { color: C.textDim, fontSize: 11, letterSpacing: 0.5, textTransform: 'uppercase',
                  minWidth: 95, textAlign: 'center' },
  todayBtn:     { paddingHorizontal: 8, height: 30, borderRadius: 8, backgroundColor: C.surface2,
                  borderWidth: 1, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  todayBtnText: { color: C.accent, fontSize: 11 },

  // Add bar
  addBar:       { flexDirection: 'row', gap: 8, padding: 12,
                  borderBottomWidth: 1, borderBottomColor: C.border },
  addInput:     { flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
                  borderRadius: 10, color: C.text, fontSize: 14,
                  paddingHorizontal: 12, paddingVertical: 9 },
  addBtn:       { backgroundColor: C.accent, borderRadius: 10, paddingHorizontal: 18,
                  justifyContent: 'center', alignItems: 'center' },
  addBtnDisabled:{ opacity: 0.4 },
  addBtnText:   { color: '#0f0e0c', fontWeight: '700', fontSize: 14 },

  // Grid header
  gridHeader:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16,
                  paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border,
                  backgroundColor: C.bg },
  ghDay:        { alignItems: 'center', gap: 3 },
  ghDayToday:   {},
  ghDayName:    { fontSize: 9, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  ghDayNum:     { fontSize: 13, color: C.textDim, fontWeight: '600', lineHeight: 18 },
  ghDayNumToday:{ color: '#0f0e0c' },
  todayPill:    { backgroundColor: C.accent, borderRadius: 12, width: 24, height: 24,
                  alignItems: 'center', justifyContent: 'center' },
  ghStreakCell:  { alignItems: 'center' },
  ghStreak:     { fontSize: 9, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Habit row
  habitRow:     { flexDirection: 'row', alignItems: 'center',
                  paddingHorizontal: 16, paddingVertical: 5, backgroundColor: C.bg },
  nameCell:     { paddingRight: 6, justifyContent: 'center' },
  habitName:    { fontSize: 12, color: C.text, lineHeight: 16 },
  dayCell:      { alignItems: 'center', justifyContent: 'center', paddingVertical: 5 },
  dayCellToday: { backgroundColor: C.todayCol },
  streakCell:   { alignItems: 'center', justifyContent: 'center', gap: 1 },
  streakIcon:   { fontSize: 11 },
  streakNum:    { fontSize: 11, fontWeight: '700' },
  separator:    { height: 1, backgroundColor: C.border, marginHorizontal: 16 },

  // Check button
  checkBtn:       { borderWidth: 2, borderColor: C.border,
                    alignItems: 'center', justifyContent: 'center' },
  checkBtnChecked:{ borderColor: C.green, backgroundColor: C.greenDim },
  checkBtnToday:  { borderColor: C.muted },
  checkBtnFuture: { opacity: 0.25 },
  checkMark:      { color: C.green, fontWeight: 'bold', lineHeight: undefined },

  // Summary
  summaryWrap:  { borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.surface },
  summaryBar:   { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 10, gap: 0 },
  stat:         { flex: 1, alignItems: 'center', gap: 2 },
  statVal:      { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
                  fontSize: 18, fontWeight: '700', color: C.accent, lineHeight: 22 },
  statLbl:      { fontSize: 9, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Empty
  emptyWrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  emptyGlyph:   { fontSize: 48, opacity: 0.2, color: C.text },
  emptyTitle:   { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
                  fontSize: 20, fontWeight: '700', color: C.textDim },
  emptySub:     { fontSize: 13, color: C.muted, textAlign: 'center', lineHeight: 20 },
  emptyCta:     { marginTop: 8, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10,
                  borderWidth: 1, borderColor: C.border },
  emptyCtaText: { color: C.textDim, fontSize: 13 },
});