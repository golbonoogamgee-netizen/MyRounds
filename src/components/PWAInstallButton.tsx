import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenInstallView: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onOpenInstallView }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        onOpenInstallView();
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    onOpenInstallView();
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#2f4fd6] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2540b5] active:scale-[0.98] dark:bg-[#4a68e8] dark:hover:bg-[#3c59d4]"
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0" />
        )}
        <span>Install app</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#10152e]/60 p-4 backdrop-blur-xs sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Install on iPhone or iPad"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-[#17204a] shadow-2xl dark:bg-[#1a2142] dark:text-[#eef1ff]">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-2xl font-bold leading-tight">
                Install on iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close instructions"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d5daea] text-[#5a6387] hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#a7afd4] dark:hover:bg-[#10152e]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#5a6387] dark:text-[#a7afd4]">
              <li>1. Tap the Share button in the Safari toolbar.</li>
              <li>2. Scroll down and tap Add to Home Screen.</li>
              <li>3. Tap Add to launch MyRounds full screen like an app.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full rounded-xl bg-[#2f4fd6] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2540b5] dark:bg-[#4a68e8]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
