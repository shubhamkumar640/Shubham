import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Lightbulb,
  Loader2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AssignmentItem,
  ConceptExplanation,
  ExamItem,
  FollowUpMessage,
  GradeLevel,
  HomeworkAssistantMode,
  HomeworkMode,
  HomeworkPrefill,
  HomeworkSolution,
  PracticeProblemSet,
  SavedHomeworkEntry,
} from '../types';
import { SAMPLE_HOMEWORK_BY_GRADE } from '../data/starterData';
import {
  askHomeworkFollowUp,
  explainHomeworkConcepts,
  generateHomeworkPractice,
  solveHomeworkProblem,
} from '../services/api';
import { formatShortDate } from '../utils/dateUtils';

interface HomeworkViewProps {
  gradeLevel: GradeLevel;
  exams: ExamItem[];
  assignments: AssignmentItem[];
  savedEntries: SavedHomeworkEntry[];
  onSaveEntry: (entry: SavedHomeworkEntry) => void;
  onDeleteEntry: (id: string) => void;
  prefillTask: HomeworkPrefill | null;
  onConsumePrefill: () => void;
}

const MODE_OPTIONS: Array<{
  id: HomeworkAssistantMode;
  label: string;
  helper: string;
  ctaLabel: string;
}> = [
  {
    id: 'explain-concepts',
    label: 'Explain Concepts',
    helper: 'Breaks down the core theory, formulas, and intuition behind this assignment.',
    ctaLabel: 'Explain Core Concepts',
  },
  {
    id: 'practice-problems',
    label: 'Practice Problems',
    helper: 'Generates 3 graduated practice problems with progressive hints and solutions.',
    ctaLabel: 'Generate Practice Set',
  },
  {
    id: 'step-by-step',
    label: 'Step-by-Step',
    helper: 'Guides you through the problem-solving process one logical step at a time.',
    ctaLabel: 'Guide Step-by-Step',
  },
  {
    id: 'socratic',
    label: 'Socratic Hints',
    helper: 'Asks scaffolded checkpoint questions so you reach the answer yourself.',
    ctaLabel: 'Start Socratic Guide',
  },
  {
    id: 'check-work',
    label: 'Check My Work',
    helper: 'Pinpoints where your attempt holds up or needs correction.',
    ctaLabel: 'Check My Attempt',
  },
];

