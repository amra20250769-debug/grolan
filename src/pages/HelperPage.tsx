import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Loader2, Mic, MicOff, Plus, Send, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import {
  askBuddyApi,
  buildBuddyContext,
  executeBuddyActions,
  speakText,
  stopSpeaking,
} from '../lib/buddyClient';
import { awardStudyXp } from '../lib/studyProgress';
import { ensureSharedSubject, loadSharedSubjects, recordSubjectStudy, SharedSubject } from '../lib/subjects';
import { SkyThemeConfig } from '../lib/skyTheme';
import { StudyAssignment, TutorMascot, TutorTone } from '../types/planner';

interface HelperPageProps {
  theme: SkyThemeConfig;
}

const MASCOT_OPTIONS: { id: TutorMascot; label: string }[] = [
  { id: 'owl', label: 'Owl' },
  { id: 'cat', label: 'Cat' },
  { id: 'robot', label: 'Robot' },
  { id: 'wizard', label: 'Wizard' },
];

const MASCOT_COLORS = ['#3b82b6', '#8d6bc4', '#5aa878', '#d97a54', '#cf628f'];

const TONE_OPTIONS: { id: TutorTone; label: string }[] = [
  { id: 'coach', label: 'Warm coach' },
  { id: 'strict', label: 'Focused captain' },
  { id: 'quiz', label: 'Quiz buddy' },
];

