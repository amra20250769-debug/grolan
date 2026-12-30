import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Pause, Play, RotateCcw, Sprout, Timer, X } from 'lucide-react';
import { playChime } from '../lib/sound';
import { usePlanner } from './PlannerContext';

const TIMER_STORAGE_KEY = 'grolan-global-timer-v1';

export type NotificationStatus = 'granted' | 'denied' | 'default' | 'unsupported';

export interface ActiveTimerState {
  label: string;
  subject: string;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  /** Epoch ms when timer completes if running */
  endTimestamp: number | null;
  source: 'dashboard' | 'study' | 'custom';
  completedBanner: boolean;
  startedAt: number | null;
}

interface TimerContextValue {
  timer: ActiveTimerState;
  progress: number; // 0..1 elapsed
  notificationStatus: NotificationStatus;
  requestNotificationPermission: () => Promise<NotificationStatus>;
  startTimer: (opts: { durationSec: number; label?: string; subject?: string; source?: ActiveTimerState['source'] }) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: (newDurationSec?: number) => void;
  setDuration: (durationSec: number, label?: string, subject?: string, source?: ActiveTimerState['source']) => void;
  dismissCompleted: () => void;
  restartTimer: () => void;
  onCompleteSubscribe: (cb: (info: { durationSec: number; label: string; subject: string; source: ActiveTimerState['source'] }) => void) => () => void;
}

const DEFAULT_TIMER: ActiveTimerState = {
  label: 'Focus session',
  subject: 'General',
  durationSec: 25 * 60,
  remainingSec: 25 * 60,
  running: false,
  endTimestamp: null,
  source: 'dashboard',
  completedBanner: false,
  startedAt: null,
};

