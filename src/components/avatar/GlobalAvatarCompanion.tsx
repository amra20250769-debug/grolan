import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Mic, MicOff, Palette, Send, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { useAvatar } from '../../context/AvatarContext';
import { usePlanner } from '../../context/PlannerContext';
import {
  askBuddyApi,
  buildBuddyContext,
  executeBuddyActions,
  speakText,
  stopSpeaking,
} from '../../lib/buddyClient';
import { playChime } from '../../lib/sound';
import { SkyThemeConfig } from '../../lib/skyTheme';
import { HumanAvatar } from './HumanAvatar';

interface ChatMsg {
  me?: boolean;
  text: string;
  actions?: string[];
  error?: boolean;
}

interface SpeechRecEvent {
  results: ArrayLike<{ 0: { transcript: string } }>;
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function GlobalAvatarCompanion({ theme }: { theme: SkyThemeConfig }) {
  const planner = usePlanner();
  const { data } = planner;
  const { config, reaction, message, setStudioOpen, lookingAway, triggerReaction } = useAvatar();

  const active = reaction !== 'idle' || Boolean(message);
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceReplyOn, setVoiceReplyOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const userName = data.settings.displayName || 'friend';

  useEffect(() => {
    if (chatOpen) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatOpen, loading]);

  const ask = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;
    setMessages((prev) => [...prev, { me: true, text: clean }]);
    setInput('');
    setLoading(true);
    playChime('clay', data.settings.soundEnabled);

    try {
      const history = messages
        .filter((m) => !m.error)
        .slice(-8)
        .map((m) => ({ role: (m.me ? 'user' : 'model') as 'user' | 'model', text: m.text }));

      const res = await askBuddyApi({
        message: clean,
        history,
        context: buildBuddyContext(planner),
        persona: 'buddy',
        tutorName: config.name,
      });

      const applied = executeBuddyActions(res.actions, planner);
      setMessages((prev) => [...prev, { text: res.reply, actions: applied }]);
      triggerReaction('wave', '');
      if (voiceReplyOn) speakText(res.reply);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not reach assistant right now.';
      setMessages((prev) => [...prev, { text: msg, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      planner.showToast('Voice input is not supported in this browser.');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript.trim()) {
          void ask(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        planner.showToast('Could not hear clearly — try again.');
      };
      rec.onend = () => setListening(false);
      recRef.current = rec;
      setListening(true);
      playChime('pop', data.settings.soundEnabled);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    if (dragRef.current.moved) {
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 56, dragRef.current.origX + dx)),
        y: Math.max(8, Math.min(window.innerHeight - 56, dragRef.current.origY + dy)),
      });
    }
  };

  const onPointerUp = () => {
    const moved = dragRef.current?.moved;
    dragRef.current = null;
    if (!moved) {
      playChime('pop', data.settings.soundEnabled);
      setChatOpen((v) => !v);
    }
  };

  const stylePos: React.CSSProperties = pos
    ? { left: pos.x, top: pos.y, position: 'fixed' }
    : { right: 16, bottom: 80, position: 'fixed' };

