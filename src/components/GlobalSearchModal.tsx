import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Calendar, FolderArchive, GraduationCap, Grid, HeartPulse, Home, Mountain, PenLine, Plus, Search, Sprout, Users, Wallet, X } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SkyThemeConfig } from '../lib/skyTheme';
import { PageId } from '../types/planner';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  theme: SkyThemeConfig;
  onOpenQuickAdd: () => void;
}

const SECTIONS: { id: PageId; label: string; keywords: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Dashboard', keywords: 'home today widgets workload focus timer mood sleep', icon: Home },
  { id: 'calendar', label: 'Calendar & Tasks', keywords: 'events schedule tasks deadlines month week day', icon: Calendar },
  { id: 'plans', label: 'Goals & Plans', keywords: 'vision board trips milestones roadmap dreams', icon: Mountain },
  { id: 'health', label: 'Health & Habits', keywords: 'water bottle sleep steps exercise gym habits mood history', icon: HeartPulse },
  { id: 'money', label: 'Money & Finance', keywords: 'income budget bills subscriptions savings expenses', icon: Wallet },
  { id: 'study', label: 'Study Garden', keywords: 'timer tree streak rest pass forest xp badges', icon: Sprout },
  { id: 'archive', label: 'Archive Shelf', keywords: 'subjects pdf notes audio video links past papers', icon: FolderArchive },
  { id: 'helper', label: 'Study Helper', keywords: 'exams assignments quiz flashcards mcq tutor mascot', icon: GraduationCap },
  { id: 'library', label: 'Library', keywords: 'books reading languages vocabulary flashcards', icon: BookOpen },
  { id: 'journal', label: 'Journal & Future', keywords: 'diary prompts stickers writing reflection gratitude', icon: PenLine },
  { id: 'year', label: 'Year Dots', keywords: 'pixels annual mood tracker year overview', icon: Grid },
  { id: 'family', label: 'Family', keywords: 'chores household members shared schedule', icon: Users },
];

export function GlobalSearchModal({ open, onClose, theme, onOpenQuickAdd }: GlobalSearchModalProps) {
  const { data, setActivePage } = usePlanner();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: { key: string; group: string; title: string; subtitle: string; page: PageId }[] = [];

    SECTIONS.forEach((sec) => {
      if (!q || sec.label.toLowerCase().includes(q) || sec.keywords.includes(q)) {
        out.push({ key: `sec-${sec.id}`, group: 'Section', title: sec.label, subtitle: 'Open workspace section', page: sec.id });
      }
    });

    if (q) {
      data.tasks
        .filter((t) => t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((t) => out.push({ key: `tk-${t.id}`, group: 'Task', title: t.title, subtitle: `${t.date} · ${t.completed ? 'Done' : 'Pending'}`, page: 'calendar' }));

      data.events
        .filter((e) => e.title.toLowerCase().includes(q) || e.location.toLowerCase().includes(q))
        .slice(0, 6)
        .forEach((e) => out.push({ key: `ev-${e.id}`, group: 'Event', title: e.title, subtitle: `${e.date}${e.location ? ` · ${e.location}` : ''}`, page: 'calendar' }));

      data.plans
        .filter((p) => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((p) => out.push({ key: `pl-${p.id}`, group: 'Goal', title: p.title, subtitle: `${p.progress}% · ${p.status}`, page: 'plans' }));

      data.journalEntries
        .filter((j) => j.title.toLowerCase().includes(q) || j.body.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((j) => out.push({ key: `jr-${j.id}`, group: 'Note', title: j.title, subtitle: j.date, page: 'journal' }));

      data.archiveNotes
        .filter((n) => n.title.toLowerCase().includes(q) || n.subject.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((n) => out.push({ key: `an-${n.id}`, group: 'Study Note', title: n.title, subtitle: n.subject, page: 'archive' }));

      data.assignments
        .filter((a) => a.title.toLowerCase().includes(q) || a.subject.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((a) => out.push({ key: `as-${a.id}`, group: 'Assignment', title: a.title, subtitle: `${a.subject}${a.dueDate ? ` · Due ${a.dueDate}` : ''}`, page: 'helper' }));

      data.books
        .filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((b) => out.push({ key: `bk-${b.id}`, group: 'Book', title: b.title, subtitle: b.author, page: 'library' }));

      data.habits
        .filter((h) => h.title.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((h) => out.push({ key: `hb-${h.id}`, group: 'Habit', title: h.title, subtitle: 'View in Health & Habits', page: 'health' }));
    }

    return out.slice(0, 24);
  }, [query, data]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-sm flex items-start justify-center pt-[10vh] p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            onClick={(e) => e.stopPropagation()}
            className="sunny-glass rounded-3xl p-4 sm:p-5 w-full max-w-xl max-h-[80vh] flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search sections, tasks, events, goals, notes, subjects..."
                  className="sunny-input w-full rounded-full pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: theme.subtleBg, color: theme.textSecondary }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              {results.length === 0 ? (
                <div className="text-center py-6 space-y-3">
                  <p className="text-sm" style={{ color: theme.textMuted }}>No matches found for “{query}”.</p>
                  <button
                    type="button"
                    onClick={onOpenQuickAdd}
                    className="px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Create “{query}” with Quick Add
                  </button>
                </div>
              ) : (
                results.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActivePage(item.page);
                      onClose();
                    }}
                    className="w-full px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-85 transition-opacity"
                    style={{ background: theme.subtleBg }}
                  >
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>{item.title}</p>
                      <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>{item.group} · {item.subtitle}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 opacity-60" style={{ color: theme.textSecondary }} />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
