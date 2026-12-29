import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Routine, formatDuration } from '../types';

interface RoutineModalProps {
  initialRoutine: Routine | null;
  onSave: (routine: Routine) => void;
  onDelete?: () => void;
  onClose: () => void;
}

export const RoutineModal: React.FC<RoutineModalProps> = ({
  initialRoutine,
  onSave,
  onDelete,
  onClose,
}) => {
  const [name, setName] = useState(initialRoutine?.n ?? '');
  const [rounds, setRounds] = useState(String(initialRoutine?.r ?? 8));
  const [work, setWork] = useState(String(initialRoutine?.w ?? 30));
  const [rest, setRest] = useState(String(initialRoutine?.s ?? 30));
  const [time, setTime] = useState(initialRoutine?.t ?? '07:30');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
  }, [initialRoutine]);

  const parsedRounds = Math.max(1, parseInt(rounds, 10) || 1);
  const parsedWork = Math.max(5, parseInt(work, 10) || 5);
  const parsedRest = Math.max(0, parseInt(rest, 10) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      n: name.trim() || 'My routine',
      r: parsedRounds,
      w: parsedWork,
      s: parsedRest,
      t: time,
    });
  };

  const handleDeleteClick = () => {
    if (!onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    onDelete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialRoutine ? 'Edit routine' : 'Add a routine'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#10152e]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-t-3xl bg-white p-6 text-[#17204a] shadow-2xl sm:rounded-3xl dark:bg-[#1a2142] dark:text-[#eef1ff]"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#d5daea] sm:hidden dark:bg-[#303963]" />

        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-3xl font-bold leading-none">
            {initialRoutine ? 'Edit routine' : 'Add a routine'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d5daea] text-[#5a6387] hover:bg-[#eef1f8] dark:border-[#303963] dark:text-[#a7afd4] dark:hover:bg-[#10152e]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3.5">
          <label className="col-span-2 block text-sm font-medium text-[#5a6387] dark:text-[#a7afd4]">
            Routine name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Squats"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base font-medium text-[#17204a] placeholder:text-[#8c94b4] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff] dark:placeholder:text-[#6f78a3]"
            />
          </label>

          <label className="block text-sm font-medium text-[#5a6387] dark:text-[#a7afd4]">
            Rounds
            <input
              type="number"
              min={1}
              value={rounds}
              onChange={(e) => setRounds(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base font-semibold tabular-nums text-[#17204a] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff]"
            />
          </label>

          <label className="block text-sm font-medium text-[#5a6387] dark:text-[#a7afd4]">
            Reminder time
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base font-semibold tabular-nums text-[#17204a] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff]"
            />
          </label>

          <label className="block text-sm font-medium text-[#5a6387] dark:text-[#a7afd4]">
            Work (seconds)
            <input
              type="number"
              min={5}
              value={work}
              onChange={(e) => setWork(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base font-semibold tabular-nums text-[#17204a] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff]"
            />
          </label>

          <label className="block text-sm font-medium text-[#5a6387] dark:text-[#a7afd4]">
            Rest (seconds)
            <input
              type="number"
              min={0}
              value={rest}
              onChange={(e) => setRest(e.target.value)}
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d5daea] bg-[#f7f8fc] px-3.5 text-base font-semibold tabular-nums text-[#17204a] dark:border-[#303963] dark:bg-[#10152e] dark:text-[#eef1ff]"
            />
          </label>
        </div>

        <p className="mt-4 text-sm text-[#5a6387] dark:text-[#a7afd4]">
          Total duration:{' '}
          <span className="font-semibold tabular-nums text-[#17204a] dark:text-[#eef1ff]">
            {formatDuration({ r: parsedRounds, w: parsedWork, s: parsedRest })}
          </span>
        </p>

        <div className="mt-5 flex flex-col gap-2.5 pb-safe sm:flex-row-reverse">
          <button
            type="submit"
            className="min-h-[48px] flex-1 rounded-xl bg-[#2f4fd6] px-5 text-base font-semibold text-white transition-colors hover:bg-[#2540b5] active:scale-[0.98] dark:bg-[#4a68e8] dark:hover:bg-[#3c59d4]"
          >
            Save routine
          </button>
          {initialRoutine && onDelete && (
            <button
              type="button"
              onClick={handleDeleteClick}
              className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                confirmDelete
                  ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                  : 'border-[#d5daea] text-red-600 hover:bg-red-50 dark:border-[#303963] dark:text-red-400 dark:hover:bg-red-950/30'
              }`}
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>{confirmDelete ? 'Tap again to delete' : 'Delete routine'}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
