import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Play,
  Plus,
} from 'lucide-react';
import type {
  AssignmentItem,
  ExamItem,
  GradeLevel,
  HomeworkAssistantMode,
  NavTab,
  StudyPlan,
  StudySession,
} from '../types';
import {
  addDaysIso,
  daysBetweenIso,
  formatCountdownLabel,
  formatDuration,
  formatShortDate,
  getLocalDateIso,
} from '../utils/dateUtils';
import { AssignmentAiOfferCard } from './AssignmentAiOfferCard';
import { StudySoundtrackPanel } from './StudySoundtrackPanel';

interface OverviewViewProps {
  gradeLevel: GradeLevel;
  exams: ExamItem[];
  assignments: AssignmentItem[];
  plan: StudyPlan;
  onSwitchGradeLevel: (grade: GradeLevel) => void;
  onToggleSessionComplete: (sessionId: string) => void;
  onStartSessionTimer: (session: StudySession) => void;
  onAddAssignment: (assignment: AssignmentItem) => void;
  onLaunchHomeworkForTask: (
    courseCode: string,
    problemPrompt: string,
    mode?: HomeworkAssistantMode,
    autoRun?: boolean
  ) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenRecallCheck: (exam: ExamItem) => void;
  onOpenMockExam: (exam: ExamItem) => void;
}

