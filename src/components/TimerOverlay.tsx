import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Pause,
  Play,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  MessageSquareText,
  MessageSquareOff,
} from 'lucide-react';
import {
  AudioPrefs,
  EffortRating,
  PHRASES,
  Phrase,
  Routine,
} from '../types';
import {
  WakeLockController,
  playBeep,
  requestWakeLock,
  speakCue,
  stopSpeech,
} from '../utils/audio';

interface TimerOverlayProps {
  routine: Routine;
  why: string;
  prefs: AudioPrefs;
  onTogglePref: (key: 'beeps' | 'voice') => void;
  onComplete: (rating: EffortRating) => void;
  onClose: () => void;
}

function shuffledPhrases(): Phrase[] {
  const copy = [...PHRASES];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TimerOverlay: React.FC<TimerOverlayProps> = ({
  routine,
  why,
  prefs,
  onTogglePref,
  onComplete,
  onClose,
}) => {
  const [round, setRound] = useState(1);
  const [isRest, setIsRest] = useState(false);
  const [phaseTotal, setPhaseTotal] = useState(routine.w);
  const [secondsLeft, setSecondsLeft] = useState(routine.w);
  const [isPaused, setIsPaused] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [currentPhrase, setCurrentPhrase] = useState<Phrase>(() => PHRASES[0]);
  const [usedPhrases, setUsedPhrases] = useState<string[]>([]);

  const endTimeRef = useRef<number>(Date.now() + routine.w * 1000);
  const deckRef = useRef<Phrase[]>([]);
  const lastBeepedSecondRef = useRef<number>(routine.w);
  const wakeLockRef = useRef<WakeLockController | null>(null);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const isRestRef = useRef(isRest);
  isRestRef.current = isRest;
  const roundRef = useRef(round);
  roundRef.current = round;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const isDoneRef = useRef(isDone);
  isDoneRef.current = isDone;
  const currentPhraseRef = useRef<Phrase>(currentPhrase);
  currentPhraseRef.current = currentPhrase;

  const startPhase = useCallback(
    (nextIsRest: boolean, nextRound: number, durationSeconds: number) => {
      setIsRest(nextIsRest);
      setRound(nextRound);
      setPhaseTotal(Math.max(1, durationSeconds));
      setSecondsLeft(durationSeconds);
      lastBeepedSecondRef.current = durationSeconds;
      endTimeRef.current = Date.now() + durationSeconds * 1000;

      if (nextIsRest) {
        const activePhrase = currentPhraseRef.current;
        speakCue(
          `Rest. Now say it out loud, like a dramatic actor: ${activePhrase[0]}`,
          undefined,
          prefsRef.current.voice
        );
        playBeep(440, prefsRef.current.beeps);
      } else {
        if (deckRef.current.length === 0) {
          deckRef.current = shuffledPhrases();
        }
        const drawn = deckRef.current.pop() || PHRASES[0];
        currentPhraseRef.current = drawn;
        setCurrentPhrase(drawn);
        setUsedPhrases((prev) => (prev.includes(drawn[0]) ? prev : [...prev, drawn[0]]));
        speakCue(
          `Go! ${drawn[0]}! It means: ${drawn[1]}`,
          drawn[2],
          prefsRef.current.voice
        );
        playBeep(880, prefsRef.current.beeps);
      }
    },
    []
  );

  const finishWorkout = useCallback(() => {
    setIsDone(true);
    setIsRest(false);
    setIsPaused(false);
    speakCue('Well done', undefined, prefsRef.current.voice);
    playBeep(880, prefsRef.current.beeps);
  }, []);

  const advancePhase = useCallback(() => {
    if (isDoneRef.current) return;
    if (isRestRef.current) {
      startPhase(false, roundRef.current + 1, routine.w);
    } else if (roundRef.current >= routine.r) {
      finishWorkout();
    } else if (routine.s > 0) {
      startPhase(true, roundRef.current, routine.s);
    } else {
      startPhase(false, roundRef.current + 1, routine.w);
    }
  }, [finishWorkout, routine.r, routine.s, routine.w, startPhase]);

  useEffect(() => {
    startPhase(false, 1, routine.w);

    let cancelled = false;
    requestWakeLock().then((wl) => {
      if (cancelled && wl) {
        wl.release().catch(() => {});
      } else {
        wakeLockRef.current = wl;
      }
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !isDoneRef.current && !wakeLockRef.current) {
        requestWakeLock().then((wl) => {
          wakeLockRef.current = wl;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      stopSpeech();
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [routine.w, startPhase]);

  useEffect(() => {
    if (isDone) return;
    const id = window.setInterval(() => {
      if (isPausedRef.current || isDoneRef.current) return;
      const remaining = Math.ceil((endTimeRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        advancePhase();
        return;
      }
      if (remaining !== lastBeepedSecondRef.current) {
        lastBeepedSecondRef.current = remaining;
        setSecondsLeft(remaining);
        if (remaining <= 3) {
          playBeep(660, prefsRef.current.beeps);
        }
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [advancePhase, isDone]);

  const handlePauseToggle = () => {
    if (isPaused) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
      setIsPaused(false);
    } else {
      setIsPaused(true);
      stopSpeech();
    }
  };

  const handleStop = () => {
    stopSpeech();
    onClose();
  };

  const ringRadius = 118;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progress = isDone ? 1 : Math.max(0, Math.min(1, secondsLeft / Math.max(1, phaseTotal)));
  const dashOffset = ringCircumference * (1 - progress);

  const surfaceClass = isRest
    ? 'bg-[#f2b01e] text-[#17204a]'
    : 'bg-[#2f4fd6] text-white dark:bg-[#2a45c2]';

  const mutedTextClass = isRest ? 'text-[#17204a]/80' : 'text-white/80';
  const controlBorderClass = isRest
    ? 'border-[#17204a]/40 hover:bg-[#17204a]/10'
    : 'border-white/40 hover:bg-white/15';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workout timer"
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto px-5 py-6 transition-colors duration-200 sm:px-8 sm:py-8 ${surfaceClass}`}
    >
      {/* Top phase bar with mute toggles */}
      <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-4">
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${mutedTextClass}`}>
            {isDone ? 'Session complete' : isRest ? 'Recovery phase' : 'Work phase'}
          </p>
          <h1 className="font-display truncate text-4xl font-bold leading-none sm:text-5xl">
            {isDone ? 'Done!' : isRest ? 'Rest' : routine.n}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => onTogglePref('beeps')}
            aria-label={prefs.beeps ? 'Mute beeps' : 'Unmute beeps'}
            title={prefs.beeps ? 'Beeps on' : 'Beeps off'}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${controlBorderClass}`}
          >
            {prefs.beeps ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 opacity-60" />}
          </button>
          <button
            type="button"
            onClick={() => {
              if (prefs.voice) stopSpeech();
              onTogglePref('voice');
            }}
            aria-label={prefs.voice ? 'Mute voice cues' : 'Enable voice cues'}
            title={prefs.voice ? 'Voice cues on' : 'Voice cues off'}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${controlBorderClass}`}
          >
            {prefs.voice ? (
              <MessageSquareText className="h-5 w-5" />
            ) : (
              <MessageSquareOff className="h-5 w-5 opacity-60" />
            )}
          </button>
        </div>
      </div>

      {/* Center focal ring + clock + dots + idiom */}
      <div className="mx-auto my-6 flex w-full max-w-lg flex-col items-center gap-6 text-center">
        <div className="relative flex h-[264px] w-[264px] items-center justify-center sm:h-[296px] sm:w-[296px]">
          <svg
            className="absolute inset-0 h-full w-full -rotate-90"
            viewBox="0 0 264 264"
            aria-hidden="true"
          >
            <circle
              cx="132"
              cy="132"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.2"
              strokeWidth="12"
            />
            <circle
              cx="132"
              cy="132"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 180ms linear' }}
            />
          </svg>
          <div className="flex flex-col items-center justify-center">
            {isDone ? (
              <Check className="h-24 w-24 stroke-[3]" />
            ) : (
              <span className="font-display tabular-nums text-[104px] font-bold leading-none sm:text-[120px]">
                {secondsLeft}
              </span>
            )}
            <span className={`mt-1 text-sm font-semibold tabular-nums ${mutedTextClass}`}>
              {isDone
                ? `${routine.r} rounds finished`
                : `Round ${round} of ${routine.r}`}
            </span>
          </div>
        </div>

        {/* Round indicator dots */}
        <div className="flex max-w-xs flex-wrap justify-center gap-2" aria-label="Round progress">
          {Array.from({ length: routine.r }).map((_, index) => {
            const filled = isDone ? true : index < (isRest ? round : round - 1);
            const active = !isDone && !isRest && index === round - 1;
            return (
              <span
                key={index}
                className={`h-4 w-4 rounded-full border-2 border-current transition-transform ${
                  filled ? 'bg-current' : 'bg-transparent'
                } ${active ? 'scale-110 opacity-100' : filled ? 'opacity-100' : 'opacity-45'}`}
              />
            );
          })}
        </div>

        {/* Idiom cue or completion summary */}
        <div
          aria-live="polite"
          className={`w-full rounded-2xl border px-5 py-4 text-left sm:text-center ${
            isRest
              ? 'border-[#17204a]/20 bg-[#17204a]/8'
              : 'border-white/20 bg-white/10'
          }`}
        >
          {isDone ? (
            <>
              <p className={`text-sm font-semibold ${mutedTextClass}`}>
                {why || 'You showed up today.'}
              </p>
              <p className="mt-2 text-base font-medium leading-relaxed">
                Today you met: {usedPhrases.length ? usedPhrases.join(', ') : currentPhrase[0]}
              </p>
            </>
          ) : isRest ? (
            <>
              <p className="font-display text-3xl font-bold leading-tight">
                {currentPhrase[0]}
              </p>
              <p className={`mt-1.5 text-base font-medium ${mutedTextClass}`}>
                Your turn: say it out loud like a dramatic actor.
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-3xl font-bold leading-tight">
                {currentPhrase[0]}
              </p>
              <p className="mt-1 text-base font-semibold">{currentPhrase[1]}</p>
              <p className={`mt-1.5 text-sm leading-relaxed ${mutedTextClass}`}>
                {currentPhrase[2]}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Bottom controls or effort rating */}
      <div className="mx-auto w-full max-w-lg pb-safe">
        {isDone ? (
          <div>
            <p className="mb-3 text-center text-base font-semibold">
              How did it feel?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(['Easy', 'Right', 'Hard'] as EffortRating[]).map((rating) => {
                const hint =
                  rating === 'Easy' ? '+5s work' : rating === 'Hard' ? '-5s work' : 'Keep pace';
                return (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => onComplete(rating)}
                    className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl border-2 px-3 py-2 font-semibold transition-transform active:scale-[0.97] ${controlBorderClass}`}
                  >
                    <span className="text-lg">{rating}</span>
                    <span className={`text-xs font-normal ${mutedTextClass}`}>{hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handlePauseToggle}
              className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 text-base font-semibold transition-transform active:scale-[0.97] ${controlBorderClass}`}
            >
              {isPaused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={advancePhase}
              className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 text-base font-semibold transition-transform active:scale-[0.97] ${controlBorderClass}`}
            >
              <SkipForward className="h-5 w-5" />
              <span>Skip</span>
            </button>
            <button
              type="button"
              onClick={handleStop}
              className={`flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border-2 px-3 text-base font-semibold transition-transform active:scale-[0.97] ${controlBorderClass}`}
            >
              <Square className="h-4 w-4 fill-current" />
              <span>Stop</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