export function HomeworkView({
  gradeLevel,
  exams,
  assignments,
  savedEntries,
  onSaveEntry,
  onDeleteEntry,
  prefillTask,
  onConsumePrefill,
}: HomeworkViewProps) {
  const [courseCode, setCourseCode] = useState<string>(
    exams[0]?.courseCode || 'General'
  );
  const [mode, setMode] = useState<HomeworkAssistantMode>('step-by-step');
  const [deepThinking, setDeepThinking] = useState(false);
  const [problemText, setProblemText] = useState('');
  const [studentAttempt, setStudentAttempt] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(
    undefined
  );

  const [isSolving, setIsSolving] = useState(false);
  const [solveError, setSolveError] = useState<string | null>(null);

  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [solution, setSolution] = useState<HomeworkSolution | null>(null);
  const [conceptResult, setConceptResult] = useState<ConceptExplanation | null>(
    null
  );
  const [practiceResult, setPracticeResult] =
    useState<PracticeProblemSet | null>(null);

  const [followUps, setFollowUps] = useState<FollowUpMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState('');
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);

  const [revealedCheckSteps, setRevealedCheckSteps] = useState<
    Record<number, boolean>
  >({});
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>(
    {}
  );
  const [revealedSolutions, setRevealedSolutions] = useState<
    Record<number, boolean>
  >({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const courseOptions = Array.from(
    new Set([...exams.map((e) => e.courseCode), 'General'])
  );

  useEffect(() => {
    if (!courseOptions.includes(courseCode)) {
      setCourseCode(exams[0]?.courseCode || 'General');
    }
  }, [courseOptions, courseCode, exams]);

  const pendingAssignments = assignments.filter((a) => !a.completed);

  const getCourseContextLabel = useCallback(
    (code: string) => {
      const selectedExam = exams.find((e) => e.courseCode === code);
      return selectedExam
        ? `${selectedExam.courseCode} — ${selectedExam.courseName}`
        : code && code !== 'General'
        ? code
        : 'General Academic';
    },
    [exams]
  );

  const runAssistant = useCallback(
    async (params: {
      targetMode: HomeworkAssistantMode;
      targetCourse: string;
      targetProblem: string;
      targetAttempt?: string;
      targetImgBase64?: string;
      targetImgMime?: string;
    }) => {
      const {
        targetMode,
        targetCourse,
        targetProblem,
        targetAttempt,
        targetImgBase64,
        targetImgMime,
      } = params;

      if (!targetProblem.trim() && !targetImgBase64) {
        setSolveError(
          'Enter a homework assignment, problem, or attach a photo of the question.'
        );
        return;
      }

      setIsSolving(true);
      setSolveError(null);
      setRevealedCheckSteps({});
      setRevealedHints({});
      setRevealedSolutions({});
      setFollowUps([]);

      const courseContext = getCourseContextLabel(targetCourse);

      try {
        if (targetMode === 'explain-concepts') {
          const concepts = await explainHomeworkConcepts({
            problemText: targetProblem,
            courseContext,
            gradeLevel,
            imageBase64: targetImgBase64,
            imageMimeType: targetImgMime,
            deepThinking,
          });
          setConceptResult(concepts);
          setSolution(null);
          setPracticeResult(null);
          setActiveEntryId(null);
        } else if (targetMode === 'practice-problems') {
          const practice = await generateHomeworkPractice({
            problemText: targetProblem,
            courseContext,
            gradeLevel,
            imageBase64: targetImgBase64,
            imageMimeType: targetImgMime,
            deepThinking,
          });
          setPracticeResult(practice);
          setSolution(null);
          setConceptResult(null);
          setActiveEntryId(null);
        } else {
          const solveMode: HomeworkMode = targetMode;
          const result = await solveHomeworkProblem({
            problemText: targetProblem,
            courseContext,
            gradeLevel,
            mode: solveMode,
            studentAttempt: targetAttempt?.trim() || undefined,
            imageBase64: targetImgBase64,
            imageMimeType: targetImgMime,
            deepThinking,
          });

          const entryId = `hw-entry-${Date.now()}`;
          setSolution(result);
          setConceptResult(null);
          setPracticeResult(null);
          setActiveEntryId(entryId);

          onSaveEntry({
            id: entryId,
            createdAt: new Date().toISOString(),
            courseCode: targetCourse,
            mode: solveMode,
            problemText:
              targetProblem.trim() || '(Uploaded image of homework problem)',
            hasImage: Boolean(targetImgBase64),
            solution: result,
            followUps: [],
          });
        }
      } catch (err) {
        setSolveError(
          err instanceof Error
            ? err.message
            : 'Unable to analyze homework request.'
        );
      } finally {
        setIsSolving(false);
      }
    },
    [deepThinking, getCourseContextLabel, gradeLevel, onSaveEntry]
  );

  useEffect(() => {
    if (!prefillTask) return;
    const nextCourse = prefillTask.courseCode || 'General';
    const nextProblem = prefillTask.problemText;
    const nextMode = prefillTask.mode || 'step-by-step';
    const shouldAutoRun = Boolean(prefillTask.autoRun);

    setCourseCode(nextCourse);
    setProblemText(nextProblem);
    setMode(nextMode);
    setSolveError(null);
    onConsumePrefill();

    if (shouldAutoRun && nextProblem.trim()) {
      void runAssistant({
        targetMode: nextMode,
        targetCourse: nextCourse,
        targetProblem: nextProblem,
      });
    }
  }, [prefillTask, onConsumePrefill, runAssistant]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx !== -1) {
        setImagePreview(result);
        setImageBase64(result.slice(commaIdx + 1));
        setImageMimeType(file.type || 'image/png');
      }
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    setImagePreview(null);
    setImageBase64(undefined);
    setImageMimeType(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runAssistant({
      targetMode: mode,
      targetCourse: courseCode,
      targetProblem: problemText,
      targetAttempt: studentAttempt,
      targetImgBase64: imageBase64,
      targetImgMime: imageMimeType,
    });
  }

  function handleSwitchModeAndRun(nextMode: HomeworkAssistantMode, overrideProblem?: string) {
    const targetProblem = overrideProblem ?? problemText;
    if (overrideProblem) {
      setProblemText(overrideProblem);
    }
    setMode(nextMode);
    void runAssistant({
      targetMode: nextMode,
      targetCourse: courseCode,
      targetProblem,
      targetAttempt: studentAttempt,
      targetImgBase64: imageBase64,
      targetImgMime: imageMimeType,
    });
  }

  async function handleFollowUpSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!followUpInput.trim()) return;
    if (!solution && !conceptResult && !practiceResult) return;

    const question = followUpInput.trim();
    const userMsg: FollowUpMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      text: question,
    };
    const nextHistory = [...followUps, userMsg];
    setFollowUps(nextHistory);
    setFollowUpInput('');
    setIsAskingFollowUp(true);
    setSolveError(null);

    const summary = solution
      ? `${solution.conceptSummary} Final: ${solution.finalConclusion}`
      : conceptResult
      ? `${conceptResult.topicTitle}: ${conceptResult.bigPictureOverview}`
      : practiceResult
      ? `Practice set on ${practiceResult.focusArea}: ${practiceResult.strategyNote}`
      : '';

    try {
      const answer = await askHomeworkFollowUp({
        courseContext: getCourseContextLabel(courseCode),
        gradeLevel,
        mode,
        problemText: problemText || '(Uploaded problem image)',
        initialSolutionSummary: summary,
        history: followUps,
        question,
      });

      const modelMsg: FollowUpMessage = {
        id: `msg-m-${Date.now()}`,
        role: 'model',
        text: answer,
      };
      const updated = [...nextHistory, modelMsg];
      setFollowUps(updated);

      if (activeEntryId) {
        const existing = savedEntries.find((item) => item.id === activeEntryId);
        if (existing) {
          onSaveEntry({
            ...existing,
            followUps: updated,
          });
        }
      }
    } catch (err) {
      setSolveError(
        err instanceof Error ? err.message : 'Follow-up request failed.'
      );
    } finally {
      setIsAskingFollowUp(false);
    }
  }

  function loadSavedEntry(entry: SavedHomeworkEntry) {
    setActiveEntryId(entry.id);
    setCourseCode(entry.courseCode);
    setMode(entry.mode);
    setProblemText(entry.problemText);
    setSolution(entry.solution);
    setConceptResult(null);
    setPracticeResult(null);
    setFollowUps(entry.followUps || []);
    setRevealedCheckSteps({});
    setSolveError(null);
  }

  const activeModeObj =
    MODE_OPTIONS.find((m) => m.id === mode) || MODE_OPTIONS[0];
  const hasAnyOutput = Boolean(solution || conceptResult || practiceResult);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">
          {gradeLevel} Syllabus · Concept Explanations, Practice Problems &amp;
          Step-by-Step Help
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 text-balance">
          Homework Workspace
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left Pane: Input, Pending Assignments, & Saved History */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-5"
          >
            {/* Pending Assignment Quick-Picker */}
            {pendingAssignments.length > 0 && (
              <div>
                <label
                  htmlFor="homework-assignment-select"
                  className="text-xs font-medium text-slate-700"
                >
                  Load From Upcoming Assignments
                </label>
                <select
                  id="homework-assignment-select"
                  value=""
                  onChange={(e) => {
                    const selected = pendingAssignments.find(
                      (a) => a.id === e.target.value
                    );
                    if (selected) {
                      setCourseCode(selected.courseCode);
                      setProblemText(selected.title);
                    }
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
                >
                  <option value="">
                    Select a pending homework assignment…
                  </option>
                  {pendingAssignments.map((hw) => (
                    <option key={hw.id} value={hw.id}>
                      {hw.courseCode} · {hw.title} (Due{' '}
                      {formatShortDate(hw.dueDate)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Course & Tutoring Mode */}
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Course Context
                </span>
                <select
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                >
                  {courseOptions.map((code) => {
                    const ex = exams.find((item) => item.courseCode === code);
                    return (
                      <option key={code} value={code}>
                        {ex ? `${code} — ${ex.courseName}` : 'General Academic'}
                      </option>
                    );
                  })}
                </select>
              </label>

              <div>
                <span className="text-xs font-medium text-slate-700">
                  How Should AI Help?
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                  {MODE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMode(opt.id)}
                      className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        mode === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {activeModeObj.helper}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs font-medium text-slate-700">
                  AI Reasoning Depth
                </span>
                <div
                  role="group"
                  aria-label="Homework AI reasoning depth"
                  className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    onClick={() => setDeepThinking(false)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      !deepThinking
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeepThinking(true)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      deepThinking
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Deep Think
                  </button>
                </div>
              </div>
            </div>

            {/* Problem Input */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="homework-problem-input"
                  className="text-xs font-medium text-slate-700"
                >
                  Homework Assignment or Problem
                </label>
                <div className="flex items-center gap-2 text-xs">
                  {SAMPLE_HOMEWORK_BY_GRADE[gradeLevel].map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setCourseCode(sample.courseCode);
                        setProblemText(sample.problemText);
                      }}
                      className="text-blue-700 hover:underline whitespace-nowrap"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                id="homework-problem-input"
                rows={5}
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                placeholder="Enter your assignment topic, paste a problem statement, or attach a screenshot…"
                className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
            </div>

            {/* Student Attempt */}
            {(mode === 'check-work' || studentAttempt.length > 0) && (
              <div>
                <label
                  htmlFor="student-attempt-input"
                  className="text-xs font-medium text-slate-700"
                >
                  Your Attempt {mode !== 'check-work' && '(Optional)'}
                </label>
                <textarea
                  id="student-attempt-input"
                  rows={3}
                  value={studentAttempt}
                  onChange={(e) => setStudentAttempt(e.target.value)}
                  placeholder="Write your steps or proposed answer so the tutor can verify where your reasoning holds…"
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                />
              </div>
            )}

            {/* Photo Upload */}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
                id="homework-image-upload"
              />

              {imagePreview ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={imagePreview}
                      alt="Uploaded homework problem"
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded object-cover border border-slate-200 shrink-0"
                    />
                    <span className="truncate text-xs font-medium text-slate-700">
                      Problem image attached
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearImage}
                    aria-label="Remove attached image"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/50 px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  <ImagePlus className="h-4 w-4 text-slate-500" />
                  <span>Attach photo or screenshot of problem</span>
                </button>
              )}
            </div>

            {solveError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{solveError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSolving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSolving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isSolving ? 'Preparing AI guidance…' : activeModeObj.ctaLabel}
              </span>
            </button>
          </form>

          {/* Saved Homework History */}
          {savedEntries.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Walkthroughs
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {savedEntries.length} saved
                </span>
              </div>
              <div className="divide-y divide-slate-200 max-h-72 overflow-y-auto">
                {savedEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex items-start justify-between gap-3 px-5 py-3 transition-colors ${
                      activeEntryId === entry.id
                        ? 'bg-blue-50/50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadSavedEntry(entry)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {entry.courseCode}
                        </span>{' '}
                        · {entry.mode}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                        {entry.problemText}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label="Delete saved homework entry"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Pane: Concept Explanation, Practice Problems, or Step-by-Step Tutor */}
        <div className="lg:col-span-7">
          {isSolving ? (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
              <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-7 w-3/4 animate-pulse rounded bg-slate-200" />
              <div className="space-y-3 pt-4">
                <div className="h-24 w-full animate-pulse rounded-lg bg-slate-100" />
                <div className="h-24 w-full animate-pulse rounded-lg bg-slate-100" />
                <div className="h-20 w-full animate-pulse rounded-lg bg-slate-100" />
              </div>
            </div>
          ) : !hasAnyOutput ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <BookmarkCheck className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 font-display text-xl font-semibold text-slate-900">
                Choose How You Want to Learn
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
                Select an upcoming assignment or enter a problem on the left.
                Use{' '}
                <strong className="font-medium text-slate-800">
                  Explain Concepts
                </strong>{' '}
                to build intuition first,{' '}
                <strong className="font-medium text-slate-800">
                  Practice Problems
                </strong>{' '}
                to drill similar questions, or{' '}
                <strong className="font-medium text-slate-800">
                  Step-by-Step
                </strong>{' '}
                to work through a specific problem together.
              </p>
            </div>
          ) : (
            <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6">
              {/* 1. Explain Concepts Output */}
              {conceptResult && (
                <>
                  <div className="border-b border-slate-200 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {courseCode} · Concept Breakdown
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchModeAndRun('practice-problems')
                          }
                          className="font-medium text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Try Practice Problems
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchModeAndRun('step-by-step')}
                          className="font-medium text-slate-700 hover:underline whitespace-nowrap"
                        >
                          Switch to Step-by-Step
                        </button>
                      </div>
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                      {conceptResult.topicTitle}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {conceptResult.bigPictureOverview}
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {conceptResult.concepts.map((concept, idx) => (
                      <div key={idx} className="py-5 first:pt-0 last:pb-0">
                        <h3 className="font-sans text-base font-semibold text-slate-900">
                          <span className="font-mono text-xs text-blue-700 tabular-nums mr-2">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {concept.name}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">
                          {concept.intuition}
                        </p>
                        {concept.formalRuleOrFormula && (
                          <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 font-mono text-xs text-slate-900 whitespace-pre-wrap">
                            {concept.formalRuleOrFormula}
                          </pre>
                        )}
                        <p className="mt-2.5 text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">
                            When to apply:
                          </span>{' '}
                          {concept.whenToUse}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Quick Worked Example
                    </p>
                    <p className="text-sm font-medium text-slate-900">
                      {conceptResult.miniWorkedExample.prompt}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                      {conceptResult.miniWorkedExample.walkthrough}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Common Mistakes to Avoid
                      </h4>
                      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                        {conceptResult.commonMistakes.map((m, idx) => (
                          <li key={idx}>· {m}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Readiness Check
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-blue-800">
                        {conceptResult.readinessCheckQuestion}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* 2. Practice Problems Output */}
              {practiceResult && (
                <>
                  <div className="border-b border-slate-200 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {courseCode} · Targeted Practice Set
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchModeAndRun('explain-concepts')
                          }
                          className="font-medium text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Explain Concepts First
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchModeAndRun('step-by-step')}
                          className="font-medium text-slate-700 hover:underline whitespace-nowrap"
                        >
                          Step-by-Step Mode
                        </button>
                      </div>
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                      {practiceResult.focusArea}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {practiceResult.strategyNote}
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {practiceResult.problems.map((prob) => {
                      const showHint = Boolean(revealedHints[prob.number]);
                      const showSolution = Boolean(
                        revealedSolutions[prob.number]
                      );

                      return (
                        <div
                          key={prob.number}
                          className="py-5 first:pt-0 last:pb-0 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span>
                              <span className="font-mono font-semibold text-blue-700 tabular-nums">
                                Problem {prob.number}
                              </span>{' '}
                              · {prob.tier}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleSwitchModeAndRun(
                                  'step-by-step',
                                  prob.question
                                )
                              }
                              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline whitespace-nowrap"
                            >
                              <span>Guide step-by-step</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>

                          <p className="text-sm font-medium leading-relaxed text-slate-900">
                            {prob.question}
                          </p>

                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedHints((prev) => ({
                                  ...prev,
                                  [prob.number]: !prev[prob.number],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                              <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setRevealedSolutions((prev) => ({
                                  ...prev,
                                  [prob.number]: !prev[prob.number],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                            >
                              <span>
                                {showSolution
                                  ? 'Hide Solution'
                                  : 'Reveal Solution'}
                              </span>
                            </button>
                          </div>

                          {showHint && (
                            <p className="rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950">
                              <span className="font-semibold">Hint:</span>{' '}
                              {prob.hint}
                            </p>
                          )}

                          {showSolution && (
                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
                              <p className="text-xs font-semibold text-slate-900">
                                Worked Solution
                              </p>
                              <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
                                {prob.workedSolution}
                              </p>
                              <p className="pt-1 font-mono text-xs font-semibold text-slate-900">
                                Answer: {prob.finalAnswer}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* 3. Step-by-Step / Socratic / Check-Work Output */}
              {solution && (
                <>
                  <div className="border-b border-slate-200 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {solution.subjectDetected}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{solution.difficultyLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeModeObj.label}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchModeAndRun('explain-concepts')
                          }
                          className="font-medium text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Explain Concepts
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSwitchModeAndRun('practice-problems')
                          }
                          className="font-medium text-slate-700 hover:underline whitespace-nowrap"
                        >
                          More Practice
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-base font-medium leading-relaxed text-slate-900">
                      {solution.conceptSummary}
                    </p>
                  </div>

                  {solution.attemptDiagnosis && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
                      <p className="text-xs font-semibold text-amber-900">
                        Attempt Review
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-amber-950">
                        {solution.attemptDiagnosis}
                      </p>
                    </div>
                  )}

                  <div className="divide-y divide-slate-200">
                    {solution.steps.map((step) => {
                      const isCheckOpen = Boolean(
                        revealedCheckSteps[step.stepNumber]
                      );
                      return (
                        <div
                          key={step.stepNumber}
                          className="py-5 first:pt-0 last:pb-0"
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                              {String(step.stepNumber).padStart(2, '0')}.
                            </span>
                            <h3 className="font-sans text-base font-semibold text-slate-900">
                              {step.title}
                            </h3>
                          </div>

                          <p className="mt-2 text-sm leading-relaxed text-slate-700">
                            {step.explanation}
                          </p>

                          {step.mathOrCode && (
                            <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs leading-relaxed text-slate-900 whitespace-pre-wrap">
                              {step.mathOrCode}
                            </pre>
                          )}

                          {step.checkQuestion && (
                            <div className="mt-3">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedCheckSteps((prev) => ({
                                    ...prev,
                                    [step.stepNumber]: !prev[step.stepNumber],
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                              >
                                {isCheckOpen ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )}
                                <span>Self-check prompt</span>
                              </button>
                              {isCheckOpen && (
                                <p className="mt-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                                  {step.checkQuestion}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Key Rules &amp; Formulas
                      </h4>
                      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                        {solution.keyFormulasOrRules.map((rule, idx) => (
                          <li key={idx} className="font-mono">
                            · {rule}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">
                        Common Pitfall to Watch
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-slate-700">
                        {solution.commonPitfall}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-900">
                      {mode === 'socratic'
                        ? 'Next Step for You'
                        : 'Verified Conclusion'}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {solution.finalConclusion}
                    </p>
                    {solution.socraticPrompt && (
                      <p className="mt-2 text-xs font-medium text-blue-700">
                        Check yourself: {solution.socraticPrompt}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Follow-up Conversation (available for Concepts, Practice, and Step-by-Step) */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                <h4 className="text-sm font-semibold text-slate-900">
                  Ask a Follow-Up Question
                </h4>

                {followUps.length > 0 && (
                  <div className="space-y-3">
                    {followUps.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-lg p-3.5 text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-slate-100 text-slate-900 ml-6'
                            : 'border border-slate-200 bg-white text-slate-800 mr-6'
                        }`}
                      >
                        <p className="mb-1 text-xs font-semibold text-slate-500">
                          {msg.role === 'user' ? 'You' : 'Tutor'}
                        </p>
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleFollowUpSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="Ask for clarification, another hint, or a related example…"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isAskingFollowUp || !followUpInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {isAskingFollowUp ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>Ask</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
