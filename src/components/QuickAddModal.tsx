import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { parseQuickAdd } from '../lib/quickAdd';
import { SkyThemeConfig } from '../lib/skyTheme';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  theme: SkyThemeConfig;
}

const EXAMPLES = [
  'study calc 1.5h',
  'save $15 skipped coffee',
  'read Atomic Habits',
  'exam friday biology',
  'feeling radiant',
  'Iced matcha $5.50',
  'water',
  'note: warm sunlight felt calming today',
];

export function QuickAddModal({ open, onClose, theme }: QuickAddModalProps) {
  const { runQuickAdd, dialHour } = usePlanner();
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setText('');
    }
  }, [open]);

  const preview = useMemo(() => (text.trim() ? parseQuickAdd(text, dialHour) : null), [text, dialHour]);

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
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[14vh] p-4"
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
                Quick add anything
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
                  placeholder="Try “gym 6pm”, “coffee $4.50”, “buy milk”..."
                  className="sunny-input w-full rounded-2xl pl-11 pr-4 py-3 text-sm focus:outline-none"
                />
              </div>

              {preview && (
                <div className="text-xs px-3 py-2 rounded-xl" style={{ background: theme.accentSoft, color: theme.accent }}>
                  Ready: <span className="font-semibold">{preview.label}</span>
                </div>
              )}

              <div className="flex justify-end gap-2">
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
                  className="px-5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                  style={{ background: theme.accent, color: theme.accentText }}
                >
                  Add to planner
                </button>
              </div>
            </form>

            <div className="pt-3 border-t space-y-2" style={{ borderColor: theme.subtleBorder }}>
              <p className="text-xs" style={{ color: theme.textMuted }}>Tap an example to try:</p>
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