export function OverviewView({
  gradeLevel,
  exams,
  assignments,
  plan,
  onSwitchGradeLevel,
  onToggleSessionComplete,
  onStartSessionTimer,
  onAddAssignment,
  onLaunchHomeworkForTask,
  onNavigateTab,
  onOpenRecallCheck,
  onOpenMockExam,
}: OverviewViewProps) {
  const todayIso = getLocalDateIso();
  const [showQuickHwForm, setShowQuickHwForm] = useState(false);
  const [quickHwTitle, setQuickHwTitle] = useState('');
  const [quickHwCourse, setQuickHwCourse] = useState(
    exams[0]?.courseCode || 'MATH 8'
  );
  const [quickHwDueDate, setQuickHwDueDate] = useState(addDaysIso(todayIso, 3));
  const [offeredAssignment, setOfferedAssignment] =
    useState<AssignmentItem | null>(null);

  const effectiveQuickHwCourse =
    exams.some((e) => e.courseCode === quickHwCourse) ||
    quickHwCourse === 'General'
      ? quickHwCourse
      : exams[0]?.courseCode || 'General';

  function handleQuickAddHw(e: React.FormEvent) {
    e.preventDefault();
    if (!quickHwTitle.trim()) return;
    const newHw: AssignmentItem = {
      id: `hw-${Date.now()}`,
      courseCode: effectiveQuickHwCourse.trim() || 'GENERAL',
      title: quickHwTitle.trim(),
      dueDate: quickHwDueDate,
      estimatedMinutes: 45,
      completed: false,
    };
    onAddAssignment(newHw);
    setOfferedAssignment(newHw);
    setQuickHwTitle('');
    setShowQuickHwForm(false);
  }

  const sortedExams = [...exams].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );
  const nextExam = sortedExams.find(
    (e) => daysBetweenIso(todayIso, e.examDate) >= 0
  );

  const todaysSessions = plan.sessions.filter((s) => s.date === todayIso);
  const queueSessions =
    todaysSessions.length > 0
      ? todaysSessions
      : plan.sessions.filter((s) => s.date >= todayIso).slice(0, 4);

  const completedMinutesToday = todaysSessions
    .filter((s) => s.completed)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const plannedMinutesToday = todaysSessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0
  );

  const allTopics = exams.flatMap((e) => e.topics);
  const masteredCount = allTopics.filter((t) => t.mastery >= 4).length;

  const pendingAssignments = assignments
    .filter((a) => !a.completed)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="space-y-8">
      {/* Page Intro */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {formatShortDate(todayIso)} · {gradeLevel} Exam &amp; Homework
            Planner
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Today’s Study Focus
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div
            role="group"
            aria-label="Select school class syllabus"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(['Class 8', 'Class 9'] as const).map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => onSwitchGradeLevel(grade)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  gradeLevel === grade
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {grade}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('homework')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <span>Open Homework Tutor</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4-Column Summary Strip */}
      <section
        aria-label="Study summary metrics"
        className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Next Exam</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {nextExam
              ? formatCountdownLabel(daysBetweenIso(todayIso, nextExam.examDate))
              : 'None set'}
          </p>
          <p className="mt-1 truncate text-xs text-slate-600">
            {nextExam
              ? `${nextExam.courseCode} · ${nextExam.examTitle}`
              : 'Add an exam to start'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Today’s Study</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {completedMinutesToday} / {plannedMinutesToday} min
          </p>
          <p className="mt-1 text-xs text-slate-600 tabular-nums">
            {todaysSessions.filter((s) => s.completed).length} of{' '}
            {todaysSessions.length} blocks finished
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Topics Mastered</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {masteredCount} / {allTopics.length}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Rated 4+ out of 5 confidence
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Pending Homework</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {pendingAssignments.length} due
          </p>
          <p className="mt-1 truncate text-xs text-slate-600">
            {pendingAssignments[0]
              ? `Next: ${pendingAssignments[0].courseCode} (${formatShortDate(
                  pendingAssignments[0].dueDate
                )})`
              : 'All assignments complete'}
          </p>
        </div>
      </section>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Today's Review Queue */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                {todaysSessions.length > 0
                  ? 'Scheduled for Today'
                  : 'Next Up in Your Plan'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {plan.isAiGenerated
                  ? 'Optimized via spaced repetition around your exam dates.'
                  : 'Starter plan active — click Optimize Plan after updating exams.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Full Schedule
            </button>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {queueSessions.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-900">
                  No study sessions scheduled yet
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Add upcoming exams and click Optimize Plan to build your
                  review calendar.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('exams')}
                  className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Manage Exams
                </button>
              </div>
            ) : (
              queueSessions.map((session) => {
                const isUrgent = session.priority === 'Urgent';
                return (
                  <div
                    key={session.id}
                    className={`p-5 transition-colors ${
                      session.completed ? 'bg-slate-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-4">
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
                        {session.completed && <Check className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="font-mono font-medium text-slate-700 tabular-nums">
                            {session.timeSlot}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-slate-800">
                            {session.courseCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{session.sessionType}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDuration(session.durationMinutes)}
                          </span>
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

                        <h3
                          className={`mt-1.5 text-base font-semibold ${
                            session.completed
                              ? 'text-slate-500 line-through'
                              : 'text-slate-900'
                          }`}
                        >
                          {session.topicName}
                        </h3>

                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {session.studyBrief}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-4">
                          {!session.completed && (
                            <button
                              type="button"
                              onClick={() => onStartSessionTimer(session)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <Play className="h-3.5 w-3.5 text-blue-700" />
                              <span>Start Session</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              onLaunchHomeworkForTask(
                                session.courseCode,
                                `Help me review and practice "${session.topicName}" for ${session.courseCode}. Specifically: ${session.studyBrief}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Practice in Tutor</span>
                          </button>

                          <span className="ml-auto text-xs text-slate-400">
                            {session.spacedRepetitionInterval}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Upcoming Exams & Homework Deadlines */}
        <aside className="lg:col-span-5 space-y-8">
          {/* Exam Readiness */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Exam Readiness
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('exams')}
                className="text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                Edit Exams
              </button>
            </div>

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {sortedExams.map((exam) => {
                const daysLeft = daysBetweenIso(todayIso, exam.examDate);
                const avgMastery =
                  exam.topics.length > 0
                    ? exam.topics.reduce((s, t) => s + t.mastery, 0) /
                      exam.topics.length
                    : 0;
                const readinessPct = Math.round((avgMastery / 5) * 100);
                const urgencyLabel =
                  daysLeft <= 5
                    ? 'Urgent'
                    : daysLeft <= 10
                    ? 'Approaching'
                    : 'On Track';
                const urgencyTextClass =
                  daysLeft <= 5
                    ? 'text-red-700'
                    : daysLeft <= 10
                    ? 'text-amber-700'
                    : 'text-emerald-700';

                return (
                  <div key={exam.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {exam.courseCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(exam.examDate)}</span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                          {exam.examTitle}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCountdownLabel(daysLeft)}
                        </p>
                        <p className={`text-xs font-medium ${urgencyTextClass}`}>
                          {urgencyLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-blue-700 transition-all duration-300"
                          style={{ width: `${readinessPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0">
                        {avgMastery.toFixed(1)}/5.0
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenRecallCheck(exam)}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                      >
                        Quiz Topic
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenMockExam(exam)}
                        className="text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
                      >
                        Mock Test
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending Homework Quick-Launch */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Homework Queue
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowQuickHwForm((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showQuickHwForm ? 'Cancel' : 'Add Homework'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('exams')}
                  className="text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Manage All
                </button>
              </div>
            </div>

            {showQuickHwForm && (
              <form
                onSubmit={handleQuickAddHw}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
              >
                <input
                  type="text"
                  required
                  value={quickHwTitle}
                  onChange={(e) => setQuickHwTitle(e.target.value)}
                  placeholder="Enter homework assignment or topic (e.g. Linear Equations Worksheet)"
                  className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={effectiveQuickHwCourse}
                    onChange={(e) => setQuickHwCourse(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.courseCode}>
                        {ex.courseCode}
                      </option>
                    ))}
                    <option value="General">General</option>
                  </select>
                  <input
                    type="date"
                    value={quickHwDueDate}
                    onChange={(e) => setQuickHwDueDate(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Save Assignment
                </button>
              </form>
            )}

            {offeredAssignment && (
              <AssignmentAiOfferCard
                assignment={offeredAssignment}
                onChooseOption={(hw, chosenMode) => {
                  setOfferedAssignment(null);
                  onLaunchHomeworkForTask(
                    hw.courseCode,
                    hw.title,
                    chosenMode,
                    true
                  );
                }}
                onDismiss={() => setOfferedAssignment(null)}
              />
            )}

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {pendingAssignments.length === 0 ? (
                <p className="p-5 text-sm text-slate-600">
                  No pending assignments. Add one above or open the Homework
                  Tutor directly.
                </p>
              ) : (
                pendingAssignments.slice(0, 4).map((hw) => {
                  const daysDue = daysBetweenIso(todayIso, hw.dueDate);
                  return (
                    <div
                      key={hw.id}
                      className="flex items-center justify-between gap-4 p-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {hw.courseCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" />
                            {formatDuration(hw.estimatedMinutes)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Due {formatShortDate(hw.dueDate)} (
                            {formatCountdownLabel(daysDue)})
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-medium text-slate-900">
                          {hw.title}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOfferedAssignment(hw)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        AI Help
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <StudySoundtrackPanel />
        </aside>
      </div>
    </div>
  );
}
