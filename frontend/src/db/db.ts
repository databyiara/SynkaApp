import Dexie, { type Table } from 'dexie';

export interface Deck {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  coverImage?: string;
  categoryId?: string;
  createdAt: number;
}

export type CardStatus = 'Novo' | 'Aprendendo' | 'Em revisão' | 'Difícil' | 'Dominado' | 'new' | 'learning' | 'review' | 'graduated';

export interface ReviewHistoryEntry {
  cardId: string;
  timestamp: number;
  quality: number;
  prevInterval: number;
  newInterval: number;
  nextReviewDate: number;
  timeSpent: number;
}

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  tags: string[];
  status: CardStatus;
  easeFactor: number;
  interval: number;
  nextReviewDate: number; // Para compatibilidade
  dueDate: number; // Novo campo obrigatório
  reviewCount: number;
  lapses: number; // Para compatibilidade
  lapseCount: number; // Novo campo obrigatório
  lastReviewedAt?: number;
  createdAt: number;
  updatedAt?: number;
  reviewHistory?: ReviewHistoryEntry[];
  frontAudio?: string;
  backAudio?: string;
  language?: string;
  voice?: string;
  speechRate?: string;
}

export interface Attachment {
  id: string;
  cardId: string;
  filename: string;
  mimeType: string;
  data: Blob;
  createdAt: number;
}

export interface StudySession {
  id: string;
  dateStr: string; // YYYY-MM-DD
  timeSpent: number; // in seconds
  correct: number;
  incorrect: number;
  xp: number;
}

export interface AppState {
  id: string; // usually 'global'
  currentStreak: number;
  maxStreak: number;
  lastStudyDateStr: string | null;
  xp: number;
}

export interface PomodoroSession {
  id: string;
  startTime: number;
  endTime?: number;
  focusTime: number; // in seconds
  breakTime: number; // in seconds
  status: 'completed' | 'active' | 'paused' | 'cancelled';
  createdAt: number;
}

export interface Task {
  id: string;
  title: string;
  status: 'pending' | 'completed' | 'cancelled' | 'overdue';
  category: string; // e.g. 'study', 'work', 'personal'
  priority: 'low' | 'medium' | 'high';
  createdAt: number;
  completedAt?: number;
  dueDate?: number;
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  dateStr: string; // YYYY-MM-DD
  category: 'productivity' | 'tasks' | 'flashcards' | 'streak' | 'usage';
  eventType: string; // e.g., 'task_created', 'pomodoro_started', 'card_reviewed', 'session_start', 'screen_view'
  value?: number; // duration, xp, or counter
  relatedId?: string; // deckId, cardId, taskId
  userId?: string;
  metadata?: any;
}

export class SynkaDB extends Dexie {
  decks!: Table<Deck>;
  cards!: Table<Card>;
  studySessions!: Table<StudySession>;
  appState!: Table<AppState>;
  attachments!: Table<Attachment>;
  activityLogs!: Table<ActivityLog>;
  pomodoroSessions!: Table<PomodoroSession>;
  tasks!: Table<Task>;

  constructor() {
    super('SynkaDB');
    this.version(1).stores({
      decks: 'id, name, createdAt',
      cards: 'id, deckId, nextReviewDate, status, *tags',
      studySessions: 'id, dateStr',
      appState: 'id'
    });
    this.version(2).stores({
      decks: 'id, name, categoryId, createdAt',
      cards: 'id, deckId, nextReviewDate, status, *tags',
      attachments: 'id, cardId, createdAt'
    });
    this.version(3).stores({
      decks: 'id, name, categoryId, createdAt',
      cards: 'id, deckId, nextReviewDate, status, language, voice, *tags',
      attachments: 'id, cardId, createdAt'
    });
    this.version(4).stores({
      decks: 'id, name, categoryId, createdAt',
      cards: 'id, deckId, nextReviewDate, status, language, voice, *tags',
      attachments: 'id, cardId, createdAt',
      activityLogs: 'id, timestamp, dateStr, category, eventType, relatedId',
      pomodoroSessions: 'id, startTime, endTime, status, createdAt',
      tasks: 'id, title, status, category, priority, createdAt, completedAt'
    });
    this.version(5).stores({
      decks: 'id, name, categoryId, createdAt',
      cards: 'id, deckId, nextReviewDate, dueDate, status, language, voice, *tags',
      attachments: 'id, cardId, createdAt',
      activityLogs: 'id, timestamp, dateStr, category, eventType, relatedId',
      pomodoroSessions: 'id, startTime, endTime, status, createdAt',
      tasks: 'id, title, status, category, priority, createdAt, completedAt'
    });
  }
}

export const db = new SynkaDB();
