import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Clock,
  Edit3,
  History as HistoryIcon,
  MessageSquareText,
  Moon,
  Play,
  Plus,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  AppTab,
  AudioPrefs,
  EffortRating,
  MyRoundsDB,
  Routine,
  THEME_KEY,
  formatDuration,
  loadDB,
  loadPrefs,
  saveDB,
  savePrefs,
} from './types';
import { playBeep, unlockAudio } from './utils/audio';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TimerOverlay } from './components/TimerOverlay';
import { RoutineModal } from './components/RoutineModal';
import { AndroidInstallPanel } from './components/AndroidInstallPanel';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

export default function App() {
  const [db, setDb] = useState<MyRoundsDB>(() => loadDB());
  const [prefs, setPrefs] = useState<AudioPrefs>(() => loadPrefs());
  const [isDark, setIsDark] = useState<boolean>(() => getInitialDarkMode());
  const [activeTab, setActiveTab] = useState<AppTab>('routines');

  const [activeRoutineIndex, setActiveRoutineIndex] = useState<number | null>(null);
  const [modalState, setModalState] = useState<{ open: boolean; editIndex: number | null }>({
    open: false,
    editIndex: null,
  });
  const [confirmClearHist, setConfirmClearHist] = useState(false);
  const [reminderBanner, setReminderBanner] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const lastReminderMinuteRef = useRef<string>('');
  const dbRef = useRef(db);
  dbRef.current = db;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    saveDB(db);
  }, [db]);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date().toTimeString().slice(0, 5);
      if (now === lastReminderMinuteRef.current) return;
      lastReminderMinuteRef.current = now;

      const match = dbRef.current.routines.find((r) => r.t === now);
      if (!match) return;

      const bodyText = dbRef.current.why
        ? `Time for ${match.n}! ${dbRef.current.why}`
        : `Time for ${match.n}!`;

      setReminderBanner(bodyText);
      playBeep(880, prefsRef.current.beeps);

      if (
        prefsRef.current.notifications &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('MyRounds', {
            body: bodyText,
            icon: '/pwa-192x192.png',
          });
        } catch {
          // Notification API blocked in certain frames
        }
      }
    }, 5000);

    return () => window.clearInterval(id);
  }, []);

  const activeDaysCount = useMemo(
    () => new Set(db.hist.map((h) => h.d)).size,
    [db.hist]
  );

  const summaryLine = useMemo(() => {
    if (activeDaysCount === 0) {
      return 'Start your first round today.';
    }
    const base = `${activeDaysCount} active day${activeDaysCount > 1 ? 's' : ''} so far.`;
    return db.why ? `${base} Remember: ${db.why}` : base;
  }, [activeDaysCount, db.why]);

  const handleTogglePref = (key: 'beeps' | 'voice') => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleNotifications = async () => {
    if (prefs.notifications) {
      setPrefs((prev) => ({ ...prev, notifications: false }));
      setNotifFeedback('System notifications turned off.');
      return;
    }

    if (typeof Notification === 'undefined') {
      setNotifFeedback('This browser does not support system notifications. In-app alerts still work.');
      return;
    }

    if (Notification.permission === 'granted') {
      setPrefs((prev) => ({ ...prev, notifications: true }));
      setNotifFeedback('Notifications enabled while the app is open.');
      return;
    }

    if (Notification.permission === 'denied') {
      setNotifFeedback('Notifications are blocked in browser settings.');
      return;
    }

    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') {
        setPrefs((prev) => ({ ...prev, notifications: true }));
        setNotifFeedback('Notifications enabled while the app is open.');
      } else {
        setPrefs((prev) => ({ ...prev, notifications: false }));
        setNotifFeedback('Permission not granted. In-app reminder banners remain active.');
      }
    } catch {
      setNotifFeedback('Could not request permission here. In-app alerts remain active.');
    }
  };

  const handleStartRoutine = (index: number) => {
    unlockAudio();
    setActiveRoutineIndex(index);
  };

  const handleSaveRoutine = (routine: Routine) => {
    setDb((prev) => {
      const next = [...prev.routines];
      if (modalState.editIndex === null) {
        next.push(routine);
      } else {
        next[modalState.editIndex] = routine;
      }
      return { ...prev, routines: next };
    });
    setModalState({ open: false, editIndex: null });
  };

  const handleDeleteRoutine = () => {
    const idx = modalState.editIndex;
    if (idx === null) return;
    setDb((prev) => ({
      ...prev,
      routines: prev.routines.filter((_, i) => i !== idx),
    }));
    setModalState({ open: false, editIndex: null });
  };

  const handleCompleteWorkout = (rating: EffortRating) => {
    if (activeRoutineIndex === null) return;
    const routine = db.routines[activeRoutineIndex];
    if (!routine) {
      setActiveRoutineIndex(null);
      return;
    }

    setDb((prev) => {
      const nextRoutines = prev.routines.map((r, i) => {
        if (i !== activeRoutineIndex) return r;
        if (rating === 'Easy') return { ...r, w: r.w + 5 };
        if (rating === 'Hard') return { ...r, w: Math.max(5, r.w - 5) };
        return r;
      });
      const entry = {
        d: new Date().toLocaleDateString('en-GB'),
        n: routine.n,
        f: rating,
      };
      return {
        ...prev,
        routines: nextRoutines,
        hist: [...prev.hist, entry],
      };
    });

    setActiveRoutineIndex(null);
  };

  const handleClearHistory = () => {
    if (!confirmClearHist) {
      setConfirmClearHist(true);
      return;
    }
    setDb((prev) => ({ ...prev, hist: [] }));
    setConfirmClearHist(false);
  };

  const editingRoutine =
    modalState.editIndex !== null ? db.routines[modalState.editIndex] ?? null : null;

  const activeRoutine =
    activeRoutineIndex !== null ? db.routines[activeRoutineIndex] ?? null : null;

  const recentHistory = useMemo(
    () => [...db.hist].slice(-7).reverse(),
    [db.hist]
  );

  const allHistoryReversed = useMemo(
    () => [...db.hist].reverse(),
    [db.hist]
  );

  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'routines', label: 'Routines', icon: <Clock className="h-5 w-5" /> },
    { id: 'history', label: 'History', icon: <HistoryIcon className="h-5 w-5" /> },
    { id: 'install', label: 'Android', icon: <Smartphone className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#eef1f8] text-[#17204a] transition-colors dark:bg-[#10152e] dark:text-[#eef1ff]">
      {/* Strict 3-zone Top Bar (56px height) */}
      <header className="sticky top-0 z-30 border-b border-[#d5daea] bg-[#eef1f8]/90 backdrop-blur-md dark:border-[#303963] dark:bg-[#10152e]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('routines');
            }}
            className="font-display shrink-0 whitespace-nowrap text-3xl font-bold leading-none tracking-tight text-[#17204a] dark:text-[#eef1ff]"
          >
            MyRounds
          </a>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-semibold transition-colors ${
                  activeTab === item.id
                    ? 'border-[#2f4fd6] text-[#2f4fd6] dark:border-[#f2b01e] dark:text-[#eef1ff]'
                    : 'border-transparent text-[#5a6387] hover:text-[#17204a] dark:text-[#a7afd4] dark:hover:text-[#eef1ff]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center">
            <PWAInstallButton onOpenInstallView={() => setActiveTab('install')} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        {/* In-app reminder banner */}
        {reminderBanner && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#f2b01e] bg-[#f2b01e]/18 px-4 py-3 text-[#17204a] dark:text-[#eef1ff]"
          >
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <Bell className="h-4 w-4 shrink-0 text-[#b77d00] dark:text-[#f2b01e]" />
              <span>{reminderBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setReminderBanner(null)}
              aria-label="Dismiss reminder"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'routines' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left column: Summary + Routines */}
            <div className="space-y-6 lg:col-span-7">
              <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h1 className="font-display text-4xl font-bold leading-none text-[#17204a] sm:text-5xl dark:text-[#eef1ff]">
                    Today’s rounds
                  </h1>
                  <p className="mt-2 text-base text-[#5a6387] dark:text-[#a7afd4]">
                    {summaryLine}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalState({ open: true, editIndex: null })}
                    className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#17204a] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#232f66] active:scale-[0.98] dark:bg-[#eef1ff] dark:text-[#10152e] dark:hover:bg-white"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add routine</span>
                  </button>
                </div>
              </section>

              {/* Routine cards list */}
              <section aria-label="My routines" className="rounded-2xl border border-[#d5daea] bg-white dark:border-[#303963] dark:bg-[#1a2142]">
                {db.routines.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-base font-medium text-[#17204a] dark:text-[#eef1ff]">
                      No routines yet.
                    </p>
                    <p className="mt-1 text-sm text-[#5a6387] dark:text-[#a7afd4]">
                      Add your first interval routine to get started.
                    </p>
                    <button
                      type="button"
                      onClick={() => setModalState({ open: true, editIndex: null })}
                      className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2f4fd6] px-5 text-sm font-semibold text-white dark:bg-[#4a68e8]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add a routine</span>
                    </button>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#d5daea] dark:divide-[#303963]">
                    {db.routines.map((routine, index) => (
                      <li
                        key={`${routine.n}-${index}`}
                        className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                      >
                        <div className="min-w-0">
                          <h2 className="font-display text-2xl font-bold leading-tight text-[#17204a] dark:text-[#eef1ff]">
                            {routine.n}
                          </h2>
                          <p className="mt-1 text-sm tabular-nums text-[#5a6387] dark:text-[#a7afd4]">
                            {routine.r} × {routine.w}s work · {routine.s}s rest · total{' '}
                            {formatDuration(routine)} · {routine.t || 'any time'}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setModalState({ open: true, editIndex: index })}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d5daea] px-3.5 text-sm font-semibold text-[#17204a] transition-colors hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#eef1ff] dark:hover:bg-[#10152e]"
                          >
                            <Edit3 className="h-4 w-4" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartRoutine(index)}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2f4fd6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2540b5] active:scale-[0.98] sm:flex-none dark:bg-[#4a68e8] dark:hover:bg-[#3c59d4]"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>Start</span>
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Mobile quick APK teaser card */}
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#d5daea] bg-white p-4 md:hidden dark:border-[#303963] dark:bg-[#1a2142]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#17204a] dark:text-[#eef1ff]">
                    Want the Android APK kit?
                  </p>
                  <p className="text-xs text-[#5a6387] dark:text-[#a7afd4]">
                    Install as an app or download the build kit.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('install')}
                  className="shrink-0 whitespace-nowrap rounded-xl border border-[#d5daea] px-3.5 py-2 text-xs font-semibold text-[#17204a] dark:border-[#303963] dark:text-[#eef1ff]"
                >
                  Open
                </button>
              </div>
            </div>

            {/* Right column: Motivation, Preferences, Recent History */}
            <div className="space-y-5 lg:col-span-5">
              {/* Why I train */}
              <section className="rounded-2xl border border-[#d5daea] bg-white p-5 dark:border-[#303963] dark:bg-[#1a2142]">
                <label
                  htmlFor="why-input"
                  className="font-display block text-2xl font-bold leading-none text-[#17204a] dark:text-[#eef1ff]"
                >
                  Why I train
                </label>
                <input
                  id="why-input"
                  type="text"
                  value={db.why}
                  onChange={(e) => setDb((prev) => ({ ...prev, why: e.target.value }))}
                  placeholder="To feel strong at 40"
                  className="mt-3 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base text-[#17204a] placeholder:text-[#8c94b4] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff] dark:placeholder:text-[#6f78a3]"
                />
              </section>

              {/* Audio, Reminders & Theme */}
              <section className="rounded-2xl border border-[#d5daea] bg-white p-5 dark:border-[#303963] dark:bg-[#1a2142]">
                <h2 className="font-display text-2xl font-bold leading-none text-[#17204a] dark:text-[#eef1ff]">
                  Timer settings
                </h2>
                <div className="mt-4 divide-y divide-[#d5daea] dark:divide-[#303963]">
                  <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                    <div className="flex items-center gap-3">
                      <Volume2 className="h-4 w-4 text-[#5a6387] dark:text-[#a7afd4]" />
                      <span className="text-sm font-medium">Countdown beeps</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePref('beeps')}
                      className={`min-h-[36px] min-w-[64px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        prefs.beeps
                          ? 'border-[#2f4fd6] bg-[#2f4fd6] text-white dark:border-[#4a68e8] dark:bg-[#4a68e8]'
                          : 'border-[#d5daea] text-[#5a6387] dark:border-[#303963] dark:text-[#a7afd4]'
                      }`}
                    >
                      {prefs.beeps ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3">
                    <div className="flex items-center gap-3">
                      <MessageSquareText className="h-4 w-4 text-[#5a6387] dark:text-[#a7afd4]" />
                      <span className="text-sm font-medium">Voice cues &amp; idioms</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePref('voice')}
                      className={`min-h-[36px] min-w-[64px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        prefs.voice
                          ? 'border-[#2f4fd6] bg-[#2f4fd6] text-white dark:border-[#4a68e8] dark:bg-[#4a68e8]'
                          : 'border-[#d5daea] text-[#5a6387] dark:border-[#303963] dark:text-[#a7afd4]'
                      }`}
                    >
                      {prefs.voice ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3">
                    <div className="flex items-center gap-3">
                      {prefs.notifications ? (
                        <Bell className="h-4 w-4 text-[#5a6387] dark:text-[#a7afd4]" />
                      ) : (
                        <BellOff className="h-4 w-4 text-[#5a6387] dark:text-[#a7afd4]" />
                      )}
                      <span className="text-sm font-medium">Reminder alerts</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleNotifications}
                      className={`min-h-[36px] min-w-[64px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        prefs.notifications
                          ? 'border-[#2f4fd6] bg-[#2f4fd6] text-white dark:border-[#4a68e8] dark:bg-[#4a68e8]'
                          : 'border-[#d5daea] text-[#5a6387] dark:border-[#303963] dark:text-[#a7afd4]'
                      }`}
                    >
                      {prefs.notifications ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                    <div className="flex items-center gap-3">
                      {isDark ? (
                        <Moon className="h-4 w-4 text-[#a7afd4]" />
                      ) : (
                        <Sun className="h-4 w-4 text-[#5a6387]" />
                      )}
                      <span className="text-sm font-medium">Appearance</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDark((prev) => !prev)}
                      className="min-h-[36px] rounded-xl border border-[#d5daea] px-3 text-xs font-semibold text-[#17204a] transition-colors hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#eef1ff] dark:hover:bg-[#10152e]"
                    >
                      {isDark ? 'Dark' : 'Light'}
                    </button>
                  </div>
                </div>
                {notifFeedback && (
                  <p className="mt-3 text-xs text-[#5a6387] dark:text-[#a7afd4]">
                    {notifFeedback}
                  </p>
                )}
              </section>

              {/* Recent History Preview */}
              <section className="rounded-2xl border border-[#d5daea] bg-white p-5 dark:border-[#303963] dark:bg-[#1a2142]">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl font-bold leading-none text-[#17204a] dark:text-[#eef1ff]">
                    Recent history
                  </h2>
                  {db.hist.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('history')}
                      className="text-xs font-semibold text-[#2f4fd6] hover:underline dark:text-[#9cb1ff]"
                    >
                      See all ({db.hist.length})
                    </button>
                  )}
                </div>
                {recentHistory.length === 0 ? (
                  <p className="mt-3 text-sm text-[#5a6387] dark:text-[#a7afd4]">
                    Finished workouts appear here.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#d5daea] dark:divide-[#303963]">
                    {recentHistory.map((item, idx) => (
                      <li
                        key={`${item.d}-${item.n}-${idx}`}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm"
                      >
                        <span className="font-medium text-[#17204a] dark:text-[#eef1ff]">
                          {item.n}
                        </span>
                        <span className="shrink-0 tabular-nums text-[#5a6387] dark:text-[#a7afd4]">
                          {item.d} · {item.f.toLowerCase()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <section className="mx-auto max-w-3xl space-y-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-4xl font-bold leading-none sm:text-5xl">
                  Workout history
                </h1>
                <p className="mt-2 text-base tabular-nums text-[#5a6387] dark:text-[#a7afd4]">
                  {activeDaysCount} active day{activeDaysCount === 1 ? '' : 's'} · {db.hist.length}{' '}
                  completed session{db.hist.length === 1 ? '' : 's'}
                </p>
              </div>
              {db.hist.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
                    confirmClearHist
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-[#d5daea] text-red-600 hover:bg-red-50 dark:border-[#303963] dark:text-red-400 dark:hover:bg-red-950/30'
                  }`}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{confirmClearHist ? 'Tap to clear' : 'Clear'}</span>
                </button>
              )}
            </div>

            <div className="rounded-2xl border border-[#d5daea] bg-white dark:border-[#303963] dark:bg-[#1a2142]">
              {allHistoryReversed.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-base font-medium text-[#17204a] dark:text-[#eef1ff]">
                    No finished workouts yet.
                  </p>
                  <p className="mt-1 text-sm text-[#5a6387] dark:text-[#a7afd4]">
                    Complete a routine and rate how it felt to log it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('routines')}
                    className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#2f4fd6] px-5 text-sm font-semibold text-white dark:bg-[#4a68e8]"
                  >
                    Go to routines
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#d5daea] dark:divide-[#303963]">
                  {allHistoryReversed.map((entry, idx) => (
                    <li
                      key={`${entry.d}-${entry.n}-${idx}`}
                      className="flex items-center justify-between gap-4 px-5 py-4"
                    >
                      <span className="font-display text-xl font-bold text-[#17204a] dark:text-[#eef1ff]">
                        {entry.n}
                      </span>
                      <span className="text-sm tabular-nums text-[#5a6387] dark:text-[#a7afd4]">
                        {entry.d} · felt {entry.f.toLowerCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        {activeTab === 'install' && (
          <div className="mx-auto max-w-3xl">
            <AndroidInstallPanel />
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (60px height + safe inset) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#d5daea] bg-white/95 pb-safe backdrop-blur-md md:hidden dark:border-[#303963] dark:bg-[#1a2142]/95"
      >
        <div className="grid h-15 grid-cols-3">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#2f4fd6] dark:text-[#f2b01e]'
                    : 'text-[#5a6387] dark:text-[#a7afd4]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-screen Timer Dialog */}
      {activeRoutine && (
        <TimerOverlay
          routine={activeRoutine}
          why={db.why}
          prefs={prefs}
          onTogglePref={handleTogglePref}
          onComplete={handleCompleteWorkout}
          onClose={() => setActiveRoutineIndex(null)}
        />
      )}

      {/* Add / Edit Routine Sheet */}
      {modalState.open && (
        <RoutineModal
          initialRoutine={editingRoutine}
          onSave={handleSaveRoutine}
          onDelete={modalState.editIndex !== null ? handleDeleteRoutine : undefined}
          onClose={() => setModalState({ open: false, editIndex: null })}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
