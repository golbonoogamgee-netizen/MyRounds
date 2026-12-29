import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-[#17204a] shadow-lg md:bottom-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline mode — timer &amp; routines work locally</span>
    </div>
  );
};
