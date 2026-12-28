import { AnimatePresence, motion } from 'framer-motion';
import { useAvatar } from '../../context/AvatarContext';
import { SkyThemeConfig } from '../../lib/skyTheme';
import { HumanAvatar } from './HumanAvatar';

export function GlobalAvatarCompanion({ theme }: { theme: SkyThemeConfig }) {
  const { config, reaction, message, setStudioOpen, lookingAway } = useAvatar();
  const active = reaction !== 'idle' || Boolean(message);

  return (
    <div className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-[60] flex flex-col items-end pointer-events-none">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            className="mb-2 max-w-[210px] rounded-2xl rounded-br-md px-3.5 py-2 text-[12px] font-medium shadow-xl border pointer-events-auto"
            style={{
              background: theme.isDark ? 'rgba(20, 26, 48, 0.95)' : 'rgba(255, 255, 255, 0.96)',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(226, 232, 240, 0.9)',
              color: theme.textPrimary,
            }}
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setStudioOpen(true)}
        whileHover={{ scale: 1.08, y: -3 }}
        whileTap={{ scale: 0.95 }}
        title={`Customize ${config.name} (Avatar Studio)`}
        aria-label="Open Avatar Studio"
        className="pointer-events-auto w-[68px] h-[68px] rounded-[24px] p-1 flex items-end justify-center overflow-hidden shadow-2xl border-2 cursor-pointer transition-all"
        style={{
          background: config.bgColor,
          borderColor: active ? '#facc15' : 'rgba(255,255,255,0.92)',
          boxShadow: lookingAway
            ? '0 14px 28px -8px rgba(124, 58, 237, 0.45)'
            : '0 16px 32px -12px rgba(24, 24, 48, 0.34)',
        }}
      >
        <HumanAvatar config={config} reaction={reaction} size={56} fullBody={false} />
      </motion.button>
    </div>
  );
}
