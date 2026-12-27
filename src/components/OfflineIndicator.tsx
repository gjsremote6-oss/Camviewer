import {WifiOff} from 'lucide-react';
import React from 'react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 right-4 lg:right-auto z-50 flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-amber-950/95 px-4 py-2.5 text-xs font-medium text-amber-100 backdrop-blur-md"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-amber-300" />
      <span>Mode offline — konfigurasi kamera tetap tersimpan di perangkat.</span>
    </div>
  );
};
