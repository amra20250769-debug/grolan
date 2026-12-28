export type PageId =
  | 'today'
  | 'calendar'
  | 'plans'
  | 'health'
  | 'money'
  | 'study'
  | 'archive'
  | 'helper'
  | 'family'
  | 'library'
  | 'year'
  | 'journal';

export type SkyMode = 'auto' | 'dawn' | 'day' | 'golden' | 'twilight' | 'night';

export type SceneKind = 'mountain' | 'ocean' | 'forest' | 'space' | 'city' | 'blossom';

export type TutorMascot = 'owl' | 'cat' | 'robot' | 'wizard';

export type TutorTone = 'coach' | 'strict' | 'quiz';

export type MoodType = 'radiant' | 'calm' | 'steady' | 'tired' | 'low';

export type PriorityType = 'low' | 'medium' | 'high';

export type EventCategory = 'personal' | 'work' | 'health' | 'family' | 'creative';

export type PlanStatus = 'idea' | 'in_progress' | 'completed';

export type BookStatus = 'reading' | 'to_read' | 'finished';

export type CoverKey = 'creative' | 'botanical' | 'celestial' | 'coastal' | 'editorial';

export interface PlannerSettings {
  skyMode: SkyMode;
  waterGoal: number;
  monthlyBudget: number;
  soundEnabled: boolean;
  displayName: string;
  seeded: boolean;
  // Grolan creative extensions (stored locally & inside grolanPrefs doc)
  wordOfYear: string;
  heroScene: SceneKind;
  buddyEnabled: boolean;
  buddyColor: string;
  buddyRoam: boolean;
  tutorName: string;
  tutorMascot: TutorMascot;
  tutorColor: string;
  tutorTone: TutorTone;
  savingsGoal: number;
}

export interface PlannerTask {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  hour: number; // 0..23.75
  duration: number; // hours
  priority: PriorityType;
  category: string;
  completed: boolean;
  notes: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  startHour: number;
  durationHours: number;
  category: EventCategory;
  location: string;
  notes: string;
}

export interface PlanItem {
  id: string;
  title: string;
  category: string;
  status: PlanStatus;
  dueDate: string;
  progress: number;
  milestones: string[];
  notes: string;
}

export interface HabitItem {
  id: string;
  title: string;
  target: number;
  unit: string;
  color: string;
  completedDates: string[];
}

export interface HealthLog {
  id: string; // same as date YYYY-MM-DD
  date: string;
  waterGlasses: number;
  sleepHours: number;
  movementMinutes: number;
  mood: MoodType;
  energy: number; // 1..5
  notes: string;
}

export interface TransactionItem {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  role: string;
  color: string;
}

export interface FamilyTask {
  id: string;
  title: string;
  kind: 'chore' | 'shopping';
  assigneeId: string;
  completed: boolean;
  dueDate: string;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  coverKey: CoverKey;
  coverUrl?: string;
  pagesRead: number;
  totalPages: number;
  rating: number;
  takeaway: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  date: string;
  mood: MoodType;
  prompt: string;
  body: string;
  tags: string[];
}

export interface ArchiveNote {
  id: string;
  title: string;
  subject: string;
  body: string;
  url: string;
  pinned: boolean;
  updatedDate: string;
}

export interface StudyAssignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD or ''
  done: boolean;
}

export interface SavingsEntry {
  id: string;
  label: string;
  amount: number;
  date: string;
}

export interface PlannerData {
  settings: PlannerSettings;
  tasks: PlannerTask[];
  events: CalendarEvent[];
  plans: PlanItem[];
  habits: HabitItem[];
  healthLogs: HealthLog[];
  transactions: TransactionItem[];
  familyMembers: FamilyMember[];
  familyTasks: FamilyTask[];
  books: BookItem[];
  journalEntries: JournalEntry[];
  // Grolan creative extensions
  studyByDate: Record<string, number>; // dateKey -> hours
  archiveNotes: ArchiveNote[];
  assignments: StudyAssignment[];
  savingsLog: SavingsEntry[];
  gratitudeByDate: Record<string, string[]>;
  yearMoods: Record<string, MoodType>;
  calendarStickers: string[];
}