  return (
    <>
      <div style={stylePos} className="z-[60] flex flex-col items-end pointer-events-none select-none">
        <AnimatePresence>
          {message && !chatOpen && (
            <motion.div
              key={message}
              initial={{ opacity: 0, y: 6, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.92 }}
              className="mb-2 max-w-[210px] rounded-2xl rounded-br-md px-3 py-2 text-[11.5px] font-medium shadow-xl border pointer-events-auto"
              style={{
                background: theme.isDark ? 'rgba(20, 26, 48, 0.96)' : 'rgba(255, 255, 255, 0.98)',
                borderColor: theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(226, 232, 240, 0.95)',
                color: theme.textPrimary,
              }}
            >
              {message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Avatar permanently remains small (48px), draggable, opens AI chat on click */}
        <motion.button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          title={`Click to chat with ${config.name}, or drag to move`}
          aria-label={`Open AI chat with ${config.name}`}
          className="pointer-events-auto w-[48px] h-[48px] rounded-full p-0.5 flex items-end justify-center overflow-hidden shadow-xl border-2 cursor-grab active:cursor-grabbing touch-none"
          style={{
            background: config.bgColor,
            borderColor: chatOpen || active ? '#facc15' : 'rgba(255,255,255,0.92)',
            boxShadow: lookingAway
              ? '0 10px 22px -6px rgba(124, 58, 237, 0.45)'
              : '0 10px 24px -10px rgba(24, 24, 48, 0.34)',
          }}
        >
          <HumanAvatar config={config} reaction={reaction} size={40} fullBody={false} />
        </motion.button>
      </div>

      {/* AI Chat Panel with Customize Avatar Button inside */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed right-4 bottom-[140px] z-[95] w-[min(372px,calc(100vw-32px))] h-[min(480px,68vh)] grolan-card p-4 flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.subtleBorder }}>
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-8 h-8 rounded-full overflow-hidden flex items-end justify-center shrink-0 border"
                  style={{ background: config.bgColor, borderColor: 'rgba(255,255,255,0.85)' }}
                >
                  <HumanAvatar config={config} reaction={reaction} size={28} fullBody={false} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[15.5px] font-semibold leading-tight truncate" style={{ color: theme.textPrimary }}>
                    {config.name} AI
                  </h3>
                  <p className="text-[10.5px] truncate" style={{ color: theme.textMuted }}>
                    Ask anything · automate your day
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setStudioOpen(true)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  style={{ background: theme.accent, color: theme.accentText }}
                  title="Customize avatar"
                >
                  <Palette className="w-3 h-3" /> Customize
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (voiceReplyOn) stopSpeaking();
                    setVoiceReplyOn((v) => !v);
                  }}
                  className="p-1.5 rounded-xl cursor-pointer transition-colors"
                  style={{
                    background: voiceReplyOn ? theme.accentSoft : 'transparent',
                    color: voiceReplyOn ? theme.textPrimary : theme.textMuted,
                  }}
                  title={voiceReplyOn ? 'Mute spoken replies' : 'Speak replies aloud'}
                  aria-label="Toggle voice output"
                >
                  {voiceReplyOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setMessages([]);
                  }}
                  className="p-1.5 rounded-xl cursor-pointer opacity-70 hover:opacity-100"
                  style={{ color: theme.textMuted }}
                  title="Clear chat"
                  aria-label="Clear chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setChatOpen(false);
                  }}
                  className="p-1.5 rounded-xl cursor-pointer"
                  style={{ color: theme.textMuted }}
                  aria-label="Close chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {messages.length === 0 && (
                <div className="sunny-glass-subtle rounded-2xl p-3 text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                  Hi {userName}! I&apos;m {config.name}. Ask me anything — or say <strong>“I drank 2 cups of water”</strong>, <strong>“How is my day?”</strong>, or <strong>“add study task 5pm”</strong> and I&apos;ll help right away (works offline too!).
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex flex-col gap-1 ${m.me ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      m.me ? '' : 'sunny-glass-subtle'
                    }`}
                    style={
                      m.me
                        ? { background: theme.accent, color: theme.accentText }
                        : m.error
                          ? { background: '#fee2e2', color: '#991b1b' }
                          : { color: theme.textPrimary }
                    }
                  >
                    {m.text}
                    {!m.me && !m.error && (
                      <button
                        type="button"
                        onClick={() => speakText(m.text)}
                        className="ml-2 inline-flex align-middle opacity-60 hover:opacity-100 cursor-pointer"
                        aria-label="Read reply aloud"
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {m.actions.map((act, aIdx) => (
                        <span
                          key={aIdx}
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800"
                        >
                          ✓ {act}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="max-w-[70%] rounded-2xl px-3.5 py-2 text-xs sunny-glass-subtle" style={{ color: theme.textMuted }}>
                  Thinking…
                </div>
              )}
              <div ref={logEndRef} />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['I drank 2 cups of water', 'How is my day?', 'Give me a study tip'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void ask(chip)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium sunny-glass-subtle cursor-pointer hover:opacity-85 clay-pill"
                  style={{ color: theme.textSecondary }}
                >
                  {chip}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex gap-1.5 items-center">
              <button
                type="button"
                onClick={toggleMic}
                aria-label={listening ? 'Stop listening' : 'Speak'}
                title={listening ? 'Listening… click to stop' : 'Voice input'}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all clay-pill ${
                  listening ? 'bg-rose-500 text-white animate-pulse' : ''
                }`}
                style={listening ? undefined : { background: theme.subtleBg, color: theme.textPrimary }}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={listening ? 'Listening…' : 'Ask or command anything…'}
                className="sunny-input flex-1 rounded-full px-3.5 py-2 text-xs focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-9 h-9 rounded-full cursor-pointer flex items-center justify-center shrink-0 disabled:opacity-50 clay-pill"
                style={{ background: theme.accent, color: theme.accentText }}
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
