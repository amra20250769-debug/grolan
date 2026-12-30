import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { parseQuickAdd } from '../lib/quickAdd';
import { SkyThemeConfig } from '../lib/skyTheme';
import { PageId } from '../types/planner';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  theme: SkyThemeConfig;
}

const EXAMPLES = [
  'Drink 2 glasses of water',
  'Doctor appointment tomorrow at 3 PM',
  'Earn 5000 this week',
  'Study mathematics for 2 hours',
  'Read 20 pages',
  'feeling radiant',
  'money',
  'task',
];

const SUGGESTED_DESTINATIONS: { page: PageId; label: string; desc: string }[] = [
  { page: 'calendar', label: 'Calendar / Task', desc: 'Schedule as task or event' },
  { page: 'study', label: 'Study Garden', desc: 'Log study session or focus' },
  { page: 'helper', label: 'Study Helper', desc: 'Add assignment or exam' },
  { page: 'health', label: 'Health / Habit', desc: 'Water, exercise, or habit' },
  { page: 'money', label: 'Money', desc: 'Income, expense, or bill' },
  { page: 'plans', label: 'Goals & Plans', desc: 'Save as long-term goal' },
];

export function QuickAddModal({ open, onClose, theme }: QuickAddModalProps) {
  const { runQuickAdd, setActivePage, addJournalEntry, showToast, todayKey, getHealthLog } = usePlanner();
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setText('');
    }
  }, [open]);

  const preview = useMemo(() => (text.trim() ? parseQuickAdd(text) : null), [text]);
  const isAmbiguous = preview?.kind === 'task' && !/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(text) && !/\b([01]?\d|2[0-3]):[0-5]\d\b/.test(text);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (runQuickAdd(text)) {
      setText('');
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-sm flex items-start justify-center pt-[12vh] p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="sunny-glass rounded-3xl p-6 w-full max-w-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold" style={{ color: theme.textPrimary }}>
                Smart Quick Add &amp; Router
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl cursor-pointer"
                style={{ color: theme.textMuted }}
                aria-label="Close quick add"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
                <input
                  ref={inputRef}
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="e.g. “Drink 2 glasses of water”, “money”, “Doctor 3 PM”..."
                  className="sunny-input w-full rounded-2xl pl-11 pr-4 py-3 text-sm focus:outline-none"
                />
              </div>

              {preview && (
                <div className="text-xs px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2" style={{ background: theme.accentSoft, color: theme.accent }}>
                  <span>Detected: <span className="font-semibold">{preview.label}</span></span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </div>
              )}

              {isAmbiguous && text.trim().length > 2 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium" style={{ color: theme.textMuted }}>
                    Not sure where this belongs? Pick a destination:
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SUGGESTED_DESTINATIONS.map((dest) => (
                      <button
                        key={dest.page}
                        type="button"
                        onClick={() => {
                          setActivePage(dest.page);
                          showToast(`Opened ${dest.label} for “${text.trim()}”`);
                          setText('');
                          onClose();
                        }}
                        className="text-left px-3 py-2 rounded-xl border text-xs cursor-pointer hover:opacity-85"
                        style={{ borderColor: theme.subtleBorder, background: theme.subtleBg, color: theme.textPrimary }}
                      >
                        <p className="font-semibold">{dest.label}</p>
                        <p className="text-[10px] opacity-75">{dest.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                {text.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      addJournalEntry({
                        title: text.trim().slice(0, 40),
                        date: todayKey,
                        mood: getHealthLog(todayKey).mood,
                        prompt: 'Quick note',
                        body: text.trim(),
                        tags: ['note'],
                      });
                      showToast('Saved as quick note in Journal');
                      setText('');
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium sunny-glass-subtle cursor-pointer"
                    style={{ color: theme.textSecondary }}
                  >
                    Save as Note
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium sunny-glass-subtle cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ background: theme.accent, color: theme.accentText }}
                >
                  Confirm &amp; Go
                </button>
              </div>
            </form>

            <div className="pt-3 border-t space-y-2" style={{ borderColor: theme.subtleBorder }}>
              <p className="text-xs" style={{ color: theme.textMuted }}>Try intelligent phrases:</p>
              <div className="flex flex-wrap gap-1.5">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setText(ex)}
                    className="px-2.5 py-1 rounded-lg text-xs sunny-glass-subtle cursor-pointer hover:opacity-80"
                    style={{ color: theme.textSecondary }}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
