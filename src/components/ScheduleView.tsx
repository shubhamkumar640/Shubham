import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Loader2,
  Play,
  RefreshCw,
} from 'lucide-react';
import type {
  ExamItem,
  SessionType,
  StudyPlan,
  StudyPreferences,
  StudySession,
} from '../types';
import {
  formatDuration,
  formatShortDate,
  getLocalDateIso,
} from '../utils/dateUtils';

interface ScheduleViewProps {
  exams: ExamItem[];
  plan: StudyPlan;
  preferences: StudyPreferences;
  isOptimizing: boolean;
  deepThinking: boolean;
  customInstructions: string;
  onToggleDeepThinking: (enabled: boolean) => void;
  onChangeCustomInstructions: (val: string) => void;
  onUpdatePreferences: (prefs: StudyPreferences) => void;
  onOptimizePlan: () => void;
  onToggleSessionComplete: (sessionId: string) => void;
  onStartSessionTimer: (session: StudySession) => void;
  onLaunchHomeworkForTask: (courseCode: string, problemPrompt: string) => void;
}

const SESSION_TYPES: Array<'all' | SessionType> = [
  'all',
  'Active Recall',
  'Practice Problems',
  'Concept Review',
  'Mock Exam',
  'Homework Sprint',
];

export function ScheduleView({
  exams,
  plan,
  preferences,
  isOptimizing,
  deepThinking,
  customInstructions,
  onToggleDeepThinking,
  onChangeCustomInstructions,
  onUpdatePreferences,
  onOptimizePlan,
  onToggleSessionComplete,
  onStartSessionTimer,
  onLaunchHomeworkForTask,
}: ScheduleViewProps) {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | SessionType>('all');

  const todayIso = getLocalDateIso();

  const courseCodes = useMemo(() => {
    const set = new Set<string>();
    exams.forEach((e) => set.add(e.courseCode));
    plan.sessions.forEach((s) => set.add(s.courseCode));
    return Array.from(set);
  }, [exams, plan.sessions]);

  const filteredSessions = useMemo(() => {
    return plan.sessions
      .filter((s) => courseFilter === 'all' || s.courseCode === courseFilter)
      .filter((s) => typeFilter === 'all' || s.sessionType === typeFilter)
      .sort((a, b) => {
        const d = a.date.localeCompare(b.date);
        return d !== 0 ? d : a.timeSlot.localeCompare(b.timeSlot);
      });
  }, [plan.sessions, courseFilter, typeFilter]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    for (const session of filteredSessions) {
      const existing = map.get(session.date) || [];
      existing.push(session);
      map.set(session.date, existing);
    }
    return Array.from(map.entries());
  }, [filteredSessions]);

  return (
    <div className="space-y-8">
      {/* Header & Strategy Summary */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-sm text-slate-500">
            Spaced-Repetition Optimizer ·{' '}
            <span className="font-mono tabular-nums">
              {plan.weeklyHoursAllocated.toFixed(1)} hrs
            </span>{' '}
            weekly target
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Optimized Review Schedule
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {plan.strategySummary}
          </p>
        </div>

        {/* Inline Schedule Budget Controls */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shrink-0">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Daily Limit</span>
            <select
              value={preferences.dailyHours}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  dailyHours: Number(e.target.value),
                })
              }
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
            >
              <option value={2}>2.0 hrs</option>
              <option value={3}>3.0 hrs</option>
              <option value={3.5}>3.5 hrs</option>
              <option value={4.5}>4.5 hrs</option>
              <option value={6}>6.0 hrs</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Window</span>
            <select
              value={preferences.preferredWindow}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  preferredWindow: e.target
                    .value as StudyPreferences['preferredWindow'],
                })
              }
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="balanced">Balanced</option>
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onOptimizePlan}
            disabled={isOptimizing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isOptimizing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Re-optimize</span>
          </button>
        </div>
      </div>

      {/* Natural-Language AI Schedule Coach & Deep Thinking Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onOptimizePlan();
        }}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
      >
        <div className="flex-1">
          <label
            htmlFor="schedule-coach-input"
            className="block text-xs font-medium text-slate-700"
          >
            Ask AI Coach to Reshape Your Week
          </label>
          <input
            id="schedule-coach-input"
            type="text"
            value={customInstructions}
            onChange={(e) => onChangeCustomInstructions(e.target.value)}
            placeholder="e.g. I have cricket practice Thursday 5-7 PM; put extra Maths & Science before Friday"
            className="mt-1 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:pt-5 shrink-0">
          <div
            role="group"
            aria-label="Schedule reasoning depth"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => onToggleDeepThinking(false)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                !deepThinking
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => onToggleDeepThinking(true)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                deepThinking
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Deep Think
            </button>
          </div>

          <button
            type="submit"
            disabled={isOptimizing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            {isOptimizing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isOptimizing ? 'Adjusting…' : 'Apply to Schedule'}</span>
          </button>
        </div>
      </form>

      {/* Course Time Allocation Strip */}
      {plan.courseAllocations.length > 0 && (
        <section
          aria-label="Course hour allocations"
          className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white md:grid-cols-2 md:divide-y-0 md:divide-x lg:grid-cols-4"
        >
          {plan.courseAllocations.map((alloc) => {
            const urgencyColor =
              alloc.urgencyLevel === 'Urgent'
                ? 'text-red-700'
                : alloc.urgencyLevel === 'Elevated'
                ? 'text-amber-700'
                : 'text-emerald-700';

            return (
              <div key={alloc.courseCode} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {alloc.courseCode}
                  </span>
                  <span className={`text-xs font-medium ${urgencyColor}`}>
                    {alloc.urgencyLevel}
                  </span>
                </div>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {alloc.targetHours} hrs
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {alloc.rationale}
                </p>
              </div>
            );
          })}
        </section>
      )}

      {/* Interactive Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setCourseFilter('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              courseFilter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Courses
          </button>
          {courseCodes.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setCourseFilter(code)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                courseFilter === code
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {code}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <span>Session Type</span>
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | SessionType)
            }
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
          >
            {SESSION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All Session Types' : t}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Multi-Day Timeline */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No sessions match the selected filters
          </p>
          <button
            type="button"
            onClick={() => {
              setCourseFilter('all');
              setTypeFilter('all');
            }}
            className="mt-3 text-sm font-medium text-blue-700 hover:text-blue-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map(([dateIso, sessions]) => {
            const totalDayMins = sessions.reduce(
              (sum, s) => sum + s.durationMinutes,
              0
            );
            const isToday = dateIso === todayIso;

            return (
              <section key={dateIso} className="space-y-2.5">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    {isToday ? `Today · ${formatShortDate(dateIso)}` : formatShortDate(dateIso)}
                  </h2>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {formatDuration(totalDayMins)} total · {sessions.length}{' '}
                    {sessions.length === 1 ? 'session' : 'sessions'}
                  </span>
                </div>

                <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                  {sessions.map((session) => {
                    const isUrgent = session.priority === 'Urgent';
                    return (
                      <div
                        key={session.id}
                        className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between ${
                          session.completed ? 'bg-slate-50/70' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleSessionComplete(session.id)}
                            aria-label={
                              session.completed
                                ? `Mark ${session.topicName} incomplete`
                                : `Mark ${session.topicName} complete`
                            }
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              session.completed
                                ? 'border-emerald-700 bg-emerald-700 text-white'
                                : 'border-slate-300 bg-white hover:border-blue-700'
                            }`}
                          >
                            {session.completed && (
                              <Check className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                              <span className="font-mono font-medium text-slate-700 tabular-nums">
                                {session.timeSlot}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-slate-900">
                                {session.courseCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{session.sessionType}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatDuration(session.durationMinutes)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{session.spacedRepetitionInterval}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  isUrgent ? 'text-red-700' : 'text-slate-600'
                                }`}
                              >
                                {isUrgent && (
                                  <AlertTriangle className="h-3 w-3" />
                                )}
                                {session.priority}
                              </span>
                            </div>

                            <p
                              className={`mt-1 text-sm font-semibold ${
                                session.completed
                                  ? 'text-slate-500 line-through'
                                  : 'text-slate-900'
                              }`}
                            >
                              {session.topicName}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                              {session.studyBrief}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 sm:shrink-0 pl-8 sm:pl-0">
                          {!session.completed && (
                            <button
                              type="button"
                              onClick={() => onStartSessionTimer(session)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <Play className="h-3.5 w-3.5 text-blue-700" />
                              <span>Start</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onLaunchHomeworkForTask(
                                session.courseCode,
                                `Guide me through practicing "${session.topicName}" (${session.courseCode}). Task: ${session.studyBrief}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Tutor</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