function MascotAvatar({ kind, color }: { kind: TutorMascot; color: string }) {
  return (
    <svg viewBox="0 0 110 110" className="w-24 h-24 shrink-0 animate-breathe" aria-label={`${kind} study mascot`}>
      <ellipse cx="55" cy="96" rx="28" ry="6" fill="rgba(0,0,0,0.12)" />
      {kind === 'owl' && (
        <g>
          <path d="M32 34 L26 16 L44 28 Z" fill={color} />
          <path d="M78 34 L84 16 L66 28 Z" fill={color} />
          <ellipse cx="55" cy="60" rx="30" ry="34" fill={color} />
          <ellipse cx="55" cy="68" rx="18" ry="20" fill="rgba(255,255,255,0.28)" />
          <circle cx="43" cy="48" r="10" fill="#fffdf7" />
          <circle cx="67" cy="48" r="10" fill="#fffdf7" />
          <circle cx="43" cy="48" r="4.5" fill="#1e2433" className="animate-blink" />
          <circle cx="67" cy="48" r="4.5" fill="#1e2433" className="animate-blink" />
          <path d="M50 56 L60 56 L55 66 Z" fill="#f5b841" />
        </g>
      )}
      {kind === 'cat' && (
        <g>
          <path d="M30 42 L26 16 L48 30 Z" fill={color} />
          <path d="M80 42 L84 16 L62 30 Z" fill={color} />
          <path d="M32 38 L30 23 L44 32 Z" fill="#ffd2dc" />
          <path d="M78 38 L80 23 L66 32 Z" fill="#ffd2dc" />
          <ellipse cx="55" cy="64" rx="32" ry="29" fill={color} />
          <circle cx="43" cy="56" r="4.5" fill="#1e2433" className="animate-blink" />
          <circle cx="67" cy="56" r="4.5" fill="#1e2433" className="animate-blink" />
          <path d="M52 63 L58 63 L55 67 Z" fill="#ff9eb5" />
          <path d="M48 70 Q55 75 62 70" stroke="#1e2433" strokeWidth="2" strokeLinecap="round" fill="none" />
          <line x1="20" y1="62" x2="36" y2="64" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
          <line x1="74" y1="64" x2="90" y2="62" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'robot' && (
        <g>
          <line x1="55" y1="28" x2="55" y2="14" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="55" cy="12" r="5" fill="#ffd55c" />
          <rect x="24" y="28" width="62" height="58" rx="18" fill={color} />
          <rect x="34" y="40" width="42" height="24" rx="9" fill="#182338" />
          <circle cx="45" cy="52" r="5" fill="#7ce8ff" className="animate-blink" />
          <circle cx="65" cy="52" r="5" fill="#7ce8ff" className="animate-blink" />
          <rect x="44" y="72" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.65)" />
        </g>
      )}
      {kind === 'wizard' && (
        <g>
          <path d="M55 6 L84 40 L26 40 Z" fill={color} />
          <ellipse cx="55" cy="40" rx="38" ry="8" fill={color} />
          <circle cx="55" cy="24" r="3" fill="#ffe178" />
          <circle cx="55" cy="64" rx="26" ry="26" fill="#f7dfcb" />
          <circle cx="46" cy="59" r="3.6" fill="#1e2433" className="animate-blink" />
          <circle cx="64" cy="59" r="3.6" fill="#1e2433" className="animate-blink" />
          <path d="M48 68 Q55 74 62 68" stroke="#8a5a44" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M36 74 Q55 94 74 74" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" opacity={0.9} />
        </g>
      )}
    </svg>
  );
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

interface ChatMsg {
  id: string;
  from: 'bot' | 'user';
  text: string;
  actions?: string[];
  error?: boolean;
}

type HelperTab = 'assignments' | 'quests' | 'exams';

interface OfflineCard {
  id: string;
  subject: string;
  q: string;
  a: string;
}

const HELPER_META_KEY = 'grolan-helper-meta-v1';
const OFFLINE_CARDS_KEY = 'grolan-offline-study-cards-v1';

export function HelperPage({ theme }: HelperPageProps) {
  const planner = usePlanner();
  const { data, todayKey, updateSettings, addAssignment, toggleAssignment, deleteAssignment, showToast } = planner;
  const { tutorName, tutorMascot, tutorColor, tutorTone } = data.settings;

  const [helperTab, setHelperTab] = useState<HelperTab>('assignments');
  const [mascotExpanded, setMascotExpanded] = useState(false);
  const [sharedSubjects, setSharedSubjects] = useState<SharedSubject[]>(() => loadSharedSubjects());
  const [itemKindMap, setItemKindMap] = useState<Record<string, HelperTab>>(() => {
    try {
      const raw = localStorage.getItem(HELPER_META_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [offlineCards, setOfflineCards] = useState<OfflineCard[]>(() => {
    try {
      const raw = localStorage.getItem(OFFLINE_CARDS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cardQ, setCardQ] = useState('');
  const [cardA, setCardA] = useState('');
  const [cardSubj, setCardSubj] = useState('');
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [bonusXp, setBonusXp] = useState(0);

  useEffect(() => {
    try { localStorage.setItem(HELPER_META_KEY, JSON.stringify(itemKindMap)); } catch { /* ignore */ }
  }, [itemKindMap]);
  useEffect(() => {
    try { localStorage.setItem(OFFLINE_CARDS_KEY, JSON.stringify(offlineCards)); } catch { /* ignore */ }
  }, [offlineCards]);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);
  const [voiceOut, setVoiceOut] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      from: 'bot',
      text: `Hi! I'm ${tutorName}. I work online AND offline — ask what to study first, run a weekly review, log water, or practice flashcards below to earn XP.`,
    },
  ]);

  const completedCount = data.assignments.filter((a) => a.done).length;
  const xp = completedCount * 25 + bonusXp;
  const level = Math.floor(xp / 100) + 1;

  const filteredAssignments = useMemo(() => {
    return data.assignments.filter((a) => {
      const kind = itemKindMap[a.id] || 'assignments';
      return kind === helperTab;
    });
  }, [data.assignments, itemKindMap, helperTab]);

  const columns = useMemo(() => {
    const rescue: StudyAssignment[] = [];
    const week: StudyAssignment[] = [];
    const later: StudyAssignment[] = [];
    const conquered: StudyAssignment[] = [];

    filteredAssignments.forEach((a) => {
      if (a.done) {
        conquered.push(a);
        return;
      }
      const d = daysUntil(a.dueDate);
      if (d !== null && d <= 2) rescue.push(a);
      else if (d !== null && d <= 7) week.push(a);
      else later.push(a);
    });

    return [
      { key: 'rescue', label: 'Rescue now', items: rescue, color: '#df6565', hint: 'Due within 2 days' },
      { key: 'week', label: 'This week', items: week, color: '#e09a43', hint: 'Due in 3–7 days' },
      { key: 'later', label: 'Later', items: later, color: '#3b82b6', hint: 'More than a week out' },
      { key: 'done', label: 'Conquered', items: conquered, color: '#56a874', hint: '+25 XP each' },
    ];
  }, [filteredAssignments]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const subj = subject.trim() || 'General';
    const beforeIds = new Set(data.assignments.map((a) => a.id));
    addAssignment({
      title: title.trim(),
      subject: subj,
      dueDate,
      done: false,
    });
    setSharedSubjects(ensureSharedSubject(subj));
    try {
      const raw = localStorage.getItem('grolan-helper-pending-kind');
      const map = raw ? JSON.parse(raw) : {};
      map[title.trim().toLowerCase()] = helperTab;
      localStorage.setItem('grolan-helper-pending-kind', JSON.stringify(map));
    } catch { /* ignore */ }
    void beforeIds;
    setTitle('');
    setDueDate('');
    showToast(`Added to ${helperTab === 'exams' ? 'Examinations' : helperTab === 'quests' ? 'Quests' : 'Assignments'}`);
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem('grolan-helper-pending-kind');
      if (!raw) return;
      const pending = JSON.parse(raw) as Record<string, HelperTab>;
      let changed = false;
      const next = { ...itemKindMap };
      data.assignments.forEach((a) => {
        const key = a.title.toLowerCase();
        if (pending[key] && !next[a.id]) {
          next[a.id] = pending[key];
          delete pending[key];
          changed = true;
        }
      });
      if (changed) {
        setItemKindMap(next);
        localStorage.setItem('grolan-helper-pending-kind', JSON.stringify(pending));
      }
    } catch { /* ignore */ }
  }, [data.assignments, itemKindMap]);

  const handleAddOfflineCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardQ.trim() || !cardA.trim()) return;
    const subj = cardSubj.trim() || 'General';
    setOfflineCards((prev) => [
      ...prev,
      { id: `oc-${Date.now()}`, subject: subj, q: cardQ.trim(), a: cardA.trim() },
    ]);
    setSharedSubjects(ensureSharedSubject(subj));
    setCardQ('');
    setCardA('');
    showToast(`Saved flashcard in ${subj}`);
  };

  const handlePracticeAward = (kind: 'flashcards' | 'mcq' | 'quiz' | 'matching' | 'explanation' | 'written', xpGain: number) => {
    const active = offlineCards[activeCardIdx % Math.max(1, offlineCards.length)];
    awardStudyXp(xpGain, kind, todayKey);
    if (active) setSharedSubjects(recordSubjectStudy(active.subject, xpGain, 0));
    setBonusXp((b) => b + xpGain);
    showToast(`+${xpGain} XP (${kind}) earned!`);
  };

  const sendTutorMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;
    const history = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: (m.from === 'user' ? 'user' : 'model') as 'user' | 'model', text: m.text }));

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, from: 'user', text }]);
    setChatInput('');
    setSending(true);
    try {
      const result = await askBuddyApi({
        message: text,
        history,
        context: buildBuddyContext(planner),
        persona: 'tutor',
        tutorName,
        tutorTone,
      });
      const executed = executeBuddyActions(result.actions, planner);
      const replyText = result.reply || (executed.length ? `Done! ${executed.join(', ')}.` : 'All set.');
      setMessages((prev) => [
        ...prev,
        { id: `b-${Date.now() + 1}`, from: 'bot', text: replyText, actions: executed },
      ]);
      if (voiceOut) speakText(replyText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not reach AI tutor.';
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now() + 1}`, from: 'bot', text: msg, error: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleMic = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((e: { results: { 0: { 0: { transcript: string } } } }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      showToast('Voice input is not supported in this browser.');
      return;
    }
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      const transcript = e.results?.[0]?.[0]?.transcript || '';
      if (transcript.trim()) {
        setChatInput(transcript);
        void sendTutorMessage(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    void sendTutorMessage(chatInput);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight" style={{ color: theme.textPrimary }}>
            Study Helper
          </h1>
          <p className="text-sm mt-1" style={{ color: theme.textSecondary }}>
            Customize your study mascot, earn Scholar XP, and conquer upcoming assignments by urgency.
          </p>
        </div>

        <div className="flex items-center gap-5">
          <div>
            <div className="text-xs" style={{ color: theme.textMuted }}>Scholar XP</div>
            <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: theme.accent }}>
              {xp} XP
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.textMuted }}>Level</div>
            <div className="font-display text-2xl font-semibold tabular-nums" style={{ color: theme.textPrimary }}>
              Lv. {level}
            </div>
          </div>
        </div>
      </div>

      {/* Mascot Studio + Coach Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 sunny-glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMascotExpanded((v) => !v)}
              title="Tap to customize study mascot"
              className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer transition-transform hover:scale-105"
              style={{ background: theme.subtleBg }}
            >
              <div className="scale-[0.65]">
                <MascotAvatar kind={tutorMascot} color={tutorColor} />
              </div>
            </button>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-medium block" style={{ color: theme.textMuted }}>
                  Companion Name
                </label>
                <button
                  type="button"
                  onClick={() => setMascotExpanded((v) => !v)}
                  className="text-[10.5px] font-medium cursor-pointer"
                  style={{ color: theme.accent }}
                >
                  {mascotExpanded ? 'Hide looks' : 'Customize'}
                </button>
              </div>
              <input
                type="text"
                value={tutorName}
                onChange={(e) => updateSettings({ tutorName: e.target.value.slice(0, 24) })}
                className="w-full px-3 py-2 rounded-xl text-sm font-semibold border outline-none"
                style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
              />
              <div className="text-[11px] tabular-nums" style={{ color: theme.textMuted }}>
                {xp % 100}/100 XP to Level {level + 1}
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: theme.subtleBg }}>
                <motion.div
                  className="h-full rounded-full"
                  initial={false}
                  animate={{ width: `${xp % 100}%` }}
                  style={{ background: tutorColor }}
                />
              </div>
            </div>
          </div>

          {mascotExpanded && <div className="space-y-3 pt-1">
            <div>
              <div className="text-[11px] font-medium mb-1.5" style={{ color: theme.textMuted }}>Mascot</div>
              <div className="grid grid-cols-4 gap-1.5">
                {MASCOT_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateSettings({ tutorMascot: m.id })}
                    className="py-1.5 rounded-xl text-xs font-medium border cursor-pointer"
                    style={{
                      background: tutorMascot === m.id ? theme.accent : theme.subtleBg,
                      borderColor: tutorMascot === m.id ? theme.accent : theme.subtleBorder,
                      color: tutorMascot === m.id ? theme.accentText : theme.textSecondary,
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium mb-1.5" style={{ color: theme.textMuted }}>Color</div>
                <div className="flex items-center gap-2">
                  {MASCOT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateSettings({ tutorColor: c })}
                      className="w-6 h-6 rounded-full cursor-pointer border-2 transition-transform hover:scale-110"
                      style={{
                        background: c,
                        borderColor: tutorColor === c ? theme.textPrimary : 'transparent',
                      }}
                      aria-label={`Choose color ${c}`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-medium mb-1.5" style={{ color: theme.textMuted }}>Style</div>
                <div className="flex items-center gap-1">
                  {TONE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateSettings({ tutorTone: t.id })}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                      style={{
                        background: tutorTone === t.id ? theme.accentSoft : theme.subtleBg,
                        color: tutorTone === t.id ? theme.accent : theme.textSecondary,
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>}
        </div>

        {/* Interactive Coach Chat */}
        <div className="lg:col-span-7 sunny-glass rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-h-[260px]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display text-base font-semibold flex items-center gap-2" style={{ color: theme.textPrimary }}>
              <Sparkles className="w-4 h-4" style={{ color: theme.accent }} />
              Chat with {tutorName}
            </h2>
            <div className="flex items-center gap-1.5 flex-wrap">
              {['What should I study first?', 'Quiz me', 'Add 2 cups water'].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendTutorMessage(prompt)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer disabled:opacity-50"
                  style={{ background: theme.subtleBg, borderColor: theme.subtleBorder, color: theme.textSecondary }}
                >
                  {prompt}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOut;
                  setVoiceOut(next);
                  if (!next) stopSpeaking();
                }}
                aria-label={voiceOut ? 'Mute tutor voice' : 'Enable tutor voice'}
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{
                  background: voiceOut ? theme.accentSoft : theme.subtleBg,
                  borderColor: voiceOut ? theme.accent : theme.subtleBorder,
                  color: voiceOut ? theme.accent : theme.textSecondary,
                }}
              >
                {voiceOut ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 mb-3 flex-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.from === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className="max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed"
                  style={{
                    background: m.error
                      ? 'rgba(239,68,68,0.14)'
                      : m.from === 'user'
                        ? theme.accent
                        : theme.subtleBg,
                    color: m.error
                      ? '#dc2626'
                      : m.from === 'user'
                        ? theme.accentText
                        : theme.textPrimary,
                  }}
                >
                  {m.text}
                </div>
                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {m.actions.map((a, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800"
                      >
                        ✓ {a}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {tutorName} is thinking...
              </div>
            )}
          </div>

          <form onSubmit={sendChat} className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? 'Stop voice input' : 'Speak to tutor'}
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer border transition-colors ${listening ? 'animate-pulse' : ''}`}
              style={{
                background: listening ? '#ef4444' : theme.subtleBg,
                borderColor: listening ? '#ef4444' : theme.subtleBorder,
                color: listening ? '#ffffff' : theme.textSecondary,
              }}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Ask ${tutorName} anything or speak to log actions...`}
              className="flex-1 px-3.5 py-2.5 rounded-xl text-xs border outline-none"
              style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
            />
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              style={{ background: theme.accent, color: theme.accentText }}
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      </div>

      {/* Assignments / Quests / Examinations Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-full sunny-glass-subtle">
          {([
            { id: 'assignments', label: 'Assignments' },
            { id: 'quests', label: 'Quests' },
            { id: 'exams', label: 'Examinations' },
          ] as { id: HelperTab; label: string }[]).map((t) => {
            const active = helperTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setHelperTab(t.id)}
                className="px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all"
                style={
                  active
                    ? { background: theme.accent, color: theme.accentText }
                    : { color: theme.textSecondary }
                }
              >
                {t.label}
              </button>
            );
          })}
        </div>
        {sharedSubjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {sharedSubjects.slice(0, 5).map((s) => (
              <span key={s.id} className="px-2.5 py-1 rounded-full font-medium" style={{ background: theme.subtleBg, color: theme.textSecondary }}>
                <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: s.color }} />
                {s.name} · {s.xp} XP
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Add Assignment / Quest */}
      <form onSubmit={handleAdd} className="sunny-glass rounded-3xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add assignment, exam, or study quest..."
          className="sm:col-span-5 px-3.5 py-2.5 rounded-xl text-sm border outline-none"
          style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
          required
        />
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="sm:col-span-3 px-3.5 py-2.5 rounded-xl text-sm border outline-none"
          style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="sm:col-span-2 px-3 py-2.5 rounded-xl text-xs border outline-none tabular-nums"
          style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
        />
        <button
          type="submit"
          className="sm:col-span-2 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          style={{ background: theme.accent, color: theme.accentText }}
        >
          <Plus className="w-3.5 h-3.5" /> Add Quest
        </button>
      </form>

      {/* 4-Column Quest Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((col) => (
          <div key={col.key} className="sunny-glass rounded-3xl p-4 flex flex-col min-h-[220px]">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-display text-sm font-semibold flex items-center gap-2" style={{ color: theme.textPrimary }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: col.color }} />
                {col.label}
              </h3>
              <span className="text-xs font-semibold tabular-nums" style={{ color: theme.textMuted }}>
                {col.items.length}
              </span>
            </div>
            <p className="text-[11px] mb-3" style={{ color: theme.textMuted }}>{col.hint}</p>

            <div className="space-y-2 flex-1">
              {col.items.length === 0 ? (
                <div className="text-xs py-6 text-center rounded-2xl border border-dashed" style={{ borderColor: theme.subtleBorder, color: theme.textMuted }}>
                  Clear
                </div>
              ) : (
                col.items.map((item) => {
                  const d = daysUntil(item.dueDate);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl border transition-all group"
                      style={{ background: theme.subtleBg, borderColor: theme.subtleBorder }}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => toggleAssignment(item.id)}
                          className="mt-0.5 cursor-pointer shrink-0"
                          aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                        >
                          {item.done ? (
                            <CheckCircle2 className="w-4 h-4" style={{ color: '#56a874' }} />
                          ) : (
                            <Circle className="w-4 h-4" style={{ color: theme.textMuted }} />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div
                            className={`text-xs font-semibold leading-snug ${item.done ? 'line-through opacity-60' : ''}`}
                            style={{ color: theme.textPrimary }}
                          >
                            {item.title}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 mt-1 text-[11px]" style={{ color: theme.textMuted }}>
                            <span>{item.subject}</span>
                            {d !== null && !item.done && (
                              <span className="font-medium tabular-nums" style={{ color: d <= 2 ? '#df6565' : theme.textSecondary }}>
                                {d < 0 ? `${Math.abs(d)}d late` : d === 0 ? 'Today' : `${d}d left`}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteAssignment(item.id)}
                          className="opacity-50 hover:opacity-100 cursor-pointer shrink-0"
                          aria-label="Delete assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" style={{ color: theme.textMuted }} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Offline Practice Studio (Works 100% Without Internet) */}
      <section className="sunny-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold" style={{ color: theme.textPrimary }}>
              Offline Study Studio
            </h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Flashcards, quick recall, and multi-method XP — works completely offline.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {([
              { kind: 'mcq', label: '+15 XP MCQ' },
              { kind: 'quiz', label: '+20 XP Quiz' },
              { kind: 'matching', label: '+15 XP Match' },
              { kind: 'explanation', label: '+20 XP Explain' },
              { kind: 'written', label: '+25 XP Written' },
            ] as const).map((m) => (
              <button
                key={m.kind}
                type="button"
                onClick={() => handlePracticeAward(m.kind, m.kind === 'written' ? 25 : m.kind === 'quiz' || m.kind === 'explanation' ? 20 : 15)}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer border"
                style={{ background: theme.subtleBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddOfflineCard} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={cardSubj}
            onChange={(e) => setCardSubj(e.target.value)}
            placeholder="Subject"
            className="sm:col-span-2 px-3 py-2 rounded-xl text-xs border outline-none"
            style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
          />
          <input
            type="text"
            value={cardQ}
            onChange={(e) => setCardQ(e.target.value)}
            placeholder="Question / prompt..."
            className="sm:col-span-4 px-3 py-2 rounded-xl text-xs border outline-none"
            style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
          />
          <input
            type="text"
            value={cardA}
            onChange={(e) => setCardA(e.target.value)}
            placeholder="Answer / explanation..."
            className="sm:col-span-4 px-3 py-2 rounded-xl text-xs border outline-none"
            style={{ background: theme.inputBg, borderColor: theme.subtleBorder, color: theme.textPrimary }}
          />
          <button
            type="submit"
            className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ background: theme.accent, color: theme.accentText }}
          >
            Add Card
          </button>
        </form>

        {offlineCards.length > 0 && (() => {
          const card = offlineCards[activeCardIdx % offlineCards.length];
          return (
            <div className="flex flex-col sm:flex-row items-stretch gap-3">
              <button
                type="button"
                onClick={() => setCardFlipped((f) => !f)}
                className="flex-1 rounded-2xl p-5 text-left border cursor-pointer transition-transform active:scale-[0.99]"
                style={{ background: theme.subtleBg, borderColor: theme.accent }}
              >
                <p className="text-[10.5px] uppercase tracking-wider font-semibold" style={{ color: theme.textMuted }}>
                  {card.subject} · {cardFlipped ? 'Answer' : 'Question'} (tap to flip)
                </p>
                <p className="text-sm font-medium mt-2" style={{ color: theme.textPrimary }}>
                  {cardFlipped ? card.a : card.q}
                </p>
              </button>
              <div className="flex sm:flex-col gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => {
                    handlePracticeAward('flashcards', 10);
                    setCardFlipped(false);
                    setActiveCardIdx((i) => (i + 1) % offlineCards.length);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
                >
                  Got it (+10 XP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardFlipped(false);
                    setActiveCardIdx((i) => (i + 1) % offlineCards.length);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-medium border cursor-pointer"
                  style={{ borderColor: theme.subtleBorder, color: theme.textSecondary }}
                >
                  Next card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfflineCards((prev) => prev.filter((c) => c.id !== card.id));
                    setCardFlipped(false);
                  }}
                  className="px-3 py-1.5 rounded-xl text-[11px] text-rose-500 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })()}
      </section>
    </div>
  );
}
