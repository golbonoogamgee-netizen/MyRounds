import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  Download,
  ExternalLink,
  FileCode2,
  Package,
  Smartphone,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const AndroidInstallPanel: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [copiedUrl, setCopiedUrl] = useState(false);

  const currentUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section aria-labelledby="android-install-heading" className="space-y-5">
      <div className="rounded-2xl border border-[#d5daea] bg-white p-5 sm:p-6 dark:border-[#303963] dark:bg-[#1a2142]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="android-install-heading"
              className="font-display text-3xl font-bold leading-none text-[#17204a] dark:text-[#eef1ff]"
            >
              Install on Android
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#5a6387] dark:text-[#a7afd4]">
              This environment cannot compile a native binary APK directly, so MyRounds is ready in
              three working ways: install directly as an offline app, download the Capacitor APK
              build kit, or package this URL with PWABuilder.
            </p>
          </div>
          <img
            src="/pwa-192x192.png"
            alt="MyRounds app icon"
            className="hidden h-14 w-14 shrink-0 rounded-2xl sm:block"
          />
        </div>

        {/* Option 1: Direct Android Install */}
        <div className="mt-6 border-t border-[#d5daea] pt-5 dark:border-[#303963]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-[#17204a] dark:text-[#eef1ff]">
                1. Instant install (recommended, works offline)
              </h3>
              <p className="mt-1 text-sm text-[#5a6387] dark:text-[#a7afd4]">
                {isInstalled
                  ? 'MyRounds is already installed on this device.'
                  : isIOS
                  ? 'In Safari, tap Share and choose Add to Home Screen.'
                  : 'Open in Chrome on Android and install it to your home screen as a full-screen standalone app with audio, voice cues, and screen wake lock.'}
              </p>
            </div>
            {isInstalled ? (
              <div className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <span>Installed</span>
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#2f4fd6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2540b5] dark:bg-[#4a68e8] dark:hover:bg-[#3c59d4]"
              >
                <Smartphone className="h-4 w-4" />
                <span>Install MyRounds</span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#5a6387] sm:text-right dark:text-[#a7afd4]">
                Chrome menu (⋮) → Install app
              </span>
            )}
          </div>
        </div>

        {/* Option 2: Download Capacitor APK Build Kit */}
        <div className="mt-5 border-t border-[#d5daea] pt-5 dark:border-[#303963]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="max-w-lg">
              <h3 className="text-base font-semibold text-[#17204a] dark:text-[#eef1ff]">
                2. Download Android APK Build Kit (.zip)
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#5a6387] dark:text-[#a7afd4]">
                Contains your exact MyRounds HTML prototype, app icon, Capacitor config, and a
                ready-made GitHub Actions workflow. Upload the files to a GitHub repo to compile a
                real installable <span className="font-semibold">app-debug.apk</span> automatically
                in the cloud—no Android Studio required.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <a
                href="/myrounds-android-apk-kit.zip"
                download="myrounds-android-apk-kit.zip"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#17204a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#232f66] dark:bg-[#eef1ff] dark:text-[#10152e] dark:hover:bg-white"
              >
                <Package className="h-4 w-4" />
                <span>APK kit (.zip)</span>
              </a>
              <a
                href="/assets/aistudio/myrounds_e2aed6f3.html"
                download="myrounds.html"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d5daea] px-4 text-sm font-semibold text-[#17204a] transition-colors hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#eef1ff] dark:hover:bg-[#10152e]"
              >
                <FileCode2 className="h-4 w-4" />
                <span>HTML file</span>
              </a>
            </div>
          </div>
        </div>

        {/* Option 3: PWABuilder APK */}
        <div className="mt-5 border-t border-[#d5daea] pt-5 dark:border-[#303963]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="max-w-lg">
              <h3 className="text-base font-semibold text-[#17204a] dark:text-[#eef1ff]">
                3. Generate a signed .APK via PWABuilder
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#5a6387] dark:text-[#a7afd4]">
                Publish this app to a public HTTPS URL, paste that URL into PWABuilder, and download
                a ready-to-install Android APK package (Trusted Web Activity) using this app’s web
                manifest and icons.
              </p>
              {currentUrl && (
                <div className="mt-3 flex items-center gap-2">
                  <code className="min-w-0 truncate rounded-lg bg-[#eef1f8] px-3 py-2 text-xs text-[#17204a] dark:bg-[#10152e] dark:text-[#eef1ff]">
                    {currentUrl}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    aria-label="Copy app URL"
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-[#d5daea] px-3 text-xs font-semibold text-[#17204a] hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#eef1ff] dark:hover:bg-[#10152e]"
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
            </div>
            <a
              href="https://www.pwabuilder.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d5daea] px-4 text-sm font-semibold text-[#17204a] transition-colors hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#eef1ff] dark:hover:bg-[#10152e]"
            >
              <Download className="h-4 w-4" />
              <span>PWABuilder</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
            </a>
          </div>
        </div>
      </div>

      {/* Included files summary */}
      <div className="rounded-2xl border border-[#d5daea] bg-white p-5 dark:border-[#303963] dark:bg-[#1a2142]">
        <h3 className="text-sm font-semibold text-[#17204a] dark:text-[#eef1ff]">
          What’s inside the APK Build Kit (.zip)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm text-[#5a6387] sm:grid-cols-2 dark:text-[#a7afd4]">
          <p className="tabular-nums">· www/index.html — your original prototype</p>
          <p>· www/icon.png — 512px MyRounds app icon</p>
          <p>· capacitor.config.json — Android app config</p>
          <p>· package.json — Capacitor + notifications</p>
          <p>· .github/workflows/build-apk.yml — cloud APK build</p>
          <p>· README.md — step-by-step install guide</p>
        </div>
      </div>
    </section>
  );
};
