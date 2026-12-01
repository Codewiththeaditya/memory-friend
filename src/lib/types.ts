// ---------------------------------------------------------------------------
// Types shared by the patient app.
// Data model is designed so sessions can sync to the backend later:
// every SessionRecord carries patientId, a stable id, createdAt and
// synced:false. The caregiver dashboard / API (Phase 2) will upload
// records with synced:false and mark them synced on success.
// ---------------------------------------------------------------------------

export type Lang = 'en' | 'hi' | 'as';

export type Domain =
  | 'memory' // Memory Match + Family Photo Recall
  | 'attention' // Sequence Recall
  | 'routine' // Daily Routine Recall
  | 'pattern' // Pattern & Object Recognition
  | 'language' // Story Recall (v1.1)
  | 'orientation'; // Orientation game (v1.1) — real date/time questions

export interface SessionRecord {
  id: string;
  patientId: string;
  game: string;
  domain: Domain;
  accuracy: number; // 0..1
  attempts: number; // total attempts / taps made
  correct: number;
  meanResponseMs: number;
  difficulty: number; // difficulty rating the session was played at
  thetaBefore: number;
  thetaAfter: number;
  levelBefore: number;
  levelAfter: number;
  createdAt: string; // ISO timestamp
  synced: boolean; // false until the Phase-2 backend confirms upload
}

export interface DomainSkill {
  theta: number; // latent skill estimate, ~600..1600, starts at 1000
  history: { theta: number; accuracy: number; createdAt: string }[];
}

export type ReminderCategory =
  | 'medicine'
  | 'hydration'
  | 'activity'
  | 'appointment';

export interface Reminder {
  id: string;
  text: string;
  time: string; // "HH:MM"
  category: ReminderCategory;
  doneToday: string | null; // date "YYYY-MM-DD" when ticked, else null
}

export interface FamilyPerson {
  id: string;
  name: string;
  relation: string;
  emoji: string; // built-in placeholder face
  photoDataUrl: string | null; // uploaded photo, data URL, size-guarded
}

export interface AppState {
  patientId: string;
  patientName: string;
  lang: Lang;
  skills: Record<Domain, DomainSkill>;
  sessions: SessionRecord[];
  reminders: Reminder[];
  family: FamilyPerson[];
  /** v1.1 — elderly accessibility settings, persisted in localStorage. */
  settings: { textSize: 'small' | 'medium' | 'large'; highContrast: boolean };
}
