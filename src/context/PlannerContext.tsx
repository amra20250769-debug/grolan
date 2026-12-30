import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType, testConnection } from '../lib/firebase';
import { createSampleData } from '../lib/sampleData';
import { makeId, toDateKey } from '../lib/dates';
import { playChime } from '../lib/sound';
import { launchConfetti } from '../lib/confetti';
import {
  ArchiveNote,
  BookItem,
  CalendarEvent,
  FamilyMember,
  FamilyTask,
  HabitItem,
  HealthLog,
  JournalEntry,
  MoodType,
  PageId,
  PlanItem,
  PlannerData,
  PlannerSettings,
  PlannerTask,
  SavingsEntry,
  StudyAssignment,
  TransactionItem,
} from '../types/planner';
import { parseQuickAdd } from '../lib/quickAdd';
import { lookupTopBookMatch } from '../lib/bookSearch';

const STORAGE_KEY = 'grolan-planner-state-v3';
const EXTRAS_KEY = 'grolan-extras-v3';

function loadExtras(): Partial<Pick<PlannerData, 'studyByDate' | 'gratitudeByDate' | 'yearMoods' | 'calendarStickers'> & { settings: Partial<PlannerSettings> }> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(EXTRAS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadLocalData(): PlannerData {
  const sample = createSampleData();
  if (typeof window === 'undefined') return sample;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sample;
    const parsed = JSON.parse(raw) as Partial<PlannerData>;
    return {
      settings: { ...sample.settings, ...(parsed.settings || {}) },
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : sample.tasks,
      events: Array.isArray(parsed.events) ? parsed.events : sample.events,
      plans: Array.isArray(parsed.plans) ? parsed.plans : sample.plans,
      habits: Array.isArray(parsed.habits) ? parsed.habits : sample.habits,
      healthLogs: Array.isArray(parsed.healthLogs) ? parsed.healthLogs : sample.healthLogs,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : sample.transactions,
      familyMembers: Array.isArray(parsed.familyMembers) ? parsed.familyMembers : sample.familyMembers,
      familyTasks: Array.isArray(parsed.familyTasks) ? parsed.familyTasks : sample.familyTasks,
      books: Array.isArray(parsed.books) ? parsed.books : sample.books,
      journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : sample.journalEntries,
      studyByDate: parsed.studyByDate && typeof parsed.studyByDate === 'object' ? parsed.studyByDate : sample.studyByDate,
      archiveNotes: Array.isArray(parsed.archiveNotes) ? parsed.archiveNotes : sample.archiveNotes,
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : sample.assignments,
      savingsLog: Array.isArray(parsed.savingsLog) ? parsed.savingsLog : sample.savingsLog,
      gratitudeByDate: parsed.gratitudeByDate && typeof parsed.gratitudeByDate === 'object' ? parsed.gratitudeByDate : sample.gratitudeByDate,
      yearMoods: parsed.yearMoods && typeof parsed.yearMoods === 'object' ? parsed.yearMoods : sample.yearMoods,
      calendarStickers: Array.isArray(parsed.calendarStickers) ? parsed.calendarStickers : sample.calendarStickers,
    };
  } catch {
    return sample;
  }
}

function clampStr(v: string, max: number): string {
  return (v ?? '').trim().slice(0, max);
}

interface ToastMessage {
  id: string;
  text: string;
}

