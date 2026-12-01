// Local-first persistence (localStorage). Everything the patient app
// needs works offline after the first load. The `sessions` array is the
// future sync queue: records carry synced:false until Phase 2 uploads
// them to the backend, so nothing is lost if the tablet is offline
// for days. Photos are stored as data URLs with a 500 KB guard.
import type { AppState, Domain, DomainSkill, FamilyPerson, Reminder } from './types';
import { INITIAL_THETA } from './adaptive';

export const STORAGE_KEY = 'sih26003-patient-v1';
export const MAX_PHOTO_BYTES = 500 * 1024;

function emptySkill(): DomainSkill {
  return { theta: INITIAL_THETA, history: [] };
}

function defaultFamily(): FamilyPerson[] {
  return [
    { id: 'p-aita', name: 'Aita', relation: 'Grandmother', emoji: '👵', photoDataUrl: null },
    { id: 'p-koka', name: 'Koka', relation: 'Grandfather', emoji: '👴', photoDataUrl: null },
    { id: 'p-maa', name: 'Maa', relation: 'Mother', emoji: '👩', photoDataUrl: null },
    { id: 'p-deuta', name: 'Deuta', relation: 'Father', emoji: '👨', photoDataUrl: null },
    { id: 'p-boni', name: 'Boni', relation: 'Sister', emoji: '👧', photoDataUrl: null },
    { id: 'p-bhai', name: 'Bhai', relation: 'Brother', emoji: '👦', photoDataUrl: null },
  ];
}

function defaultReminders(): Reminder[] {
  return [
    { id: 'r1', text: 'Blood pressure tablet', time: '08:00', category: 'medicine', doneToday: null },
    { id: 'r2', text: 'Drink a glass of water', time: '10:00', category: 'hydration', doneToday: null },
    { id: 'r3', text: 'Morning walk in the garden', time: '07:00', category: 'activity', doneToday: null },
    { id: 'r4', text: 'Lunch with family', time: '13:00', category: 'activity', doneToday: null },
    { id: 'r5', text: 'Evening medicine', time: '20:00', category: 'medicine', doneToday: null },
    { id: 'r6', text: 'Doctor appointment — call the clinic', time: '17:00', category: 'appointment', doneToday: null },
  ];
}

export function defaultState(): AppState {
  return {
    patientId: 'patient-demo-001',
    patientName: '',
    lang: 'en',
    skills: {
      memory: emptySkill(),
      attention: emptySkill(),
      routine: emptySkill(),
      pattern: emptySkill(),
      language: emptySkill(),
      orientation: emptySkill(),
    },
    sessions: [],
    reminders: defaultReminders(),
    family: defaultFamily(),
    settings: { textSize: 'medium', highContrast: false },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      skills: { ...base.skills, ...(parsed.skills ?? {}) },
      sessions: parsed.sessions ?? [],
      reminders: parsed.reminders ?? base.reminders,
      family: parsed.family ?? base.family,
      // Older saved states (v1.0) have no settings / new domains:
      // fill them from defaults so the app never crashes on old data.
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // localStorage full (e.g. too many photos) — keep the app working;
    // the in-memory state still works for this session.
  }
}

export function todayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

/** Reminders due within the last 30 min and not yet ticked today. */
export function dueReminders(state: AppState, now = new Date()): Reminder[] {
  const today = todayKey(now);
  const mins = now.getHours() * 60 + now.getMinutes();
  return state.reminders.filter((r) => {
    if (r.doneToday === today) return false;
    const [h, m] = r.time.split(':').map(Number);
    const t = h * 60 + m;
    return t <= mins && mins - t <= 30;
  });
}

export function domainSkill(state: AppState, domain: Domain): DomainSkill {
  return state.skills[domain];
}

/**
 * Data-sufficiency rule (idea borrowed from Cogni-Care's rule-based
 * analysis engine, cited in the novelty plan): a trend is only claimed
 * once the patient has played on at least 3 different days. One good
 * or bad day must never become a "trend".
 * MIN_ACTIVE_DAYS_FOR_TREND = 3.
 */
export const MIN_ACTIVE_DAYS_FOR_TREND = 3;

export function activeDays(state: AppState): number {
  const days = new Set(state.sessions.map((s) => s.createdAt.slice(0, 10)));
  return days.size;
}

/** True once the patient has enough days of play to show a trend. */
export function hasEnoughDaysForTrend(state: AppState): boolean {
  return activeDays(state) >= MIN_ACTIVE_DAYS_FOR_TREND;
}
