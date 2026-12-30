import { FormEvent, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookMarked,
  CalendarPlus,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Headphones,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { CozyShelfCat, FlickeringCandle } from '../components/illustrations/ShelfDecor';
import { DotMatrix } from '../components/ui/DotMatrix';
import { useAvatar } from '../context/AvatarContext';
import { usePlanner } from '../context/PlannerContext';
import { awardStudyXp } from '../lib/studyProgress';
import { ensureSharedSubject, loadSharedSubjects, SharedSubject } from '../lib/subjects';
import { SkyThemeConfig } from '../lib/skyTheme';
import { ArchiveNote } from '../types/planner';

interface ArchivePageProps {
  theme: SkyThemeConfig;
}

export type ResourceKind = 'text' | 'pdf' | 'link' | 'audio' | 'video' | 'image' | 'code';

interface MediaAttachment {
  name: string;
  mime: string;
  dataUrl: string;
}

interface ResourceMeta {
  kind: ResourceKind;
  language?: string;
}

const ARCHIVE_MEDIA_KEY = 'grolan-archive-media-v1';
const ARCHIVE_META_KEY = 'grolan-archive-meta-v2';

const RESOURCE_KINDS: { id: ResourceKind; label: string; icon: typeof FileText; accept?: string }[] = [
  { id: 'text', label: 'Text', icon: FileText },
  { id: 'pdf', label: 'PDF', icon: FileText, accept: 'application/pdf' },
  { id: 'link', label: 'Link', icon: Link2 },
  { id: 'image', label: 'Image', icon: ImageIcon, accept: 'image/*' },
  { id: 'audio', label: 'Audio', icon: Headphones, accept: 'audio/*' },
  { id: 'video', label: 'Video', icon: Video, accept: 'video/*' },
  { id: 'code', label: 'Code', icon: Code2 },
];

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
  const key = subject.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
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

function inferKind(note: ArchiveNote, media?: MediaAttachment, meta?: ResourceMeta): ResourceKind {
  if (meta?.kind) return meta.kind;
  if (media) {
    if (media.mime === 'application/pdf') return 'pdf';
    if (media.mime.startsWith('image/')) return 'image';
    if (media.mime.startsWith('audio/')) return 'audio';
    if (media.mime.startsWith('video/')) return 'video';
  }
  if (safeHref(note.url)) return 'link';
  return 'text';
}

export function ArchivePage({ theme }: ArchivePageProps) {
  const { data, todayKey, addArchiveNote, updateArchiveNote, deleteArchiveNote, addTask, showToast } = usePlanner();
  const { triggerReaction } = useAvatar();

  const [query, setQuery] = useState('');
  const [activeSubjectKey, setActiveSubjectKey] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<'ALL' | ResourceKind>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newKind, setNewKind] = useState<ResourceKind>('text');
  const [newBody, setNewBody] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newCodeLang, setNewCodeLang] = useState('javascript');
  const [newFile, setNewFile] = useState<MediaAttachment | null>(null);

  const [sharedSubjects, setSharedSubjects] = useState<SharedSubject[]>(() => loadSharedSubjects());
  const [mediaMap, setMediaMap] = useState<Record<string, MediaAttachment>>(() => {
    try {
      const raw = localStorage.getItem(ARCHIVE_MEDIA_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [metaMap, setMetaMap] = useState<Record<string, ResourceMeta>>(() => {
    try {
      const raw = localStorage.getItem(ARCHIVE_META_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try { localStorage.setItem(ARCHIVE_MEDIA_KEY, JSON.stringify(mediaMap)); } catch { /* ignore */ }
  }, [mediaMap]);
  useEffect(() => {
    try { localStorage.setItem(ARCHIVE_META_KEY, JSON.stringify(metaMap)); } catch { /* ignore */ }
  }, [metaMap]);

  // Build SUBJECT books (case-insensitive grouping!)
  const subjectBooks = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number; pinnedCount: number; palette: typeof SPINE_PALETTES[0] }>();
    const addSubjectEntry = (rawName: string) => {
      const name = rawName.trim() || 'General';
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { key, name, count: 0, pinnedCount: 0, palette: paletteForSubject(key) });
      }
      return map.get(key)!;
    };
    sharedSubjects.forEach((s) => addSubjectEntry(s.name));
    data.archiveNotes.forEach((n) => {
      const entry = addSubjectEntry(n.subject || 'General');
      entry.count += 1;
      if (n.pinned) entry.pinnedCount += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [data.archiveNotes, sharedSubjects]);

  const effectiveSubjectKey = activeSubjectKey && subjectBooks.some((s) => s.key === activeSubjectKey)
    ? activeSubjectKey
    : subjectBooks[0]?.key || null;

  const activeSubjectBook = subjectBooks.find((s) => s.key === effectiveSubjectKey) || null;

  const linksCount = useMemo(() => data.archiveNotes.filter((n) => safeHref(n.url)).length, [data.archiveNotes]);
  const pinnedCount = useMemo(() => data.archiveNotes.filter((n) => n.pinned).length, [data.archiveNotes]);

  // Resources inside the currently opened subject book (or filtered by search)
  const resourcesInSubject = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...data.archiveNotes]
      .filter((n) => {
        const sKey = (n.subject || 'General').trim().toLowerCase();
        if (effectiveSubjectKey && !q && sKey !== effectiveSubjectKey) return false;
        const kind = inferKind(n, mediaMap[n.id], metaMap[n.id]);
        if (kindFilter !== 'ALL' && kind !== kindFilter) return false;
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
  }, [data.archiveNotes, effectiveSubjectKey, kindFilter, query, mediaMap, metaMap]);

  const selectedNote: ArchiveNote | undefined =
    resourcesInSubject.find((n) => n.id === selectedId) || resourcesInSubject[0];
  const selectedMedia = selectedNote ? mediaMap[selectedNote.id] : undefined;
  const selectedMeta = selectedNote ? metaMap[selectedNote.id] : undefined;
  const selectedKind = selectedNote ? inferKind(selectedNote, selectedMedia, selectedMeta) : 'text';

  const readFileAttachment = (file: File | undefined, cb: (att: MediaAttachment) => void) => {
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      showToast('Please pick a file under 2.5 MB for local offline preview.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        cb({ name: file.name, mime: file.type || 'application/octet-stream', dataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAttachToExisting = (noteId: string, file: File | undefined) => {
    readFileAttachment(file, (att) => {
      setMediaMap((prev) => ({ ...prev, [noteId]: att }));
      const nextKind: ResourceKind =
        att.mime === 'application/pdf' ? 'pdf'
        : att.mime.startsWith('image/') ? 'image'
        : att.mime.startsWith('audio/') ? 'audio'
        : att.mime.startsWith('video/') ? 'video'
        : 'text';
      setMetaMap((prev) => ({ ...prev, [noteId]: { ...(prev[noteId] || {}), kind: nextKind } }));
      showToast(`Attached ${att.name}`);
    });
  };

  const handleStudySubject = (subjectName: string) => {
    const nowHour = new Date().getHours();
    addTask({
      title: `Study ${subjectName}`,
      date: todayKey,
      hour: Math.min(22, Math.max(8, nowHour + 1)),
      duration: 1,
      priority: 'medium',
      category: 'study',
      completed: false,
      notes: `Scheduled from Study Archive (${subjectName})`,
    });
    showToast(`Added "Study ${subjectName}" task to Today`);
  };

  const openAddResourceModal = (prefillSubject?: string) => {
    setNewSubject(prefillSubject || activeSubjectBook?.name || '');
    setNewTitle('');
    setNewKind('text');
    setNewBody('');
    setNewUrl('');
    setNewFile(null);
    setCreating(true);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const rawSubj = newSubject.trim() || 'General';
    // Case-insensitive match against existing subjects!
    const existingBook = subjectBooks.find((s) => s.key === rawSubj.toLowerCase());
    const canonicalSubject = existingBook ? existingBook.name : rawSubj;
    const validHref = safeHref(newUrl) || '';

    const id = addArchiveNote({
      title: newTitle.trim(),
      subject: canonicalSubject,
      body: newBody.trim(),
      url: validHref,
      pinned: false,
      updatedDate: todayKey,
    });
    setMetaMap((prev) => ({
      ...prev,
      [id]: { kind: newKind, language: newKind === 'code' ? newCodeLang : undefined },
    }));
    if (newFile) {
      setMediaMap((prev) => ({ ...prev, [id]: newFile }));
    }
    setSharedSubjects(ensureSharedSubject(canonicalSubject));
    setActiveSubjectKey(canonicalSubject.toLowerCase());
    setKindFilter('ALL');
    setSelectedId(id);
    setNewTitle('');
    setNewBody('');
    setNewUrl('');
    setNewFile(null);
    setCreating(false);
    awardStudyXp(15, 'notes', todayKey);
    triggerReaction('read', `Added to ${canonicalSubject} (+15 XP)!`);
    showToast(
      existingBook
        ? `Added to existing "${canonicalSubject}" book (+15 XP)`
        : `Created "${canonicalSubject}" book & added resource (+15 XP)`
    );
  };

  const copyCode = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied code snippet');
    } catch {
      showToast('Could not copy automatically');
    }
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
            Each book on the shelf is a subject containing PDFs, links, audio, video, images, text, and code.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddResourceModal()}
          className="px-5 py-2.5 rounded-full text-[13px] font-medium flex items-center gap-1.5 cursor-pointer clay-pill"
          style={{ background: theme.isDark ? '#ffe029' : '#18181b', color: theme.isDark ? '#18181b' : '#ffffff' }}
        >
          <Plus className="w-4 h-4" />
          Add Resource
        </button>
      </div>

      {/* Hero Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="clay-tile clay-matte-green p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Subject Books
          </span>
          <DotMatrix value={subjectBooks.length} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-blue p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <BookMarked className="w-4 h-4" /> Resources
          </span>
          <DotMatrix value={data.archiveNotes.length} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-purple p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Link2 className="w-4 h-4" /> Web Links
          </span>
          <DotMatrix value={linksCount} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
        <div className="clay-tile clay-matte-orange p-4 text-white min-h-[126px] flex flex-col justify-between">
          <span className="text-[12.5px] font-medium opacity-90 flex items-center gap-1.5">
            <Pin className="w-4 h-4" /> Pinned
          </span>
          <DotMatrix value={pinnedCount} dotSize={3.6} gap={1.9} color="#ffffff" />
        </div>
      </div>

      {/* Ornate Bookshelf: SUBJECTS AS BOOKS */}
      <section className="grolan-card p-5 sm:p-6 space-y-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[19px] font-medium" style={{ color: theme.textPrimary }}>
              Subject Bookshelf
            </h2>
            <p className="text-[12px]" style={{ color: theme.textMuted }}>
              Each leather-bound volume represents a subject — click a book to open all its resources
            </p>
          </div>
          {activeSubjectBook && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openAddResourceModal(activeSubjectBook.name)}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer flex items-center gap-1"
                style={{ background: activeSubjectBook.palette.base, color: '#ffffff' }}
              >
                <Plus className="w-3.5 h-3.5" /> Add to {activeSubjectBook.name}
              </button>
              <button
                type="button"
                onClick={() => handleStudySubject(activeSubjectBook.name)}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer flex items-center gap-1 bg-emerald-600 text-white"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Study
              </button>
            </div>
          )}
        </div>

        {/* Wooden Bookshelf Stage */}
        <div className="pt-6 overflow-x-auto">
          <div className="min-w-[560px] flex items-end justify-center gap-3 px-6 pb-0">
            <FlickeringCandle className="w-11 h-24 mr-3 -mb-1" />

            {subjectBooks.length === 0 ? (
              <div className="h-[172px] flex flex-col items-center justify-center px-10 text-sm italic gap-2" style={{ color: theme.textMuted }}>
                <span>No subject books yet. Add a resource to automatically place its subject on the shelf!</span>
              </div>
            ) : (
              subjectBooks.map((book, idx) => {
                const selected = effectiveSubjectKey === book.key;
                const height = 168 + ((idx * 17) % 38) + Math.min(24, book.count * 4);
                const width = Math.min(72, 48 + Math.min(24, book.count * 4));
                return (
                  <button
                    key={book.key}
                    type="button"
                    onClick={() => {
                      setActiveSubjectKey(book.key);
                      setKindFilter('ALL');
                      setSelectedId(null);
                    }}
                    title={`${book.name} · ${book.count} resources`}
                    className={`relative rounded-t-[9px] flex flex-col items-center justify-between py-3 px-1.5 text-white cursor-pointer transition-all duration-200 hover:-translate-y-4 ${
                      selected ? '-translate-y-5 -rotate-1 z-10 ring-2 ring-amber-300' : ''
                    }`}
                    style={{
                      width: `${width}px`,
                      height: `${height}px`,
                      background: `linear-gradient(90deg, ${book.palette.dark} 0%, ${book.palette.base} 28%, ${book.palette.base} 74%, ${book.palette.dark} 100%)`,
                      boxShadow: selected
                        ? '0 18px 28px -10px rgba(15,23,42,0.48), inset 0 2px 3px rgba(255,255,255,0.28)'
                        : '0 8px 16px -8px rgba(15,23,42,0.35), inset 0 1.5px 2px rgba(255,255,255,0.22)',
                    }}
                  >
                    <span className="w-full h-[3px] rounded-full opacity-80" style={{ background: book.palette.accent }} />
                    {book.pinnedCount > 0 && (
                      <span
                        className="absolute -top-0.5 right-2 w-2.5 h-7 bg-rose-500 shadow"
                        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)' }}
                      />
                    )}
                    <span
                      className="text-[12px] font-semibold tracking-wide truncate max-h-[112px] drop-shadow-sm"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                    >
                      {book.name}
                    </span>
                    <div className="w-full flex flex-col items-center gap-1">
                      <span className="w-full h-[2.5px] rounded-full opacity-75" style={{ background: book.palette.accent }} />
                      <span className="text-[10px] font-bold opacity-90 tabular-nums">{book.count}</span>
                    </div>
                  </button>
                );
              })
            )}

            <CozyShelfCat className="w-[92px] h-[64px] ml-4 -mb-1" />
          </div>
          <div
            className="h-4 rounded-full shadow-lg -mt-0.5"
            style={{
              background: 'linear-gradient(180deg, #8b5a3c 0%, #5c3823 65%, #3d2415 100%)',
              boxShadow: '0 10px 20px -8px rgba(45, 25, 10, 0.5), inset 0 2px 2px rgba(255,220,185,0.28)',
            }}
          />
        </div>
      </section>

      {/* Opened Subject Book Resources & Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Resources inside active subject */}
        <div className="lg:col-span-5 grolan-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-semibold truncate" style={{ color: theme.textPrimary }}>
              {activeSubjectBook ? `${activeSubjectBook.name} (${resourcesInSubject.length})` : 'Resources'}
            </h3>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: theme.textMuted }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search all resources & subjects..."
              className="sunny-input w-full rounded-full pl-10 pr-4 py-2 text-[13px] focus:outline-none"
            />
          </div>

          {/* Resource Type Filter Pills */}
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setKindFilter('ALL')}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
              style={
                kindFilter === 'ALL'
                  ? { background: '#18181b', color: '#ffffff' }
                  : { background: theme.subtleBg, color: theme.textSecondary }
              }
            >
              All
            </button>
            {RESOURCE_KINDS.map((rk) => (
              <button
                key={rk.id}
                type="button"
                onClick={() => setKindFilter(rk.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                style={
                  kindFilter === rk.id
                    ? { background: '#18181b', color: '#ffffff' }
                    : { background: theme.subtleBg, color: theme.textSecondary }
                }
              >
                {rk.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {resourcesInSubject.length === 0 ? (
              <div className="py-8 text-center text-xs rounded-2xl border border-dashed" style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}>
                No resources here yet. Click &ldquo;Add Resource&rdquo; to save PDFs, links, audio, video, images, text, or code!
              </div>
            ) : (
              resourcesInSubject.map((n) => {
                const pal = paletteForSubject(n.subject);
                const rk = inferKind(n, mediaMap[n.id], metaMap[n.id]);
                const rkMeta = RESOURCE_KINDS.find((r) => r.id === rk) || RESOURCE_KINDS[0];
                const RIcon = rkMeta.icon;
                const dom = safeDomain(n.url);
                const active = selectedNote?.id === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedId(n.id)}
                    className="w-full text-left rounded-2xl p-3.5 border cursor-pointer transition-all hover:scale-[1.01]"
                    style={{
                      background: active ? (theme.isDark ? 'rgba(255,255,255,0.12)' : '#ffffff') : theme.subtleBg,
                      borderColor: active ? pal.base : theme.subtleBorder,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <RIcon className="w-3.5 h-3.5 shrink-0" style={{ color: pal.base }} />
                        <p className="text-[13.5px] font-medium truncate" style={{ color: theme.textPrimary }}>
                          {n.title}
                        </p>
                      </div>
                      {n.pinned && <Pin className="w-3.5 h-3.5 text-rose-500 shrink-0" />}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                      <span className="px-2 py-0.5 rounded-full font-medium" style={{ background: `${pal.base}1f`, color: pal.base }}>
                        {rkMeta.label}
                      </span>
                      {query && <span>{n.subject}</span>}
                      {dom && <span className="truncate max-w-[130px]">{dom}</span>}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Resource Reader / Editor / Inline Preview */}
        <div className="lg:col-span-7 grolan-card p-6 space-y-4">
          {selectedNote ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span
                      className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white"
                      style={{ background: paletteForSubject(selectedNote.subject).base }}
                    >
                      {selectedNote.subject}
                    </span>
                    <select
                      value={selectedKind}
                      onChange={(e) => {
                        const k = e.target.value as ResourceKind;
                        setMetaMap((prev) => ({ ...prev, [selectedNote.id]: { ...(prev[selectedNote.id] || {}), kind: k } }));
                      }}
                      className="px-2.5 py-0.5 rounded-full text-[11px] font-medium sunny-input outline-none"
                    >
                      {RESOURCE_KINDS.map((rk) => (
                        <option key={rk.id} value={rk.id}>{rk.label}</option>
                      ))}
                    </select>
                  </div>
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
                    title="Pin resource"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteArchiveNote(selectedNote.id);
                      setSelectedId(null);
                      showToast('Removed resource');
                    }}
                    className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer text-rose-500 hover:bg-rose-50"
                    title="Delete resource"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Resource Link */}
              <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl" style={{ background: theme.subtleBg }}>
                <Link2 className="w-4 h-4 shrink-0 text-sky-600" />
                <input
                  type="url"
                  value={selectedNote.url}
                  onChange={(e) => updateArchiveNote(selectedNote.id, { url: e.target.value, updatedDate: todayKey })}
                  placeholder="Optional resource link (https://...)"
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
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Inline Media Attachment */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer flex items-center gap-1.5" style={{ background: theme.subtleBg, color: theme.textPrimary }}>
                    <Paperclip className="w-3.5 h-3.5" />
                    Attach PDF / Image / Audio / Video
                    <input
                      type="file"
                      accept="application/pdf,image/*,audio/*,video/*"
                      className="hidden"
                      onChange={(e) => handleAttachToExisting(selectedNote.id, e.target.files?.[0])}
                    />
                  </label>
                  {selectedKind === 'code' && (
                    <button
                      type="button"
                      onClick={() => void copyCode(selectedNote.body)}
                      className="px-3 py-1.5 rounded-full text-[11.5px] font-medium cursor-pointer flex items-center gap-1.5 bg-violet-600 text-white"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy code
                    </button>
                  )}
                  {selectedMedia && (
                    <button
                      type="button"
                      onClick={() => setMediaMap((prev) => {
                        const copy = { ...prev };
                        delete copy[selectedNote.id];
                        return copy;
                      })}
                      className="text-[11px] text-rose-500 cursor-pointer ml-auto"
                    >
                      Remove file
                    </button>
                  )}
                </div>

                {selectedMedia && (
                  <div className="rounded-2xl p-3 border" style={{ background: theme.subtleBg, borderColor: theme.subtleBorder }}>
                    <p className="text-[11.5px] font-medium mb-2 flex items-center gap-1.5" style={{ color: theme.textPrimary }}>
                      <FileText className="w-3.5 h-3.5" /> {selectedMedia.name}
                    </p>
                    {selectedMedia.mime.startsWith('image/') && (
                      <img src={selectedMedia.dataUrl} alt={selectedMedia.name} className="max-h-72 rounded-xl object-contain mx-auto" />
                    )}
                    {selectedMedia.mime === 'application/pdf' && (
                      <iframe src={selectedMedia.dataUrl} title={selectedMedia.name} className="w-full h-72 rounded-xl border-0 bg-white" />
                    )}
                    {selectedMedia.mime.startsWith('audio/') && (
                      <audio controls src={selectedMedia.dataUrl} className="w-full" />
                    )}
                    {selectedMedia.mime.startsWith('video/') && (
                      <video controls src={selectedMedia.dataUrl} className="w-full max-h-72 rounded-xl" />
                    )}
                  </div>
                )}
              </div>

              {/* Code OR Text Content Area */}
              {selectedKind === 'code' ? (
                <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-950">
                  <div className="px-3.5 py-2 flex items-center justify-between text-[11px] text-slate-300 border-b border-slate-800">
                    <span className="font-mono uppercase tracking-wider">{selectedMeta?.language || 'code'}</span>
                    <input
                      type="text"
                      value={selectedMeta?.language || ''}
                      onChange={(e) =>
                        setMetaMap((prev) => ({
                          ...prev,
                          [selectedNote.id]: { kind: 'code', language: e.target.value },
                        }))
                      }
                      placeholder="Language (js, py, sql...)"
                      className="bg-slate-800 text-slate-200 rounded px-2 py-0.5 text-[11px] w-32 outline-none"
                    />
                  </div>
                  <textarea
                    rows={10}
                    value={selectedNote.body}
                    onChange={(e) => updateArchiveNote(selectedNote.id, { body: e.target.value, updatedDate: todayKey })}
                    placeholder="// Paste or write your code snippet here..."
                    spellCheck={false}
                    className="w-full p-4 font-mono text-[13px] leading-relaxed bg-slate-950 text-emerald-300 resize-none focus:outline-none"
                  />
                </div>
              ) : (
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
              )}

              <div className="flex items-center justify-between text-[11.5px]" style={{ color: theme.textMuted }}>
                <span className="flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-500" /> Auto-saved · Updated {selectedNote.updatedDate}
                </span>
              </div>
            </>
          ) : (
            <div className="py-16 text-center text-sm" style={{ color: theme.textMuted }}>
              Select a subject book on the shelf or add a new resource.
            </div>
          )}
        </div>
      </div>

      {/* Add Resource Modal (asks for Subject, merges case-insensitively!) */}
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
              className="grolan-card max-w-md w-full p-6 space-y-3.5 max-h-[90vh] overflow-y-auto"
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

              <div>
                <label className="block text-[11.5px] font-medium mb-1" style={{ color: theme.textSecondary }}>
                  Subject book (adds to existing regardless of UPPER/lowercase, or creates new)
                </label>
                <input
                  type="text"
                  required
                  list="archive-subjects-datalist"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder="e.g. Tech, Biology, Maths"
                  className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                <datalist id="archive-subjects-datalist">
                  {subjectBooks.map((s) => (
                    <option key={s.key} value={s.name} />
                  ))}
                </datalist>
                {newSubject.trim() && (() => {
                  const match = subjectBooks.find((s) => s.key === newSubject.trim().toLowerCase());
                  return (
                    <p className="text-[11px] mt-1 font-medium" style={{ color: match ? '#059669' : '#2563eb' }}>
                      {match
                        ? `✓ Will add inside existing "${match.name}" book`
                        : `+ Will create a new "${newSubject.trim()}" book on the shelf`}
                    </p>
                  );
                })()}
              </div>

              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Resource title (e.g. React Hooks Cheatsheet)"
                className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />

              {/* Resource Type Selector */}
              <div className="flex flex-wrap gap-1.5">
                {RESOURCE_KINDS.map((rk) => {
                  const Icon = rk.icon;
                  const active = newKind === rk.id;
                  return (
                    <button
                      key={rk.id}
                      type="button"
                      onClick={() => setNewKind(rk.id)}
                      className="px-2.5 py-1.5 rounded-full text-[11.5px] font-medium flex items-center gap-1 cursor-pointer"
                      style={
                        active
                          ? { background: '#18181b', color: '#ffffff' }
                          : { background: theme.subtleBg, color: theme.textSecondary }
                      }
                    >
                      <Icon className="w-3 h-3" /> {rk.label}
                    </button>
                  );
                })}
              </div>

              {(newKind === 'link' || newKind === 'text') && (
                <input
                  type="url"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="Web link (https://...)"
                  className="sunny-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              )}

              {(newKind === 'pdf' || newKind === 'image' || newKind === 'audio' || newKind === 'video') && (
                <div className="rounded-xl border border-dashed p-3 text-center" style={{ borderColor: theme.subtleBorder }}>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
                    <Paperclip className="w-3.5 h-3.5" />
                    {newFile ? newFile.name : `Choose ${newKind.toUpperCase()} file (max 2.5MB)`}
                    <input
                      type="file"
                      accept={RESOURCE_KINDS.find((r) => r.id === newKind)?.accept}
                      className="hidden"
                      onChange={(e) => readFileAttachment(e.target.files?.[0], setNewFile)}
                    />
                  </label>
                </div>
              )}

              {newKind === 'code' && (
                <input
                  type="text"
                  value={newCodeLang}
                  onChange={(e) => setNewCodeLang(e.target.value)}
                  placeholder="Code language (e.g. python, javascript, html)"
                  className="sunny-input w-full rounded-xl px-3.5 py-2 text-xs font-mono"
                />
              )}

              <textarea
                rows={newKind === 'code' ? 5 : 4}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder={newKind === 'code' ? '// Paste your code here...' : 'Notes, summary, or description...'}
                className={`w-full rounded-xl px-3.5 py-2.5 text-sm resize-none ${
                  newKind === 'code' ? 'font-mono bg-slate-950 text-emerald-300 border border-slate-700' : 'sunny-input'
                }`}
              />

              <button
                type="submit"
                className="w-full py-2.5 rounded-full text-sm font-medium bg-[#18181b] text-white cursor-pointer"
              >
                Save to Subject Book (+15 XP)
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
