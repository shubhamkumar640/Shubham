import { useEffect, useState } from 'react';
import { Check, Music, Pause, Play, RotateCcw, X } from 'lucide-react';
import type { StudySession } from '../types';
import { funkEngine } from '../utils/funkSynth';

interface FocusTimerBarProps {
  session: StudySession;
  onComplete: (sessionId: string) => void;
  onClose: () => void;
}

export function FocusTimerBar({
  session,
  onComplete,
  onClose,
}: FocusTimerBarProps) {
  const totalSeconds = session.durationMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(true);
  const [isFunkPlaying, setIsFunkPlaying] = useState(() =>
    funkEngine.isPlaying()
  );

  useEffect(() => {
    setSecondsLeft(session.durationMinutes * 60);
    setIsRunning(true);
  }, [session.id, session.durationMinutes]);

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, secondsLeft]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}`;
  const elapsedPct = Math.min(
    100,
    Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)
  );

  return (
    <section
      aria-label="Active study timer"
      className="mb-6 rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-blue-700">Focus Session</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-700">
              {session.courseCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{session.sessionType}</span>
          </div>
          <p className="mt-1 truncate text-base font-semibold text-slate-900">
            {session.topicName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {formatted}
          </div>

          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            aria-label={isRunning ? 'Pause timer' : 'Resume timer'}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Resume</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (funkEngine.isPlaying()) {
                funkEngine.stop();
                setIsFunkPlaying(false);
              } else {
                funkEngine.start();
                setIsFunkPlaying(true);
              }
            }}
            aria-label={isFunkPlaying ? 'Pause funk beat' : 'Play funk beat'}
            className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFunkPlaying
                ? 'border-blue-700 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Music className="h-4 w-4" />
            <span>{isFunkPlaying ? 'Funk On' : 'Funk Beat'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setSecondsLeft(totalSeconds);
            }}
            aria-label="Reset timer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onComplete(session.id)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
          >
            <Check className="h-4 w-4" />
            <span>Complete</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close timer"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full bg-blue-700 transition-all duration-300"
          style={{ width: `${elapsedPct}%` }}
        />
      </div>
    </section>
  );
}
