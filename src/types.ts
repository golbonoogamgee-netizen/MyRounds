export interface Routine {
  n: string; // Name
  r: number; // Rounds
  w: number; // Work seconds
  s: number; // Rest seconds
  t: string; // Reminder time (HH:MM or '')
}

export type EffortRating = 'Easy' | 'Right' | 'Hard';

export interface HistoryEntry {
  d: string; // Locale date string
  n: string; // Routine name
  f: EffortRating;
}

export interface MyRoundsDB {
  routines: Routine[];
  hist: HistoryEntry[];
  why: string;
}

export interface AudioPrefs {
  beeps: boolean;
  voice: boolean;
  notifications: boolean;
}

export type Phrase = [term: string, meaning: string, joke: string];

export type AppTab = 'routines' | 'history' | 'install';

export const STORAGE_KEY = 'myrounds';
export const PREFS_KEY = 'myrounds_prefs';
export const THEME_KEY = 'myrounds_theme';

export const DEFAULT_DB: MyRoundsDB = {
  routines: [
    { n: 'Plank', r: 10, w: 45, s: 35, t: '07:30' },
    { n: 'Jump rope', r: 10, w: 60, s: 30, t: '18:00' },
  ],
  hist: [],
  why: '',
};

export const DEFAULT_PREFS: AudioPrefs = {
  beeps: true,
  voice: true,
  notifications: false,
};

export const PHRASES: Phrase[] = [
  [
    'Hang in there',
    'Don’t give up.',
    'Your arms: “We quit.” You: “Hang in there, we have a contract!”',
  ],
  [
    'Piece of cake',
    'Very easy.',
    '“This plank is a piece of cake,” she lied, shaking like a phone on vibrate.',
  ],
  [
    'Break a leg',
    'Good luck. Please keep both legs.',
    '“Jump rope time? Break a leg! No, really, don’t.”',
  ],
  [
    'Couch potato',
    'A person who sits and watches TV a lot.',
    'Your sofa misses you. Stay strong, former couch potato.',
  ],
  [
    'Under the weather',
    'Feeling a bit sick.',
    '“I’m under the weather,” said the man who saw the jump rope.',
  ],
  [
    'Spill the beans',
    'Tell a secret.',
    'Spill the beans: did you really do all ten rounds yesterday?',
  ],
  [
    'Cost an arm and a leg',
    'Be very expensive.',
    'These gym shoes cost an arm and a leg. Now planking is difficult.',
  ],
  [
    'Hit the sack',
    'Go to bed.',
    'After this round I will hit the sack. It is 9 a.m.',
  ],
  [
    'Call it a day',
    'Stop working for now.',
    'You did one round and want to call it a day? Nice try.',
  ],
  [
    'The ball is in your court',
    'It’s your turn to decide or act.',
    'Your abs sent an email: the ball is in your court.',
  ],
  [
    'Once in a blue moon',
    'Very rarely.',
    'My cat exercises once in a blue moon. He calls it “stretching”.',
  ],
  [
    'Bite off more than you can chew',
    'Try to do too much.',
    'Fifty rounds on day one? You bit off more than you can chew.',
  ],
];

export function formatDuration(routine: Pick<Routine, 'r' | 'w' | 's'>): string {
  const totalSeconds = Math.max(0, routine.r * routine.w + Math.max(0, routine.r - 1) * routine.s);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function loadDB(): MyRoundsDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DB;
    const parsed = JSON.parse(raw) as Partial<MyRoundsDB>;
    return {
      routines: Array.isArray(parsed.routines) ? parsed.routines : DEFAULT_DB.routines,
      hist: Array.isArray(parsed.hist) ? parsed.hist : [],
      why: typeof parsed.why === 'string' ? parsed.why : '',
    };
  } catch {
    return DEFAULT_DB;
  }
}

export function saveDB(db: MyRoundsDB): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function loadPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      beeps: typeof parsed.beeps === 'boolean' ? parsed.beeps : true,
      voice: typeof parsed.voice === 'boolean' ? parsed.voice : true,
      notifications: typeof parsed.notifications === 'boolean' ? parsed.notifications : false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: AudioPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