function getNotifStatus(): NotificationStatus {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

function loadSavedTimer(): ActiveTimerState {
  if (typeof window === 'undefined') return DEFAULT_TIMER;
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return DEFAULT_TIMER;
    const parsed = JSON.parse(raw) as Partial<ActiveTimerState>;
    const durationSec = Math.max(60, Math.min(12 * 3600, Number(parsed.durationSec) || 25 * 60));
    if (parsed.running && typeof parsed.endTimestamp === 'number') {
      const left = Math.max(0, Math.ceil((parsed.endTimestamp - Date.now()) / 1000));
      return {
        label: String(parsed.label || 'Focus session'),
        subject: String(parsed.subject || 'General'),
        durationSec,
        remainingSec: left,
        running: left > 0,
        endTimestamp: left > 0 ? parsed.endTimestamp : null,
        source: parsed.source === 'study' || parsed.source === 'custom' ? parsed.source : 'dashboard',
        completedBanner: left === 0,
        startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
      };
    }
    return {
      ...DEFAULT_TIMER,
      ...parsed,
      durationSec,
      remainingSec: Math.max(0, Math.min(durationSec, Number(parsed.remainingSec ?? durationSec))),
      running: false,
      endTimestamp: null,
    };
  } catch {
    return DEFAULT_TIMER;
  }
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const { data, activePage, setActivePage, showToast } = usePlanner();
  const [timer, setTimer] = useState<ActiveTimerState>(loadSavedTimer);
  const [notificationStatus, setNotificationStatus] = useState<NotificationStatus>(getNotifStatus);
  const completeListeners = useRef<Set<(info: { durationSec: number; label: string; subject: string; source: ActiveTimerState['source'] }) => void>>(new Set());
  const firedCompletionRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
    } catch {
      // ignore quota issues
    }
  }, [timer]);

  const fireCompletion = useCallback(
    (snapshot: ActiveTimerState) => {
      if (snapshot.endTimestamp && firedCompletionRef.current === snapshot.endTimestamp) return;
      firedCompletionRef.current = snapshot.endTimestamp ?? Date.now();
      playChime('complete', data.settings.soundEnabled);
      showToast(`${snapshot.label} complete!`);
      if (typeof window !== 'undefined' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Grolan Timer Complete', {
            body: `${snapshot.label} (${Math.round(snapshot.durationSec / 60)} min) has finished.`,
            tag: 'grolan-timer-complete',
          });
        } catch {
          // Ignore browser restrictions in iframes/background contexts
        }
      }
      completeListeners.current.forEach((cb) =>
        cb({
          durationSec: snapshot.durationSec,
          label: snapshot.label,
          subject: snapshot.subject,
          source: snapshot.source,
        })
      );
    },
    [data.settings.soundEnabled, showToast]
  );

  // Sync timer accurately using persistent endTimestamp even after tab throttling or minimization
  useEffect(() => {
    if (!timer.running || !timer.endTimestamp) return;
    const sync = () => {
      setTimer((prev) => {
        if (!prev.running || !prev.endTimestamp) return prev;
        const left = Math.max(0, Math.ceil((prev.endTimestamp - Date.now()) / 1000));
        if (left <= 0) {
          const completed: ActiveTimerState = {
            ...prev,
            running: false,
            remainingSec: 0,
            endTimestamp: null,
            completedBanner: true,
          };
          window.setTimeout(() => fireCompletion(prev), 0);
          return completed;
        }
        if (left === prev.remainingSec) return prev;
        return { ...prev, remainingSec: left };
      });
    };
    const interval = window.setInterval(sync, 500);
    const onVis = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [timer.running, timer.endTimestamp, fireCompletion]);

  const requestNotificationPermission = useCallback(async (): Promise<NotificationStatus> => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationStatus('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationStatus(result);
      return result;
    } catch {
      const current = Notification.permission;
      setNotificationStatus(current);
      return current;
    }
  }, []);

  const setDuration = useCallback(
    (durationSec: number, label?: string, subject?: string, source?: ActiveTimerState['source']) => {
      const safe = Math.max(60, Math.min(12 * 3600, Math.round(durationSec)));
      setTimer((prev) => ({
        ...prev,
        durationSec: safe,
        remainingSec: safe,
        running: false,
        endTimestamp: null,
        completedBanner: false,
        startedAt: null,
        label: label ?? prev.label,
        subject: subject ?? prev.subject,
        source: source ?? prev.source,
      }));
    },
    []
  );

  const startTimer = useCallback(
    ({ durationSec, label = 'Focus session', subject = 'General', source = 'dashboard' }: { durationSec: number; label?: string; subject?: string; source?: ActiveTimerState['source'] }) => {
      const safe = Math.max(60, Math.min(12 * 3600, Math.round(durationSec)));
      const now = Date.now();
      firedCompletionRef.current = null;
      setTimer({
        label,
        subject,
        durationSec: safe,
        remainingSec: safe,
        running: true,
        endTimestamp: now + safe * 1000,
        source,
        completedBanner: false,
        startedAt: now,
      });
    },
    []
  );

  const pauseTimer = useCallback(() => {
    setTimer((prev) => {
      if (!prev.running || !prev.endTimestamp) return prev;
      const left = Math.max(0, Math.ceil((prev.endTimestamp - Date.now()) / 1000));
      return { ...prev, running: false, remainingSec: left, endTimestamp: null };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    setTimer((prev) => {
      if (prev.running) return prev;
      const left = prev.remainingSec > 0 ? prev.remainingSec : prev.durationSec;
      firedCompletionRef.current = null;
      return {
        ...prev,
        running: true,
        remainingSec: left,
        endTimestamp: Date.now() + left * 1000,
        completedBanner: false,
        startedAt: prev.startedAt ?? Date.now(),
      };
    });
  }, []);

  const resetTimer = useCallback((newDurationSec?: number) => {
    setTimer((prev) => {
      const dur = newDurationSec ? Math.max(60, Math.min(12 * 3600, Math.round(newDurationSec))) : prev.durationSec;
      return {
        ...prev,
        durationSec: dur,
        remainingSec: dur,
        running: false,
        endTimestamp: null,
        completedBanner: false,
        startedAt: null,
      };
    });
  }, []);

  const dismissCompleted = useCallback(() => {
    setTimer((prev) => ({ ...prev, completedBanner: false, remainingSec: prev.durationSec }));
  }, []);

  const restartTimer = useCallback(() => {
    setTimer((prev) => {
      const now = Date.now();
      firedCompletionRef.current = null;
      return {
        ...prev,
        running: true,
        remainingSec: prev.durationSec,
        endTimestamp: now + prev.durationSec * 1000,
        completedBanner: false,
        startedAt: now,
      };
    });
  }, []);

  const onCompleteSubscribe = useCallback(
    (cb: (info: { durationSec: number; label: string; subject: string; source: ActiveTimerState['source'] }) => void) => {
      completeListeners.current.add(cb);
      return () => {
        completeListeners.current.delete(cb);
      };
    },
    []
  );

  const progress = timer.durationSec > 0 ? Math.max(0, Math.min(1, 1 - timer.remainingSec / timer.durationSec)) : 0;

  const formatMini = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const showFloatingPill = timer.running && activePage !== 'today' && activePage !== 'study';

  const value = useMemo<TimerContextValue>(
    () => ({
      timer,
      progress,
      notificationStatus,
      requestNotificationPermission,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      setDuration,
      dismissCompleted,
      restartTimer,
      onCompleteSubscribe,
    }),
    [
      timer,
      progress,
      notificationStatus,
      requestNotificationPermission,
      startTimer,
      pauseTimer,
      resumeTimer,
      resetTimer,
      setDuration,
      dismissCompleted,
      restartTimer,
      onCompleteSubscribe,
    ]
  );

  return (
    <TimerContext.Provider value={value}>
      {children}

      {/* Floating Background Timer Pill across sections */}
      <AnimatePresence>
        {showFloatingPill && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            className="fixed top-4 right-1/2 translate-x-1/2 z-[75] flex items-center gap-2.5 pl-3.5 pr-2 py-1.5 rounded-full sunny-glass shadow-xl border"
            style={{ color: 'var(--sunny-text, #16181d)' }}
          >
            <button
              type="button"
              onClick={() => setActivePage(timer.source === 'study' ? 'study' : 'today')}
              className="flex items-center gap-2 cursor-pointer"
              title="Open timer"
            >
              {timer.source === 'study' ? (
                <Sprout className="w-4 h-4 text-emerald-500 animate-pulse" />
              ) : (
                <Timer className="w-4 h-4 text-amber-500 animate-pulse" />
              )}
              <span className="text-xs font-medium max-w-[120px] truncate">{timer.label}</span>
              <span className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-full bg-amber-300/90 text-slate-900">
                {formatMini(timer.remainingSec)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => (timer.running ? pauseTimer() : resumeTimer())}
              aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
              className="w-6 h-6 rounded-full flex items-center justify-center bg-black/10 hover:bg-black/20 cursor-pointer"
            >
              {timer.running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => resetTimer()}
              aria-label="Reset timer"
              className="w-6 h-6 rounded-full flex items-center justify-center bg-black/10 hover:bg-black/20 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievement-style Small White Completion Notification Box */}
      <AnimatePresence>
        {timer.completedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            role="status"
            aria-live="polite"
            className="fixed top-5 right-5 z-[120] w-[min(320px,calc(100vw-32px))] bg-white text-slate-900 rounded-2xl p-3.5 shadow-2xl border border-slate-200/90 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Bell className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold leading-tight text-slate-900 truncate">
                  {timer.label} complete!
                </p>
                <button
                  type="button"
                  onClick={dismissCompleted}
                  aria-label="Dismiss notification"
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11.5px] text-slate-500 mt-0.5 leading-snug">
                {Math.round(timer.durationSec / 60)} min done · {timer.subject}
              </p>
              <div className="flex items-center gap-1.5 mt-2.5">
                <button
                  type="button"
                  onClick={restartTimer}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                >
                  Restart
                </button>
                <button
                  type="button"
                  onClick={dismissCompleted}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </TimerContext.Provider>
  );
}

export function useGlobalTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useGlobalTimer must be used inside TimerProvider');
  return ctx;
}
