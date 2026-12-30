import { useState } from 'react';
import { Check, Copy, Download, Laptop, Share2, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { SkyThemeConfig } from '../lib/skyTheme';

interface PWAInstallButtonProps {
  theme: SkyThemeConfig;
}

const LOCAL_STEPS = [
  'Download or export this project folder to your computer (no publishing needed).',
  'Open a terminal inside that folder and install dependencies once:',
  'Build and start the local offline-ready app:',
  'Open the local URL shown (http://localhost:4173) in Chrome or Edge, then click Install App in the top bar or address bar.',
];

export function PWAInstallButton({ theme }: PWAInstallButtonProps) {
  const { canInstallNatively, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNatively) {
      const accepted = await promptInstall();
      if (!accepted) {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => setCopiedCmd((curr) => (curr === cmd ? null : curr)), 1800);
    } catch {
      // clipboard unavailable in restricted contexts
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap cursor-pointer transition-transform hover:scale-105 active:scale-95 grolan-rail-btn shrink-0"
        style={{ color: theme.textPrimary }}
        title="Install Grolan as an offline desktop app"
        aria-label="Install Grolan as a desktop app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>

      <AnimatePresence>
        {guideOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setGuideOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.18 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="grolan-install-title"
              className="relative z-10 w-full max-w-[460px] rounded-[28px] p-6 shadow-2xl border"
              style={{
                background: theme.isDark ? 'rgba(20, 26, 46, 0.96)' : 'rgba(255, 253, 248, 0.97)',
                borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(226,232,240,0.95)',
                color: theme.textPrimary,
              }}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                    style={{ background: 'linear-gradient(135deg, #ffe95a, #ff9f5a)', color: '#18181b' }}
                  >
                    <Laptop className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id="grolan-install-title" className="text-[18px] font-semibold leading-tight">
                      Install Grolan Locally
                    </h2>
                    <p className="text-[12.5px] mt-0.5" style={{ color: theme.textSecondary }}>
                      No publishing needed — works offline on your device
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                  aria-label="Close install guide"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div
                  className="rounded-2xl p-4 text-[13.5px] space-y-2 border mb-4"
                  style={{
                    background: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,248,235,0.85)',
                    borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(251,191,36,0.3)',
                  }}
                >
                  <p className="font-medium flex items-center gap-2">
                    <Share2 className="w-4 h-4" /> Add to Home Screen on iPhone / iPad
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-[13px]" style={{ color: theme.textSecondary }}>
                    <li>Tap the <strong>Share</strong> button in Safari.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> — Grolan will open fullscreen and work offline.</li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3 text-[13px]" style={{ color: theme.textSecondary }}>
                  <p className="leading-relaxed">
                    <strong style={{ color: theme.textPrimary }}>1.</strong> {LOCAL_STEPS[0]}
                  </p>
                  <div>
                    <p className="mb-1.5">
                      <strong style={{ color: theme.textPrimary }}>2.</strong> {LOCAL_STEPS[1]}
                    </p>
                    <CommandBox cmd="npm install" copied={copiedCmd === 'npm install'} onCopy={copyCommand} isDark={theme.isDark} />
                  </div>
                  <div>
                    <p className="mb-1.5">
                      <strong style={{ color: theme.textPrimary }}>3.</strong> {LOCAL_STEPS[2]}
                    </p>
                    <CommandBox
                      cmd="npm run build && npm run preview"
                      copied={copiedCmd === 'npm run build && npm run preview'}
                      onCopy={copyCommand}
                      isDark={theme.isDark}
                    />
                  </div>
                  <p className="leading-relaxed">
                    <strong style={{ color: theme.textPrimary }}>4.</strong> {LOCAL_STEPS[3]}
                  </p>
                </div>
              )}

              <div
                className="mt-4 rounded-2xl p-3 flex items-start gap-2.5 text-[12px] border"
                style={{
                  background: theme.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(241,245,249,0.85)',
                  borderColor: theme.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(226,232,240,0.9)',
                  color: theme.textSecondary,
                }}
              >
                <WifiOff className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#f97316' }} />
                <span>
                  <strong style={{ color: theme.textPrimary }}>Offline ready:</strong> Tasks, Calendar, Health, Money, Journal, Library, Study Garden, Themes, and Avatar all save directly on your device with no internet needed. Only AI Buddy &amp; AI Study Helper pause until you are back online.
                </span>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="px-4 py-2 rounded-full text-[13px] font-medium cursor-pointer transition-transform active:scale-95"
                  style={{
                    background: theme.isDark ? '#ffe029' : '#18181b',
                    color: theme.isDark ? '#18181b' : '#ffffff',
                  }}
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function CommandBox({
  cmd,
  copied,
  onCopy,
  isDark,
}: {
  cmd: string;
  copied: boolean;
  onCopy: (cmd: string) => void;
  isDark: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 font-mono text-[12px] border"
      style={{
        background: isDark ? 'rgba(10,14,26,0.75)' : 'rgba(241,245,249,0.9)',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(203,213,225,0.8)',
      }}
    >
      <code className="truncate">{cmd}</code>
      <button
        type="button"
        onClick={() => onCopy(cmd)}
        className="shrink-0 p-1 rounded-lg cursor-pointer hover:bg-black/10 dark:hover:bg-white/10"
        title="Copy command"
        aria-label={`Copy ${cmd}`}
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
