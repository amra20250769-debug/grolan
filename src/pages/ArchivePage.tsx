import { FormEvent, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookMarked,
  Check,
  ExternalLink,
  Link2,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CozyShelfCat, FlickeringCandle } from '../components/illustrations/ShelfDecor';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { awardStudyXp } from '../lib/studyProgress';
import { SkyThemeConfig } from '../lib/skyTheme';
import { ArchiveNote } from '../types/planner';

interface ArchivePageProps {
  theme: SkyThemeConfig;
}

const SPINE_PALETTES = [
  { base: '#2563eb', dark: '#1e3a8a', accent: '#fde047' },
  { base: '#059669', dark: '#064e3b', accent: '#fef08a' },
  { base: '#e11d48', dark: '#881337', accent: '#fed7aa' },
  { base: '#7c3aed', dark: '#4c1d95', accent: '#f5d0fe' },
  { base: '#d97706', dark: '#78350f', accent: '#fef3c7' },
  { base: '#0891b2', dark: '#164e63', accent: '#cffafe' },
  { base: '#be185d', dark: '#831843', accent: '#fbcfe8' },
  { base: '#4f46e5', dark: '#312e81', accent: '#e0e7ff' },
];

function paletteForSubject(subject: string) {
  let hash = 0;
  for (let i = 0; i < subject.length; i++) hash = (hash * 31 + subject.charCodeAt(i)) | 0;
  return SPINE_PALETTES[Math.abs(hash) % SPINE_PALETTES.length];
}

