import { WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-5 left-4 z-[60] flex items-center gap-2 rounded-full px-3.5 py-2 text-[12px] font-medium shadow-lg border"
          style={{
            background: 'rgba(255, 247, 237, 0.95)',
            borderColor: 'rgba(251, 146, 60, 0.45)',
            color: '#9a3412',
            backdropFilter: 'blur(14px)',
          }}
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline — logging saved locally (AI paused)</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
