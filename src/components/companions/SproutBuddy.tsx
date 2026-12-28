import { FormEvent, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Send, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import { SkyThemeConfig } from '../../lib/skyTheme';
import { useMouseEyeOffset } from '../../hooks/useMouseEyes';
import {
  askBuddyApi,
  buildBuddyContext,
  executeBuddyActions,
  speakText,
  stopSpeaking,
} from '../../lib/buddyClient';
import { playChime } from '../../lib/sound';

type FaceMood = 'happy' | 'excited' | 'surprised' | 'think' | 'calm' | 'sleepy' | 'talk';

interface ChatMsg {
  me?: boolean;
  text: string;
  actions?: string[];
  error?: boolean;
}

interface SproutBuddyProps {
  theme: SkyThemeConfig;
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

export function SproutBuddy({ theme }: SproutBuddyProps) {
  const planner = usePlanner();
  const { data, dialHour } = planner;
  const eye = useMouseEyeOffset(3.2);

  const [open, setOpen] = useState(false);
  const [face, setFace] = useState<FaceMood>('happy');
  const [bubble, setBubble] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceReplyOn, setVoiceReplyOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{ startX: number; startY: number; dx: number; dy: number; moved: boolean } | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const faceTimer = useRef<number | null>(null);
  const bubbleTimer = useRef<number | null>(null);

  const fur = data.settings.buddyColor || '#f29bab';
  const name = data.settings.displayName || 'friend';

  const setTempFace = (next: FaceMood, ms: number = 3500) => {
    setFace(next);
    if (faceTimer.current) window.clearTimeout(faceTimer.current);
    faceTimer.current = window.setTimeout(() => {
      setFace(dialHour >= 22 || dialHour < 6 ? 'sleepy' : 'happy');
    }, ms);
  };

  const sayBubble = (text: string) => {
    setBubble(text);
    if (bubbleTimer.current) window.clearTimeout(bubbleTimer.current);
    bubbleTimer.current = window.setTimeout(() => setBubble(null), 5000);
  };

  useEffect(() => {
    if (open) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (!data.settings.buddyEnabled || !data.settings.buddyRoam || open) return;
    const id = window.setInterval(() => {
      const nextX = 0.08 + Math.random() * 0.78;
      const nextY = 0.62 + Math.random() * 0.22;
      setPos({ x: nextX, y: nextY });
    }, 9000);
    return () => window.clearInterval(id);
  }, [data.settings.buddyEnabled, data.settings.buddyRoam, open]);

  if (!data.settings.buddyEnabled) return null;

  const ask = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || loading) return;
    setMessages((prev) => [...prev, { me: true, text: clean }]);
    setInput('');
    setLoading(true);
    setTempFace('think', 10000);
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
      });

      const applied = executeBuddyActions(res.actions, planner);
      setMessages((prev) => [...prev, { text: res.reply, actions: applied }]);
      setTempFace('talk', 2200);
      if (voiceReplyOn) speakText(res.reply);
      window.setTimeout(() => setTempFace('excited', 2800), 2250);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not reach AI buddy right now.';
      setMessages((prev) => [...prev, { text: msg, error: true }]);
      setTempFace('surprised', 2500);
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
        planner.showToast('Could not hear you clearly — try again.');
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
      dx: e.clientX - rect.left,
      dy: e.clientY - rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const dr = dragRef.current;
    if (!dr) return;
    if (!dr.moved && Math.hypot(e.clientX - dr.startX, e.clientY - dr.startY) > 7) {
      dr.moved = true;
      setDragging(true);
      setFace('surprised');
      setBubble(null);
    }
    if (dr.moved) {
      const nx = Math.max(0.02, Math.min(0.92, (e.clientX - dr.dx) / Math.max(1, window.innerWidth - 88)));
      const ny = Math.max(0.1, Math.min(0.86, (e.clientY - dr.dy) / Math.max(1, window.innerHeight - 108)));
      setPos({ x: nx, y: ny });
    }
  };

  const onPointerUp = () => {
    const dr = dragRef.current;
    dragRef.current = null;
    if (!dr) return;
    if (dr.moved) {
      setDragging(false);
      setTempFace('excited', 2200);
      sayBubble('Ooh, love this cozy spot!');
    } else {
      playChime('pop', data.settings.soundEnabled);
      setOpen((v) => !v);
      setBubble(null);
      setTempFace('excited', 2200);
    }
  };

  const containerStyle: React.CSSProperties = pos
    ? { left: `${pos.x * Math.max(0, window.innerWidth - 88)}px`, top: `${pos.y * Math.max(0, window.innerHeight - 108)}px` }
    : { right: '20px', bottom: '20px' };

  const isLow = pos ? pos.y < 0.25 : false;
  const isRight = pos ? pos.x > 0.5 : true;

  return (
    <>
      <div
        className={`fixed z-40 select-none ${dragging ? '' : 'transition-all duration-700 ease-out'}`}
        style={containerStyle}
      >
        <AnimatePresence>
          {bubble && !open && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.92 }}
              className={`absolute ${isLow ? 'top-28' : 'bottom-28'} ${isRight ? 'right-0' : 'left-0'} w-48 px-3.5 py-2.5 rounded-2xl sunny-glass text-xs font-medium pointer-events-none`}
              style={{ color: theme.textPrimary }}
            >
              {bubble}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Draggable Animated Sprout Avatar with Mouse-Tracking Eyes */}
        <button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-label="Chat or drag your AI Grolan Buddy"
          className={`relative w-20 h-24 touch-none cursor-grab active:cursor-grabbing focus:outline-none transition-transform ${
            dragging ? 'scale-110' : 'hover:scale-105'
          }`}
          style={{ filter: 'drop-shadow(0 8px 10px rgba(0,0,0,0.22))' }}
        >
          <span
            className="block absolute bottom-1 left-3 right-3 h-3 rounded-full blur-md opacity-70 pointer-events-none"
            style={{ background: listening ? '#f43f5e' : '#7ff0ff' }}
          />
          <svg viewBox="0 0 100 120" className="w-full h-full overflow-visible" aria-hidden="true">
            <g stroke="#4a2a33" strokeWidth="7" strokeLinecap="round">
              <path className={data.settings.buddyRoam && !dragging ? 'animate-step-a' : ''} d="M40 98v14" />
              <path className={data.settings.buddyRoam && !dragging ? 'animate-step-b' : ''} d="M60 98v14" />
            </g>
            <path d="M22 70Q6 76 10 90" fill="none" stroke={fur} strokeWidth="9" strokeLinecap="round" />
            <path
              d="M78 70Q94 76 90 90"
              fill="none"
              stroke={fur}
              strokeWidth="9"
              strokeLinecap="round"
              className={face === 'excited' || face === 'talk' ? 'animate-wave' : ''}
            />
            <g className="animate-breathe">
              <path d="M50 24Q50 8 36 6Q36 20 50 24Q52 6 68 8Q66 22 50 24" fill="#5cc49a" />
              <ellipse cx="50" cy="63" rx="34" ry="39" fill={fur} />
              <ellipse cx="50" cy="80" rx="20" ry="17" fill="#ffffff" opacity="0.4" />

              {face === 'calm' || face === 'sleepy' ? (
                <path d="M32 55q6 6 12 0M56 55q6 6 12 0" fill="none" stroke="#2d1a20" strokeWidth="3" strokeLinecap="round" />
              ) : (
                <g className="animate-blink" fill="#2d1a20">
                  <g transform={`translate(${eye.x}, ${eye.y})`}>
                    <ellipse cx="38" cy="54" rx="5" ry="7" />
                    <ellipse cx="62" cy="54" rx="5" ry="7" />
                    <circle cx="40" cy="51" r="2" fill="#fff" />
                    <circle cx="64" cy="51" r="2" fill="#fff" />
                  </g>
                </g>
              )}

              {(face === 'think' || face === 'surprised') && (
                <path
                  d="M31 43l13-2M56 41l13 2"
                  fill="none"
                  stroke="#2d1a20"
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform={face === 'surprised' ? 'translate(0,-4)' : undefined}
                />
              )}

              <circle cx="28" cy="66" r="6" fill="#e0526a" opacity="0.34" />
              <circle cx="72" cy="66" r="6" fill="#e0526a" opacity="0.34" />

              {(face === 'happy' || face === 'calm') && (
                <path d="M40 68q10 10 20 0" fill="none" stroke="#2d1a20" strokeWidth="3" strokeLinecap="round" />
              )}
              {face === 'excited' && <path d="M38 66q12 22 24 0z" fill="#8f2f42" stroke="#2d1a20" strokeWidth="2.5" strokeLinejoin="round" />}
              {(face === 'surprised' || face === 'talk') && (
                <ellipse
                  cx="50"
                  cy="72"
                  rx="6"
                  ry="7"
                  fill="#8f2f42"
                  stroke="#2d1a20"
                  strokeWidth="2.5"
                  className={face === 'talk' ? 'animate-talk' : ''}
                />
              )}
              {(face === 'think' || face === 'sleepy') && (
                <path d="M43 73q7-4 14 0" fill="none" stroke="#2d1a20" strokeWidth="3" strokeLinecap="round" />
              )}
            </g>
          </svg>
        </button>
      </div>

      {/* Floating AI Buddy Chat Drawer with Voice Input & Output */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed right-4 bottom-28 z-[90] w-[min(372px,calc(100vw-32px))] h-[min(490px,72vh)] grolan-card p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.subtleBorder }}>
              <div>
                <h3 className="text-[17px] font-medium leading-tight" style={{ color: theme.textPrimary }}>
                  Grolan Buddy AI
                </h3>
                <p className="text-[11px]" style={{ color: theme.textMuted }}>
                  Ask anything · speak or automate your day
                </p>
              </div>
              <div className="flex items-center gap-1">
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
                  {voiceReplyOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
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
                  aria-label="Clear buddy chat"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setOpen(false);
                  }}
                  className="p-1.5 rounded-xl cursor-pointer"
                  style={{ color: theme.textMuted }}
                  aria-label="Close buddy chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {messages.length === 0 && (
                <div className="sunny-glass-subtle rounded-2xl p-3 text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                  Hi {name}! Ask me anything at all — or say things like <strong>“I drank 2 cups of water”</strong>, <strong>“I spent $6 on coffee”</strong>, <strong>“I feel great today”</strong>, or <strong>“add oat milk to groceries”</strong> and I’ll update your planner automatically.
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
              {['I drank 2 cups of water', 'How is my day?', 'I spent $5 on coffee'].map((chip) => (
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
                aria-label={listening ? 'Stop listening' : 'Speak to buddy'}
                title={listening ? 'Listening… click to stop' : 'Speak to buddy'}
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