interface PlannerContextValue {
  data: PlannerData;
  user: User | null;
  authReady: boolean;
  syncing: boolean;
  cloudHasData: boolean;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  dialHour: number;
  setDialHour: (hour: number) => void;
  todayKey: string;
  toast: ToastMessage | null;
  showToast: (text: string) => void;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedCloudFromLocal: () => Promise<void>;
  updateSettings: (patch: Partial<PlannerSettings>) => void;
  // Tasks
  addTask: (task: Omit<PlannerTask, 'id'>) => void;
  updateTask: (id: string, patch: Partial<PlannerTask>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  // Events
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteEvent: (id: string) => void;
  // Plans
  addPlan: (plan: Omit<PlanItem, 'id'>) => void;
  updatePlan: (id: string, patch: Partial<PlanItem>) => void;
  deletePlan: (id: string) => void;
  // Habits & Health
  addHabit: (habit: Omit<HabitItem, 'id'>) => void;
  toggleHabitDate: (id: string, dateKey: string) => void;
  deleteHabit: (id: string) => void;
  getHealthLog: (dateKey: string) => HealthLog;
  updateHealthLog: (dateKey: string, patch: Partial<Omit<HealthLog, 'id' | 'date'>>) => void;
  incrementWater: (dateKey?: string, delta?: number) => void;
  // Money & Savings Jar
  addTransaction: (tx: Omit<TransactionItem, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  addSavingsEntry: (entry: Omit<SavingsEntry, 'id'>) => void;
  deleteSavingsEntry: (id: string) => void;
  // Family
  addFamilyMember: (member: Omit<FamilyMember, 'id'>) => void;
  deleteFamilyMember: (id: string) => void;
  addFamilyTask: (item: Omit<FamilyTask, 'id'>) => void;
  toggleFamilyTask: (id: string) => void;
  deleteFamilyTask: (id: string) => void;
  clearCompletedShopping: () => void;
  // Library
  addBook: (book: Omit<BookItem, 'id'>) => void;
  updateBook: (id: string, patch: Partial<BookItem>) => void;
  deleteBook: (id: string) => void;
  // Journal
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
  updateJournalEntry: (id: string, patch: Partial<JournalEntry>) => void;
  deleteJournalEntry: (id: string) => void;
  // Study Garden, Archive, Helper, Gratitude, Year Dots & Stickers
  adjustStudyHours: (dateKey: string, delta: number) => void;
  addArchiveNote: (note: Omit<ArchiveNote, 'id'>) => string;
  updateArchiveNote: (id: string, patch: Partial<ArchiveNote>) => void;
  deleteArchiveNote: (id: string) => void;
  addAssignment: (item: Omit<StudyAssignment, 'id'>) => void;
  updateAssignment: (id: string, patch: Partial<StudyAssignment>) => void;
  toggleAssignment: (id: string) => void;
  deleteAssignment: (id: string) => void;
  setGratitude: (dateKey: string, items: string[]) => void;
  setYearMood: (dateKey: string, mood: MoodType | null) => void;
  addCalendarSticker: (label: string) => void;
  deleteCalendarSticker: (label: string) => void;
  // Quick add
  runQuickAdd: (text: string) => boolean;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PlannerData>(loadLocalData);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloudHasData, setCloudHasData] = useState(false);
  const [activePage, setActivePage] = useState<PageId>('today');
  const [dialHour, setDialHourState] = useState<number>(() => {
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  });
  const dialResetTimerRef = useRef<number | null>(null);
  const setDialHour = useCallback((hour: number) => {
    setDialHourState(hour);
    if (dialResetTimerRef.current) window.clearTimeout(dialResetTimerRef.current);
    dialResetTimerRef.current = window.setTimeout(() => {
      const now = new Date();
      setDialHourState(now.getHours() + now.getMinutes() / 60);
    }, 60_000);
  }, []);
  useEffect(() => {
    return () => {
      if (dialResetTimerRef.current) window.clearTimeout(dialResetTimerRef.current);
    };
  }, []);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimer = useRef<number | null>(null);
  const todayKey = useMemo(() => toDateKey(), []);

  const showToast = useCallback((text: string) => {
    const id = makeId('toast');
    setToast({ id, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2800);
  }, []);

  // Persist local copy & visual extras
  useEffect(() => {
    try {
      localStorage.setItem(
        EXTRAS_KEY,
        JSON.stringify({
          studyByDate: data.studyByDate,
          gratitudeByDate: data.gratitudeByDate,
          yearMoods: data.yearMoods,
          calendarStickers: data.calendarStickers,
          settings: {
            wordOfYear: data.settings.wordOfYear,
            heroScene: data.settings.heroScene,
            buddyEnabled: data.settings.buddyEnabled,
            buddyColor: data.settings.buddyColor,
            buddyRoam: data.settings.buddyRoam,
            tutorName: data.settings.tutorName,
            tutorMascot: data.settings.tutorMascot,
            tutorColor: data.settings.tutorColor,
            tutorTone: data.settings.tutorTone,
            savingsGoal: data.settings.savingsGoal,
          },
        })
      );
      if (!user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      }
    } catch {
      // Ignore storage quota issues
    }
  }, [data, user]);

  useEffect(() => {
    void testConnection();
  }, []);

  const loadCloudData = useCallback(async (uid: string) => {
    setSyncing(true);
    try {
      const col = (name: string) =>
        query(collection(db, 'users', uid, name), where('ownerId', '==', uid), limit(100));

      const [
        settingsSnap,
        tasksSnap,
        eventsSnap,
        plansSnap,
        habitsSnap,
        healthSnap,
        txSnap,
        membersSnap,
        famTasksSnap,
        booksSnap,
        journalSnap,
        archiveSnap,
        assignmentsSnap,
        savingsSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'users', uid, 'plannerMeta', 'settings')),
        getDocs(col('tasks')),
        getDocs(col('events')),
        getDocs(col('plans')),
        getDocs(col('habits')),
        getDocs(col('healthLogs')),
        getDocs(col('transactions')),
        getDocs(col('familyMembers')),
        getDocs(col('familyTasks')),
        getDocs(col('books')),
        getDocs(col('journalEntries')),
        getDocs(col('archiveNotes')),
        getDocs(col('assignments')),
        getDocs(col('savingsEntries')),
      ]);

      const hasAny =
        settingsSnap.exists() ||
        !tasksSnap.empty ||
        !eventsSnap.empty ||
        !plansSnap.empty ||
        !habitsSnap.empty ||
        !journalSnap.empty ||
        !archiveSnap.empty ||
        !assignmentsSnap.empty;

      setCloudHasData(hasAny);
      if (!hasAny) {
        setSyncing(false);
        return;
      }

      const defaultData = createSampleData();
      const extras = loadExtras();
      const loadedSettings = settingsSnap.exists()
        ? (settingsSnap.data() as Partial<PlannerSettings>)
        : {};

      setData({
        settings: {
          ...defaultData.settings,
          ...(extras.settings || {}),
          skyMode: loadedSettings.skyMode || defaultData.settings.skyMode,
          waterGoal: typeof loadedSettings.waterGoal === 'number' ? loadedSettings.waterGoal : defaultData.settings.waterGoal,
          monthlyBudget: typeof loadedSettings.monthlyBudget === 'number' ? loadedSettings.monthlyBudget : defaultData.settings.monthlyBudget,
          soundEnabled: typeof loadedSettings.soundEnabled === 'boolean' ? loadedSettings.soundEnabled : defaultData.settings.soundEnabled,
          displayName: loadedSettings.displayName || auth.currentUser?.displayName || defaultData.settings.displayName,
          seeded: Boolean(loadedSettings.seeded),
        },
        tasks: tasksSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          date: String(d.data().date || todayKey),
          hour: Number(d.data().hour ?? 9),
          duration: Number(d.data().duration ?? 1),
          priority: (d.data().priority || 'medium') as PlannerTask['priority'],
          category: String(d.data().category || 'personal'),
          completed: Boolean(d.data().completed),
          notes: String(d.data().notes || ''),
        })),
        events: eventsSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          date: String(d.data().date || todayKey),
          startHour: Number(d.data().startHour ?? 10),
          durationHours: Number(d.data().durationHours ?? 1),
          category: (d.data().category || 'personal') as CalendarEvent['category'],
          location: String(d.data().location || ''),
          notes: String(d.data().notes || ''),
        })),
        plans: plansSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          category: String(d.data().category || 'Personal'),
          status: (d.data().status || 'idea') as PlanItem['status'],
          dueDate: String(d.data().dueDate || todayKey),
          progress: Number(d.data().progress ?? 0),
          milestones: Array.isArray(d.data().milestones) ? d.data().milestones.map(String).slice(0, 10) : [],
          notes: String(d.data().notes || ''),
        })),
        habits: habitsSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          target: Number(d.data().target ?? 1),
          unit: String(d.data().unit || 'times'),
          color: String(d.data().color || '#3b82b6'),
          completedDates: Array.isArray(d.data().completedDates) ? d.data().completedDates.map(String).slice(0, 60) : [],
        })),
        healthLogs: healthSnap.docs.map((d) => ({
          id: d.id,
          date: String(d.data().date || d.id),
          waterGlasses: Number(d.data().waterGlasses ?? 0),
          sleepHours: Number(d.data().sleepHours ?? 7.5),
          movementMinutes: Number(d.data().movementMinutes ?? 0),
          mood: (d.data().mood || 'calm') as HealthLog['mood'],
          energy: Number(d.data().energy ?? 3),
          notes: String(d.data().notes || ''),
        })),
        transactions: txSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          amount: Number(d.data().amount ?? 0),
          type: (d.data().type === 'income' ? 'income' : 'expense') as 'income' | 'expense',
          category: String(d.data().category || 'Everyday'),
          date: String(d.data().date || todayKey),
        })),
        familyMembers: membersSnap.docs.map((d) => ({
          id: d.id,
          name: String(d.data().name || ''),
          role: String(d.data().role || ''),
          color: String(d.data().color || '#3b82b6'),
        })),
        familyTasks: famTasksSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          kind: (d.data().kind === 'shopping' ? 'shopping' : 'chore') as 'chore' | 'shopping',
          assigneeId: String(d.data().assigneeId || ''),
          completed: Boolean(d.data().completed),
          dueDate: String(d.data().dueDate || todayKey),
        })),
        books: booksSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          author: String(d.data().author || ''),
          status: (d.data().status || 'to_read') as BookItem['status'],
          coverKey: (d.data().coverKey || 'creative') as BookItem['coverKey'],
          coverUrl: typeof d.data().coverUrl === 'string' && d.data().coverUrl ? d.data().coverUrl : undefined,
          pagesRead: Number(d.data().pagesRead ?? 0),
          totalPages: Math.max(1, Number(d.data().totalPages ?? 200)),
          rating: Number(d.data().rating ?? 0),
          takeaway: String(d.data().takeaway || ''),
        })),
        journalEntries: journalSnap.docs.map((d) => ({
          id: d.id,
          title: String(d.data().title || ''),
          date: String(d.data().date || todayKey),
          mood: (d.data().mood || 'calm') as JournalEntry['mood'],
          prompt: String(d.data().prompt || ''),
          body: String(d.data().body || ''),
          tags: Array.isArray(d.data().tags) ? d.data().tags.map(String).slice(0, 6) : [],
        })),
        archiveNotes: archiveSnap.empty
          ? defaultData.archiveNotes
          : archiveSnap.docs.map((d) => ({
              id: d.id,
              title: String(d.data().title || ''),
              subject: String(d.data().subject || 'General'),
              body: String(d.data().body || ''),
              url: String(d.data().url || ''),
              pinned: Boolean(d.data().pinned),
              updatedDate: String(d.data().updatedDate || todayKey),
            })),
        assignments: assignmentsSnap.empty
          ? defaultData.assignments
          : assignmentsSnap.docs.map((d) => ({
              id: d.id,
              title: String(d.data().title || ''),
              subject: String(d.data().subject || 'General'),
              dueDate: String(d.data().dueDate || ''),
              done: Boolean(d.data().done),
            })),
        savingsLog: savingsSnap.empty
          ? defaultData.savingsLog
          : savingsSnap.docs.map((d) => ({
              id: d.id,
              label: String(d.data().label || 'Savings'),
              amount: Number(d.data().amount ?? 0),
              date: String(d.data().date || todayKey),
            })),
        studyByDate: extras.studyByDate || defaultData.studyByDate,
        gratitudeByDate: extras.gratitudeByDate || defaultData.gratitudeByDate,
        yearMoods: extras.yearMoods || defaultData.yearMoods,
        calendarStickers: extras.calendarStickers || defaultData.calendarStickers,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
    } finally {
      setSyncing(false);
    }
  }, [todayKey]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        void loadCloudData(u.uid);
      } else {
        setCloudHasData(false);
        setData(loadLocalData());
      }
    });
    return unsub;
  }, [loadCloudData]);

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google');
    } catch (error) {
      console.error('Sign-in failed', error);
      showToast('Could not complete Google sign-in');
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('Switched to local browser mode');
    } catch (error) {
      console.error('Sign-out failed', error);
    }
  }, [showToast]);

  const seedCloudFromLocal = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setSyncing(true);
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(doc(db, 'users', uid, 'plannerMeta', 'settings'), {
        ownerId: uid,
        skyMode: data.settings.skyMode,
        waterGoal: Math.min(24, Math.max(1, data.settings.waterGoal)),
        monthlyBudget: Math.min(1000000, Math.max(0, data.settings.monthlyBudget)),
        soundEnabled: data.settings.soundEnabled,
        displayName: clampStr(auth.currentUser?.displayName || data.settings.displayName || 'Amra', 80),
        seeded: true,
        updatedAt: now,
      });

      data.tasks.slice(0, 6).forEach((t) => {
        batch.set(doc(db, 'users', uid, 'tasks', t.id), {
          ownerId: uid,
          title: clampStr(t.title, 160),
          date: t.date,
          hour: Math.min(23.75, Math.max(0, t.hour)),
          duration: Math.min(12, Math.max(0.25, t.duration)),
          priority: t.priority,
          category: clampStr(t.category, 40),
          completed: t.completed,
          notes: clampStr(t.notes, 500),
          createdAt: now,
          updatedAt: now,
        });
      });

      data.events.slice(0, 5).forEach((e) => {
        batch.set(doc(db, 'users', uid, 'events', e.id), {
          ownerId: uid,
          title: clampStr(e.title, 160),
          date: e.date,
          startHour: Math.min(23.75, Math.max(0, e.startHour)),
          durationHours: Math.min(16, Math.max(0.25, e.durationHours)),
          category: e.category,
          location: clampStr(e.location, 120),
          notes: clampStr(e.notes, 500),
          createdAt: now,
          updatedAt: now,
        });
      });

      data.plans.slice(0, 4).forEach((p) => {
        batch.set(doc(db, 'users', uid, 'plans', p.id), {
          ownerId: uid,
          title: clampStr(p.title, 160),
          category: clampStr(p.category, 40),
          status: p.status,
          dueDate: p.dueDate,
          progress: Math.min(100, Math.max(0, p.progress)),
          milestones: p.milestones.slice(0, 10),
          notes: clampStr(p.notes, 600),
          createdAt: now,
          updatedAt: now,
        });
      });

      data.habits.slice(0, 4).forEach((h) => {
        batch.set(doc(db, 'users', uid, 'habits', h.id), {
          ownerId: uid,
          title: clampStr(h.title, 120),
          target: Math.min(500, Math.max(1, h.target)),
          unit: clampStr(h.unit, 30),
          color: clampStr(h.color, 24),
          completedDates: h.completedDates.slice(0, 60),
          createdAt: now,
          updatedAt: now,
        });
      });

      data.archiveNotes.slice(0, 5).forEach((n) => {
        batch.set(doc(db, 'users', uid, 'archiveNotes', n.id), {
          ownerId: uid,
          title: clampStr(n.title, 160),
          subject: clampStr(n.subject, 60),
          body: clampStr(n.body, 5000),
          url: clampStr(n.url, 400),
          pinned: n.pinned,
          updatedDate: n.updatedDate,
          createdAt: now,
          updatedAt: now,
        });
      });

      data.assignments.slice(0, 5).forEach((a) => {
        batch.set(doc(db, 'users', uid, 'assignments', a.id), {
          ownerId: uid,
          title: clampStr(a.title, 160),
          subject: clampStr(a.subject, 60),
          dueDate: clampStr(a.dueDate, 20),
          done: a.done,
          createdAt: now,
          updatedAt: now,
        });
      });

      data.savingsLog.slice(0, 5).forEach((s) => {
        batch.set(doc(db, 'users', uid, 'savingsEntries', s.id), {
          ownerId: uid,
          label: clampStr(s.label, 120),
          amount: Math.min(1000000, Math.max(0.01, s.amount)),
          date: s.date,
          createdAt: now,
          updatedAt: now,
        });
      });

      await batch.commit();
      setCloudHasData(true);
      showToast('Synced Grolan to your cloud account');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    } finally {
      setSyncing(false);
    }
  }, [data, showToast]);

  const syncDoc = useCallback(
    async (colName: string, docId: string, payload: Record<string, unknown>, isCreate: boolean) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !cloudHasData) return;
      const path = `users/${uid}/${colName}/${docId}`;
      try {
        const ref = doc(db, 'users', uid, colName, docId);
        if (isCreate) {
          await setDoc(ref, {
            ...payload,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(
            ref,
            { ...payload, updatedAt: serverTimestamp() },
            { merge: true }
          );
        }
      } catch (error) {
        handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
      }
    },
    [cloudHasData]
  );

  const removeDoc = useCallback(
    async (colName: string, docId: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid || !cloudHasData) return;
      const path = `users/${uid}/${colName}/${docId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, colName, docId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [cloudHasData]
  );

  const updateSettings = useCallback(
    (patch: Partial<PlannerSettings>) => {
      setData((prev) => {
        const next = { ...prev.settings, ...patch };
        if (auth.currentUser && cloudHasData) {
          const uid = auth.currentUser.uid;
          void setDoc(
            doc(db, 'users', uid, 'plannerMeta', 'settings'),
            {
              ownerId: uid,
              skyMode: next.skyMode,
              waterGoal: Math.min(24, Math.max(1, next.waterGoal)),
              monthlyBudget: Math.min(1000000, Math.max(0, next.monthlyBudget)),
              soundEnabled: next.soundEnabled,
              displayName: clampStr(next.displayName, 80),
              seeded: next.seeded,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          ).catch((e) => handleFirestoreError(e, OperationType.UPDATE, `users/${uid}/plannerMeta/settings`));
        }
        return { ...prev, settings: next };
      });
    },
    [cloudHasData]
  );

  // Tasks
  const addTask = useCallback(
    (task: Omit<PlannerTask, 'id'>) => {
      const id = makeId('task');
      const full: PlannerTask = {
        ...task,
        id,
        title: clampStr(task.title, 160),
        category: clampStr(task.category, 40),
        notes: clampStr(task.notes, 500),
      };
      setData((prev) => ({ ...prev, tasks: [full, ...prev.tasks] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'tasks',
        id,
        {
          title: full.title,
          date: full.date,
          hour: full.hour,
          duration: full.duration,
          priority: full.priority,
          category: full.category,
          completed: full.completed,
          notes: full.notes,
        },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<PlannerTask>) => {
      setData((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
      void syncDoc('tasks', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const toggleTask = useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const completed = !target.completed;
        const nextTasks = prev.tasks.map((t) => (t.id === id ? { ...t, completed } : t));
        if (completed) {
          playChime('complete', prev.settings.soundEnabled);
          const todayAll = nextTasks.filter((t) => t.date === todayKey);
          if (todayAll.length > 0 && todayAll.every((t) => t.completed)) launchConfetti(48);
        }
        void syncDoc('tasks', id, { completed }, false);
        return { ...prev, tasks: nextTasks };
      });
    },
    [syncDoc, todayKey]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      void removeDoc('tasks', id);
    },
    [removeDoc]
  );

  // Events
  const addEvent = useCallback(
    (event: Omit<CalendarEvent, 'id'>) => {
      const id = makeId('ev');
      const full: CalendarEvent = {
        ...event,
        id,
        title: clampStr(event.title, 160),
        location: clampStr(event.location, 120),
        notes: clampStr(event.notes, 500),
      };
      setData((prev) => ({ ...prev, events: [...prev.events, full] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'events',
        id,
        {
          title: full.title,
          date: full.date,
          startHour: full.startHour,
          durationHours: full.durationHours,
          category: full.category,
          location: full.location,
          notes: full.notes,
        },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      setData((prev) => ({ ...prev, events: prev.events.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
      void syncDoc('events', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
      void removeDoc('events', id);
    },
    [removeDoc]
  );

  // Plans
  const addPlan = useCallback(
    (plan: Omit<PlanItem, 'id'>) => {
      const id = makeId('plan');
      const full: PlanItem = {
        ...plan,
        id,
        title: clampStr(plan.title, 160),
        category: clampStr(plan.category, 40),
        milestones: plan.milestones.slice(0, 10).map((m) => clampStr(m, 120)),
        notes: clampStr(plan.notes, 600),
      };
      setData((prev) => ({ ...prev, plans: [full, ...prev.plans] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'plans',
        id,
        {
          title: full.title,
          category: full.category,
          status: full.status,
          dueDate: full.dueDate,
          progress: full.progress,
          milestones: full.milestones,
          notes: full.notes,
        },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updatePlan = useCallback(
    (id: string, patch: Partial<PlanItem>) => {
      setData((prev) => ({ ...prev, plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
      if (patch.progress === 100 || patch.status === 'completed') launchConfetti(40);
      void syncDoc('plans', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const deletePlan = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, plans: prev.plans.filter((p) => p.id !== id) }));
      void removeDoc('plans', id);
    },
    [removeDoc]
  );

  // Habits & Health
  const addHabit = useCallback(
    (habit: Omit<HabitItem, 'id'>) => {
      const id = makeId('habit');
      const full: HabitItem = {
        ...habit,
        id,
        title: clampStr(habit.title, 120),
        unit: clampStr(habit.unit, 30),
        completedDates: habit.completedDates.slice(0, 60),
      };
      setData((prev) => ({ ...prev, habits: [...prev.habits, full] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'habits',
        id,
        { title: full.title, target: full.target, unit: full.unit, color: full.color, completedDates: full.completedDates },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const toggleHabitDate = useCallback(
    (id: string, dateKey: string) => {
      setData((prev) => {
        const target = prev.habits.find((h) => h.id === id);
        if (!target) return prev;
        const exists = target.completedDates.includes(dateKey);
        const completedDates = exists
          ? target.completedDates.filter((d) => d !== dateKey)
          : [...target.completedDates, dateKey].slice(-60);
        const nextHabits = prev.habits.map((h) => (h.id === id ? { ...h, completedDates } : h));
        if (!exists) {
          playChime('complete', prev.settings.soundEnabled);
          if (dateKey === todayKey && nextHabits.every((h) => h.completedDates.includes(todayKey))) {
            launchConfetti(60);
          }
        }
        void syncDoc('habits', id, { completedDates }, false);
        return { ...prev, habits: nextHabits };
      });
    },
    [syncDoc, todayKey]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
      void removeDoc('habits', id);
    },
    [removeDoc]
  );

  const getHealthLog = useCallback(
    (dateKey: string): HealthLog => {
      const found = data.healthLogs.find((l) => l.date === dateKey);
      if (found) return found;
      return {
        id: dateKey,
        date: dateKey,
        waterGlasses: 0,
        sleepHours: 7.5,
        movementMinutes: 0,
        mood: 'calm',
        energy: 3,
        notes: '',
      };
    },
    [data.healthLogs]
  );

  const updateHealthLog = useCallback(
    (dateKey: string, patch: Partial<Omit<HealthLog, 'id' | 'date'>>) => {
      setData((prev) => {
        const exists = prev.healthLogs.find((l) => l.date === dateKey);
        const base: HealthLog = exists || {
          id: dateKey,
          date: dateKey,
          waterGlasses: 0,
          sleepHours: 7.5,
          movementMinutes: 0,
          mood: 'calm',
          energy: 3,
          notes: '',
        };
        const updated: HealthLog = { ...base, ...patch };
        const nextYearMoods = patch.mood ? { ...prev.yearMoods, [dateKey]: patch.mood } : prev.yearMoods;
        void syncDoc(
          'healthLogs',
          dateKey,
          {
            date: updated.date,
            waterGlasses: Math.min(24, Math.max(0, updated.waterGlasses)),
            sleepHours: Math.min(24, Math.max(0, updated.sleepHours)),
            movementMinutes: Math.min(600, Math.max(0, updated.movementMinutes)),
            mood: updated.mood,
            energy: Math.min(5, Math.max(1, updated.energy)),
            notes: clampStr(updated.notes, 400),
          },
          !exists
        );
        return {
          ...prev,
          yearMoods: nextYearMoods,
          healthLogs: exists
            ? prev.healthLogs.map((l) => (l.date === dateKey ? updated : l))
            : [updated, ...prev.healthLogs],
        };
      });
    },
    [syncDoc]
  );

  const incrementWater = useCallback(
    (dateKey: string = todayKey, delta: number = 1) => {
      setData((prev) => {
        const exists = prev.healthLogs.find((l) => l.date === dateKey);
        const base: HealthLog = exists || {
          id: dateKey,
          date: dateKey,
          waterGlasses: 0,
          sleepHours: 7.5,
          movementMinutes: 0,
          mood: 'calm',
          energy: 3,
          notes: '',
        };
        const waterGlasses = Math.min(24, Math.max(0, base.waterGlasses + delta));
        const updated: HealthLog = { ...base, waterGlasses };
        if (delta > 0) {
          playChime('water', prev.settings.soundEnabled);
          if (waterGlasses === prev.settings.waterGoal) launchConfetti(32);
        }
        void syncDoc(
          'healthLogs',
          dateKey,
          {
            date: updated.date,
            waterGlasses: updated.waterGlasses,
            sleepHours: updated.sleepHours,
            movementMinutes: updated.movementMinutes,
            mood: updated.mood,
            energy: updated.energy,
            notes: clampStr(updated.notes, 400),
          },
          !exists
        );
        return {
          ...prev,
          healthLogs: exists
            ? prev.healthLogs.map((l) => (l.date === dateKey ? updated : l))
            : [updated, ...prev.healthLogs],
        };
      });
    },
    [syncDoc, todayKey]
  );

  // Money & Savings Jar
  const addTransaction = useCallback(
    (tx: Omit<TransactionItem, 'id'>) => {
      const id = makeId('tx');
      const full: TransactionItem = {
        ...tx,
        id,
        title: clampStr(tx.title, 120),
        amount: Math.min(1000000, Math.max(0.01, tx.amount)),
        category: clampStr(tx.category, 40),
      };
      setData((prev) => ({ ...prev, transactions: [full, ...prev.transactions] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'transactions',
        id,
        { title: full.title, amount: full.amount, type: full.type, category: full.category, date: full.date },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
      void removeDoc('transactions', id);
    },
    [removeDoc]
  );

  const addSavingsEntry = useCallback(
    (entry: Omit<SavingsEntry, 'id'>) => {
      const id = makeId('sav');
      const full: SavingsEntry = {
        ...entry,
        id,
        label: clampStr(entry.label || 'Deposit', 120),
        amount: Math.min(1000000, Math.max(0.01, entry.amount)),
      };
      setData((prev) => ({ ...prev, savingsLog: [full, ...prev.savingsLog] }));
      playChime('complete', data.settings.soundEnabled);
      void syncDoc(
        'savingsEntries',
        id,
        { label: full.label, amount: full.amount, date: full.date },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const deleteSavingsEntry = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, savingsLog: prev.savingsLog.filter((s) => s.id !== id) }));
      void removeDoc('savingsEntries', id);
    },
    [removeDoc]
  );

  // Family
  const addFamilyMember = useCallback(
    (member: Omit<FamilyMember, 'id'>) => {
      const id = makeId('mem');
      const full: FamilyMember = { ...member, id, name: clampStr(member.name, 60), role: clampStr(member.role, 40) };
      setData((prev) => ({ ...prev, familyMembers: [...prev.familyMembers, full] }));
      void syncDoc('familyMembers', id, { name: full.name, role: full.role, color: full.color }, true);
    },
    [syncDoc]
  );

  const deleteFamilyMember = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, familyMembers: prev.familyMembers.filter((m) => m.id !== id) }));
      void removeDoc('familyMembers', id);
    },
    [removeDoc]
  );

  const addFamilyTask = useCallback(
    (item: Omit<FamilyTask, 'id'>) => {
      const id = makeId('fam');
      const full: FamilyTask = { ...item, id, title: clampStr(item.title, 140), dueDate: clampStr(item.dueDate, 20) };
      setData((prev) => ({ ...prev, familyTasks: [full, ...prev.familyTasks] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'familyTasks',
        id,
        { title: full.title, kind: full.kind, assigneeId: full.assigneeId, completed: full.completed, dueDate: full.dueDate },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const toggleFamilyTask = useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.familyTasks.find((f) => f.id === id);
        if (!target) return prev;
        const completed = !target.completed;
        if (completed) playChime('complete', prev.settings.soundEnabled);
        void syncDoc('familyTasks', id, { completed }, false);
        return { ...prev, familyTasks: prev.familyTasks.map((f) => (f.id === id ? { ...f, completed } : f)) };
      });
    },
    [syncDoc]
  );

  const deleteFamilyTask = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, familyTasks: prev.familyTasks.filter((f) => f.id !== id) }));
      void removeDoc('familyTasks', id);
    },
    [removeDoc]
  );

  const clearCompletedShopping = useCallback(() => {
    setData((prev) => {
      prev.familyTasks.filter((f) => f.kind === 'shopping' && f.completed).forEach((f) => void removeDoc('familyTasks', f.id));
      return { ...prev, familyTasks: prev.familyTasks.filter((f) => !(f.kind === 'shopping' && f.completed)) };
    });
    showToast('Cleared completed shopping items');
  }, [removeDoc, showToast]);

  // Library
  const addBook = useCallback(
    (book: Omit<BookItem, 'id'>) => {
      const id = makeId('book');
      const cleanCoverUrl = book.coverUrl ? clampStr(book.coverUrl, 400) : undefined;
      const full: BookItem = {
        ...book,
        id,
        title: clampStr(book.title, 140),
        author: clampStr(book.author, 100),
        coverUrl: cleanCoverUrl,
        takeaway: clampStr(book.takeaway, 600),
      };
      setData((prev) => ({ ...prev, books: [full, ...prev.books] }));
      playChime('add', data.settings.soundEnabled);
      const payload: Record<string, unknown> = {
        title: full.title,
        author: full.author,
        status: full.status,
        coverKey: full.coverKey,
        pagesRead: full.pagesRead,
        totalPages: full.totalPages,
        rating: full.rating,
        takeaway: full.takeaway,
      };
      if (cleanCoverUrl) payload.coverUrl = cleanCoverUrl;
      void syncDoc('books', id, payload, true);
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateBook = useCallback(
    (id: string, patch: Partial<BookItem>) => {
      setData((prev) => ({ ...prev, books: prev.books.map((b) => (b.id === id ? { ...b, ...patch } : b)) }));
      if (patch.status === 'finished') launchConfetti(42);
      const cleanPatch: Record<string, unknown> = { ...patch };
      if (cleanPatch.coverUrl === undefined) delete cleanPatch.coverUrl;
      void syncDoc('books', id, cleanPatch, false);
    },
    [syncDoc]
  );

  const deleteBook = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, books: prev.books.filter((b) => b.id !== id) }));
      void removeDoc('books', id);
    },
    [removeDoc]
  );

  // Journal
  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id'>) => {
      const id = makeId('jrnl');
      const full: JournalEntry = {
        ...entry,
        id,
        title: clampStr(entry.title, 140),
        prompt: clampStr(entry.prompt, 200),
        body: clampStr(entry.body, 4000),
        tags: entry.tags.slice(0, 6).map((t) => clampStr(t, 28)),
      };
      setData((prev) => ({
        ...prev,
        yearMoods: { ...prev.yearMoods, [entry.date]: entry.mood },
        journalEntries: [full, ...prev.journalEntries],
      }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'journalEntries',
        id,
        { title: full.title, date: full.date, mood: full.mood, prompt: full.prompt, body: full.body, tags: full.tags },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateJournalEntry = useCallback(
    (id: string, patch: Partial<JournalEntry>) => {
      setData((prev) => ({ ...prev, journalEntries: prev.journalEntries.map((j) => (j.id === id ? { ...j, ...patch } : j)) }));
      void syncDoc('journalEntries', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, journalEntries: prev.journalEntries.filter((j) => j.id !== id) }));
      void removeDoc('journalEntries', id);
    },
    [removeDoc]
  );

  // Grolan Study Garden, Archive, Helper, Gratitude, Year Dots & Stickers
  const adjustStudyHours = useCallback((dateKey: string, delta: number) => {
    setData((prev) => {
      const current = prev.studyByDate[dateKey] || 0;
      const next = Math.max(0, Math.min(12, current + delta));
      if (delta > 0) {
        playChime('complete', prev.settings.soundEnabled);
        if (next === 8) launchConfetti(60);
      }
      return { ...prev, studyByDate: { ...prev.studyByDate, [dateKey]: next } };
    });
  }, []);

  const addArchiveNote = useCallback(
    (note: Omit<ArchiveNote, 'id'>): string => {
      const id = makeId('note');
      const full: ArchiveNote = {
        ...note,
        id,
        title: clampStr(note.title, 160),
        subject: clampStr(note.subject || 'General', 60),
        body: clampStr(note.body, 5000),
        url: clampStr(note.url, 400),
      };
      setData((prev) => ({ ...prev, archiveNotes: [full, ...prev.archiveNotes] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'archiveNotes',
        id,
        {
          title: full.title,
          subject: full.subject,
          body: full.body,
          url: full.url,
          pinned: full.pinned,
          updatedDate: full.updatedDate,
        },
        true
      );
      return id;
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateArchiveNote = useCallback(
    (id: string, patch: Partial<ArchiveNote>) => {
      setData((prev) => ({
        ...prev,
        archiveNotes: prev.archiveNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      }));
      void syncDoc('archiveNotes', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const deleteArchiveNote = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, archiveNotes: prev.archiveNotes.filter((n) => n.id !== id) }));
      void removeDoc('archiveNotes', id);
    },
    [removeDoc]
  );

  const addAssignment = useCallback(
    (item: Omit<StudyAssignment, 'id'>) => {
      const id = makeId('asg');
      const full: StudyAssignment = {
        ...item,
        id,
        title: clampStr(item.title, 160),
        subject: clampStr(item.subject || 'General', 60),
        dueDate: clampStr(item.dueDate, 20),
      };
      setData((prev) => ({ ...prev, assignments: [full, ...prev.assignments] }));
      playChime('add', data.settings.soundEnabled);
      void syncDoc(
        'assignments',
        id,
        { title: full.title, subject: full.subject, dueDate: full.dueDate, done: full.done },
        true
      );
    },
    [data.settings.soundEnabled, syncDoc]
  );

  const updateAssignment = useCallback(
    (id: string, patch: Partial<StudyAssignment>) => {
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }));
      void syncDoc('assignments', id, patch as Record<string, unknown>, false);
    },
    [syncDoc]
  );

  const toggleAssignment = useCallback(
    (id: string) => {
      setData((prev) => {
        const target = prev.assignments.find((a) => a.id === id);
        if (!target) return prev;
        const done = !target.done;
        if (done) {
          playChime('complete', prev.settings.soundEnabled);
          launchConfetti(30);
        }
        void syncDoc('assignments', id, { done }, false);
        return { ...prev, assignments: prev.assignments.map((a) => (a.id === id ? { ...a, done } : a)) };
      });
    },
    [syncDoc]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, assignments: prev.assignments.filter((a) => a.id !== id) }));
      void removeDoc('assignments', id);
    },
    [removeDoc]
  );

  const setGratitude = useCallback((dateKey: string, items: string[]) => {
    setData((prev) => ({
      ...prev,
      gratitudeByDate: { ...prev.gratitudeByDate, [dateKey]: items.slice(0, 3) },
    }));
  }, []);

  const setYearMood = useCallback((dateKey: string, mood: MoodType | null) => {
    setData((prev) => {
      const next = { ...prev.yearMoods };
      if (mood) next[dateKey] = mood;
      else delete next[dateKey];
      return { ...prev, yearMoods: next };
    });
  }, []);

  const addCalendarSticker = useCallback((label: string) => {
    const clean = label.trim().slice(0, 24);
    if (!clean) return;
    setData((prev) =>
      prev.calendarStickers.includes(clean)
        ? prev
        : { ...prev, calendarStickers: [...prev.calendarStickers, clean].slice(0, 16) }
    );
  }, []);

  const deleteCalendarSticker = useCallback((label: string) => {
    setData((prev) => ({ ...prev, calendarStickers: prev.calendarStickers.filter((s) => s !== label) }));
  }, []);

  const runQuickAdd = useCallback(
    (text: string): boolean => {
      const parsed = parseQuickAdd(text);
      if (!parsed) return false;
      if (parsed.kind === 'navigate') {
        setActivePage(parsed.page);
        showToast(parsed.label);
      } else if (parsed.kind === 'water') {
        incrementWater(todayKey, parsed.count);
        showToast(`Logged +${parsed.count} glass${parsed.count === 1 ? '' : 'es'} of water`);
      } else if (parsed.kind === 'study') {
        adjustStudyHours(todayKey, parsed.hours);
        showToast(`Grew Study Tree by +${parsed.hours}h`);
      } else if (parsed.kind === 'savings') {
        addSavingsEntry({ label: parsed.labelText, amount: parsed.amount, date: todayKey });
        showToast(`Saved $${parsed.amount.toFixed(2)} into your jar!`);
      } else if (parsed.kind === 'assignment') {
        addAssignment({ title: parsed.title, subject: parsed.subject, dueDate: parsed.dueDate, done: false });
        showToast(parsed.label);
      } else if (parsed.kind === 'mood') {
        updateHealthLog(todayKey, { mood: parsed.mood });
        setYearMood(todayKey, parsed.mood);
        showToast(`Updated mood to ${parsed.mood}`);
      } else if (parsed.kind === 'transaction') {
        addTransaction({ title: parsed.title, amount: parsed.amount, type: parsed.txType, category: parsed.category, date: todayKey });
        showToast(parsed.label);
      } else if (parsed.kind === 'book') {
        showToast(`Finding cover for "${parsed.title}"…`);
        void lookupTopBookMatch(parsed.author ? `${parsed.title} ${parsed.author}` : parsed.title).then((match) => {
          if (match) {
            addBook({
              title: match.title,
              author: parsed.author || match.author,
              status: 'to_read',
              coverKey: match.suggestedCoverKey,
              coverUrl: match.coverUrl,
              pagesRead: 0,
              totalPages: match.totalPages,
              rating: 0,
              takeaway: match.publishYear ? `First published ${match.publishYear}` : '',
            });
            showToast(`Added "${match.title}" with auto cover!`);
          } else {
            addBook({
              title: parsed.title,
              author: parsed.author || 'Unknown Author',
              status: 'to_read',
              coverKey: 'creative',
              pagesRead: 0,
              totalPages: 240,
              rating: 0,
              takeaway: '',
            });
            showToast(`Added "${parsed.title}" to Library`);
          }
        });
      } else if (parsed.kind === 'shopping') {
        addFamilyTask({ title: parsed.title, kind: 'shopping', assigneeId: data.familyMembers[0]?.id || '', completed: false, dueDate: todayKey });
        showToast(parsed.label);
      } else if (parsed.kind === 'chore') {
        addFamilyTask({ title: parsed.title, kind: 'chore', assigneeId: data.familyMembers[0]?.id || '', completed: false, dueDate: todayKey });
        showToast(parsed.label);
      } else if (parsed.kind === 'journal') {
        addJournalEntry({ title: parsed.title, date: todayKey, mood: 'calm', prompt: 'Quick reflection', body: parsed.body, tags: ['quick-note'] });
        showToast(parsed.label);
      } else {
        addTask({ title: parsed.title, date: todayKey, hour: parsed.hour, duration: 1, priority: parsed.priority, category: parsed.category, completed: false, notes: '' });
        showToast(parsed.label);
      }
      return true;
    },
    [
      addAssignment,
      addBook,
      addFamilyTask,
      addJournalEntry,
      addSavingsEntry,
      addTask,
      addTransaction,
      adjustStudyHours,
      data.familyMembers,
      incrementWater,
      setActivePage,
      setYearMood,
      showToast,
      todayKey,
      updateHealthLog,
    ]
  );

  const value = useMemo<PlannerContextValue>(
    () => ({
      data,
      user,
      authReady,
      syncing,
      cloudHasData,
      activePage,
      setActivePage,
      dialHour,
      setDialHour,
      todayKey,
      toast,
      showToast,
      signIn,
      signOutUser,
      seedCloudFromLocal,
      updateSettings,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addEvent,
      updateEvent,
      deleteEvent,
      addPlan,
      updatePlan,
      deletePlan,
      addHabit,
      toggleHabitDate,
      deleteHabit,
      getHealthLog,
      updateHealthLog,
      incrementWater,
      addTransaction,
      deleteTransaction,
      addSavingsEntry,
      deleteSavingsEntry,
      addFamilyMember,
      deleteFamilyMember,
      addFamilyTask,
      toggleFamilyTask,
      deleteFamilyTask,
      clearCompletedShopping,
      addBook,
      updateBook,
      deleteBook,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      adjustStudyHours,
      addArchiveNote,
      updateArchiveNote,
      deleteArchiveNote,
      addAssignment,
      updateAssignment,
      toggleAssignment,
      deleteAssignment,
      setGratitude,
      setYearMood,
      addCalendarSticker,
      deleteCalendarSticker,
      runQuickAdd,
    }),
    [
      data,
      user,
      authReady,
      syncing,
      cloudHasData,
      activePage,
      dialHour,
      todayKey,
      toast,
      showToast,
      signIn,
      signOutUser,
      seedCloudFromLocal,
      updateSettings,
      addTask,
      updateTask,
      toggleTask,
      deleteTask,
      addEvent,
      updateEvent,
      deleteEvent,
      addPlan,
      updatePlan,
      deletePlan,
      addHabit,
      toggleHabitDate,
      deleteHabit,
      getHealthLog,
      updateHealthLog,
      incrementWater,
      addTransaction,
      deleteTransaction,
      addSavingsEntry,
      deleteSavingsEntry,
      addFamilyMember,
      deleteFamilyMember,
      addFamilyTask,
      toggleFamilyTask,
      deleteFamilyTask,
      clearCompletedShopping,
      addBook,
      updateBook,
      deleteBook,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      adjustStudyHours,
      addArchiveNote,
      updateArchiveNote,
      deleteArchiveNote,
      addAssignment,
      updateAssignment,
      toggleAssignment,
      deleteAssignment,
      setGratitude,
      setYearMood,
      addCalendarSticker,
      deleteCalendarSticker,
      runQuickAdd,
    ]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