function safeDomain(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function safeHref(rawUrl: string): string | null {
  try {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;
    const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export function ArchivePage({ theme }: ArchivePageProps) {
  const { data, todayKey, addArchiveNote, updateArchiveNote, deleteArchiveNote, showToast } = usePlanner();
  const { triggerReaction } = useAvatar();
  const [query, setQuery] = useState('');
  const [activeSubject, setActiveSubject] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(data.archiveNotes[0]?.id || null);

  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Biology');
  const [newBody, setNewBody] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const subjects = useMemo(() => {
    const map = new Map<string, number>();
    data.archiveNotes.forEach((n) => {
      const s = n.subject || 'General';
      map.set(s, (map.get(s) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count, palette: paletteForSubject(name) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [data.archiveNotes]);

  const linksCount = useMemo(() => data.archiveNotes.filter((n) => safeHref(n.url)).length, [data.archiveNotes]);
  const pinnedCount = useMemo(() => data.archiveNotes.filter((n) => n.pinned).length, [data.archiveNotes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.archiveNotes]
      .filter((n) => {
        if (activeSubject !== 'ALL' && n.subject !== activeSubject) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.subject.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          n.url.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedDate.localeCompare(a.updatedDate);
      });
  }, [data.archiveNotes, activeSubject, query]);

  const selectedNote: ArchiveNote | undefined = data.archiveNotes.find((n) => n.id === selectedId) || filtered[0];

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const validHref = safeHref(newUrl) || '';
    const id = addArchiveNote({
      title: newTitle.trim(),
      subject: newSubject.trim() || 'General',
      body: newBody.trim(),
      url: validHref,
      pinned: false,
      updatedDate: todayKey,
    });
    setSelectedId(id);
    setNewTitle('');
    setNewBody('');
    setNewUrl('');
    setCreating(false);
    awardStudyXp(15, 'notes', todayKey);
    triggerReaction('read', 'Archived & earned +15 XP!');
    showToast('Saved to Study Archive (+15 XP)');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[36px] sm:text-[42px] font-medium tracking-tight leading-none" style={{ color: theme.textPrimary }}>
            Study Archive
          </h1>
          <p className="text-[14px] mt-1.5" style={{ color: theme.textMuted }}>
            Embossed bookshelf of notes, research links, and pinned study guides.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="px-5 py-2.5 rounded-full text-[13px] font-medium flex items-center gap-1.5 cursor-pointer clay-pill"
          style={{ background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }}
        >
          <Plus className="w-4 h-4" />
          Add Resource
        </button>
      </div>

      {/* Hero Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="clay-tile clay-matte-blue p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <BookMarked className="w-4 h-4" /> Saved Notes
          </span>
          <DotMatrix value={data.archiveNotes.length} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-purple p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Link2 className="w-4 h-4" /> Web Links
          </span>
          <DotMatrix value={linksCount} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-green p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Subjects
          </span>
          <DotMatrix value={subjects.length} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-orange p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Pin className="w-4 h-4" /> Pinned
          </span>
          <DotMatrix value={pinnedCount} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
      </div>

      {/* Ornate Bookshelf with Embossed Spines, Brass Bands, Flickering Candle & Cozy Cat */}
      <section className="grolan-card p-5 sm:p-6 space-y-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-medium" style={{ color: theme.textPrimary }}>
              Resource Bookshelf
            </h2>
            <p className="text-[12px]" style={{ color: theme.textMuted }}>
              Tap any leather-bound spine to pull that note or saved link off the shelf
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSubject('ALL')}
              className="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all"
              style={
                activeSubject === 'ALL'
                  ? { background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }
                  : { background: theme.subtleBg, color: theme.textSecondary }
              }
            >
              All ({data.archiveNotes.length})
            </button>
            {subjects.map((sub) => (
              <button
                key={sub.name}
                type="button"
                onClick={() => setActiveSubject(sub.name)}
                className="px-3 py-1 rounded-full text-[12px] font-medium cursor-pointer transition-all"
                style={
                  activeSubject === sub.name
                    ? { background: sub.palette.base, color: '#ffffff' }
                    : { background: theme.subtleBg, color: theme.textSecondary }
                }
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>

        {/* Wooden Bookshelf Stage */}
        <div className="pt-6 overflow-x-auto">
          <div className="min-w-[600px] flex items-end justify-center gap-2 px-6 pb-0">
            {/* Flickering Brass Candle */}
            <FlickeringCandle className="w-11 h-24 mr-3 -mb-1" />

            {filtered.length === 0 ? (
              <div className="h-[168px] flex items-center justify-center px-10 text-sm italic" style={{ color: theme.textMuted }}>
                No volumes on this shelf yet. Add a note or link!
              </div>
            ) : (
              filtered.map((note, idx) => {
                const pal = paletteForSubject(note.subject);
                const selected = selectedNote?.id === note.id;
                const height = 166 + ((idx * 19) % 44) + (note.pinned ? 14 : 0);
                const width = note.body.length > 160 ? 52 : note.url ? 48 : 42;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    title={`${note.title} · ${note.subject}`}
                    className={`relative rounded-t-[8px] flex flex-col items-center justify-between py-3 px-1 text-white cursor-pointer transition-all duration-200 hover:-translate-y-4 ${
                      selected ? '-translate-y-5 -rotate-2 z-10 ring-2 ring-amber-300' : ''
                    }`}
                    style={{
                      width: `${width}px`,
                      height: `${height}px`,
                      background: `linear-gradient(90deg, ${pal.dark} 0%, ${pal.base} 28%, ${pal.base} 74%, ${pal.dark} 100%)`,
                      boxShadow: selected
                        ? '0 18px 28px -10px rgba(15,23,42,0.48), inset 0 2px 3px rgba(255,255,255,0.28)'
                        : '0 8px 16px -8px rgba(15,23,42,0.35), inset 0 1.5px 2px rgba(255,255,255,0.22)',
                    }}
                  >
                    {/* Embossed gold top band */}
                    <span className="w-full h-[3px] rounded-full opacity-80" style={{ background: pal.accent }} />
                    {/* Ribbon bookmark for pinned notes */}
                    {note.pinned && (
                      <span
                        className="absolute -top-0.5 right-2 w-2.5 h-7 bg-rose-500 shadow"
                        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)' }}
                      />
                    )}
                    {/* Brass title plate */}
                    <span
                      className="text-[11px] font-semibold tracking-wide truncate max-h-[112px] drop-shadow-sm"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                    >
                      {note.title}
                    </span>
                    {/* Bottom embossed gold band + link dot */}
                    <div className="w-full flex flex-col items-center gap-1">
                      <span className="w-full h-[2.5px] rounded-full opacity-75" style={{ background: pal.accent }} />
                      {safeHref(note.url) && <Link2 className="w-3 h-3 opacity-90" />}
                    </div>
                  </button>
                );
              })
            )}

            {/* Cozy Curled Cat Sleeping on Shelf */}
            <CozyShelfCat className="w-[92px] h-[64px] ml-4 -mb-1" />
          </div>
          {/* Rich Walnut Wood Plank */}
          <div
            className="h-4 rounded-full shadow-lg -mt-0.5"
            style={{
              background: 'linear-gradient(180deg, #8b5a3c 0%, #5c3823 65%, #3d2415 100%)',
              boxShadow: '0 10px 20px -8px rgba(45, 25, 10, 0.5), inset 0 2px 2px rgba(255,220,185,0.28)',
            }}
          />
        </div>
      </section>

      {/* Search + Two-column Notes Reader & List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 grolan-card p-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes, subjects, or links..."
              className="sunny-input w-full rounded-full pl-10 pr-4 py-2.5 text-[13px] focus:outline-none"
            />
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filtered.map((n) => {
              const pal = paletteForSubject(n.subject);
              const dom = safeDomain(n.url);
              const active = selectedNote?.id === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className="w-full text-left rounded-2xl p-3.5 border cursor-pointer transition-all hover:scale-[1.01]"
                  style={{
                    background: active
                      ? theme.isDark
                        ? 'rgba(255,255,255,0.12)'
                        : '#ffffff'
                      : theme.subtleBg,
                    borderColor: active ? pal.base : theme.subtleBorder,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: pal.base }} />
                      <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>
                        {n.title}
                      </p>
                    </div>
                    {n.pinned && <Pin className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                    <span>{n.subject}</span>
                    {dom && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 truncate max-w-[140px]">
                        {dom}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Reader / Editor */}
        <div className="lg:col-span-7 grolan-card p-6 space-y-4">
          {selectedNote ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <span
                    className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white mb-2"
                    style={{ background: paletteForSubject(selectedNote.subject).base }}
                  >
                    {selectedNote.subject}
                  </span>
                  <input
                    type="text"
                    value={selectedNote.title}
                    onChange={(e) => updateArchiveNote(selectedNote.id, { title: e.target.value, updatedDate: todayKey })}
                    className="w-full text-[22px] font-semibold bg-transparent focus:outline-none"
                    style={{ color: theme.textPrimary }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateArchiveNote(selectedNote.id, { pinned: !selectedNote.pinned })}
                    className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                    style={{
                      background: selectedNote.pinned ? '#ffe4e6' : theme.subtleBg,
                      color: selectedNote.pinned ? '#e11d48' : theme.textSecondary,
                    }}
                    title="Pin to front of shelf"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteArchiveNote(selectedNote.id);
                      setSelectedId(null);
                      showToast('Removed from archive');
                    }}
                    className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer text-rose-500 hover:bg-rose-50"
                    title="Delete note"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Saved Resource Link */}
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl" style={{ background: theme.subtleBg }}>
                <Link2 className="w-4 h-4 shrink-0 text-sky-600" />
                <input
                  type="url"
                  value={selectedNote.url}
                  onChange={(e) => updateArchiveNote(selectedNote.id, { url: e.target.value, updatedDate: todayKey })}
                  placeholder="Attach a resource link (https://...)"
                  className="flex-1 min-w-[180px] bg-transparent text-[13px] focus:outline-none"
                  style={{ color: theme.textPrimary }}
                />
                {safeHref(selectedNote.url) && (
                  <a
                    href={safeHref(selectedNote.url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-sky-600 text-white flex items-center gap-1 shrink-0"
                  >
                    Open
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <textarea
                rows={9}
                value={selectedNote.body}
                onChange={(e) => updateArchiveNote(selectedNote.id, { body: e.target.value, updatedDate: todayKey })}
                placeholder="Write notes, key formulas, citations, or summaries..."
                className="w-full rounded-2xl p-4 text-[14px] leading-relaxed resize-none focus:outline-none border"
                style={{
                  background: theme.inputBg,
                  borderColor: theme.subtleBorder,
                  color: theme.textPrimary,
                }}
              />

              <div className="flex items-center justify-between text-[11.5px]" style={{ color: theme.textMuted }}>
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-500" /> Auto-saved · Updated {selectedNote.updatedDate}
                </span>
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-sm" style={{ color: theme.textMuted }}>
              Select a book spine from the shelf or add a new resource.
            </div>
          )}
        </div>
      </div>

      {/* Add Resource Modal */}
      <AnimatePresence>
        {creating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCreating(false)}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreate}
              className="grolan-card max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[19px] font-medium" style={{ color: theme.textPrimary }}>
                  Add Study Resource
                </h3>
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.subtleBg }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Resource title (e.g. Cellular Respiration Notes)"
                className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject spine (e.g. Biology, Calculus, History)"
                className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Optional web link (https://...)"
                className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              <textarea
                rows={4}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Summary, key formulas, or takeaways..."
                className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm resize-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full text-sm font-medium bg-[#18181b] text-white cursor-pointer"
              >
                Place on Shelf (+15 XP)
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
