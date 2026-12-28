import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AvatarReaction, DEFAULT_AVATAR_CONFIG, HumanAvatarConfig } from '../types/avatar';

interface AvatarContextValue {
  config: HumanAvatarConfig;
  updateConfig: (patch: Partial<HumanAvatarConfig>) => void;
  resetConfig: () => void;
  studioOpen: boolean;
  setStudioOpen: (open: boolean) => void;
  reaction: AvatarReaction;
  message: string | null;
  triggerReaction: (reaction: AvatarReaction, message: string, durationMs?: number) => void;
  lookingAway: boolean;
  setLookingAway: (away: boolean) => void;
  speak: (text: string) => void;
}

const STORAGE_KEY = 'grolan_human_avatar_v1';

function loadAvatar(): HumanAvatarConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AVATAR_CONFIG;
    return { ...DEFAULT_AVATAR_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AVATAR_CONFIG;
  }
}

const AvatarContext = createContext<AvatarContextValue | null>(null);

export function AvatarProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<HumanAvatarConfig>(() => loadAvatar());
  const [studioOpen, setStudioOpen] = useState(false);
  const [reaction, setReaction] = useState<AvatarReaction>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [lookingAway, setLookingAway] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  }, [config]);

  const speak = useCallback(
    (text: string) => {
      if (!config.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.pitch = Math.max(0.5, Math.min(2, config.voicePitch || 1));
        utter.rate = Math.max(0.6, Math.min(1.6, config.voiceRate || 1));
        if (config.voiceName) {
          const match = window.speechSynthesis.getVoices().find((v) => v.name === config.voiceName);
          if (match) utter.voice = match;
        }
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore speech synthesis issues
      }
    },
    [config.voiceEnabled, config.voiceName, config.voicePitch, config.voiceRate]
  );

  const triggerReaction = useCallback(
    (nextReaction: AvatarReaction, nextMessage: string, durationMs = 4200) => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setReaction(nextReaction);
      setMessage(nextMessage);
      speak(nextMessage);
      timerRef.current = window.setTimeout(() => {
        setReaction('idle');
        setMessage(null);
      }, durationMs);
    },
    [speak]
  );

  const updateConfig = useCallback((patch: Partial<HumanAvatarConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_AVATAR_CONFIG);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <AvatarContext.Provider
      value={{
        config,
        updateConfig,
        resetConfig,
        studioOpen,
        setStudioOpen,
        reaction: lookingAway ? 'lookAway' : reaction,
        message: lookingAway ? 'Not peeking! Write freely' : message,
        triggerReaction,
        lookingAway,
        setLookingAway,
        speak,
      }}
    >
      {children}
    </AvatarContext.Provider>
  );
}

export function useAvatar(): AvatarContextValue {
  const ctx = useContext(AvatarContext);
  if (!ctx) throw new Error('useAvatar must be used inside AvatarProvider');
  return ctx;
}
