import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ClipboardCheck,
  FileScan,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AssignmentItem,
  ExamItem,
  GradeLevel,
  HomeworkAssistantMode,
  ScannedSyllabusResult,
  StudyPreferences,
  TopicItem,
} from '../types';
import {
  addDaysIso,
  daysBetweenIso,
  formatCountdownLabel,
  formatDuration,
  formatShortDate,
  getLocalDateIso,
} from '../utils/dateUtils';
import { scanSyllabusWithAi } from '../services/api';
import { AssignmentAiOfferCard } from './AssignmentAiOfferCard';

interface ExamsViewProps {
  exams: ExamItem[];
  assignments: AssignmentItem[];
  preferences: StudyPreferences;
  isOptimizing: boolean;
  onSwitchGradeLevel: (grade: GradeLevel) => void;
  onAddExam: (exam: ExamItem) => void;
  onDeleteExam: (examId: string) => void;
  onUpdateTopicMastery: (
    examId: string,
    topicId: string,
    mastery: number
  ) => void;
  onAddTopicToExam: (examId: string, topicName: string) => void;
  onOpenRecallQuiz: (exam: ExamItem, topic: TopicItem) => void;
  onOpenMockExam: (exam: ExamItem) => void;
  onImportScannedSyllabus: (result: ScannedSyllabusResult) => void;
  onAddAssignment: (assignment: AssignmentItem) => void;
  onToggleAssignment: (assignmentId: string) => void;
  onDeleteAssignment: (assignmentId: string) => void;
  onUpdatePreferences: (prefs: StudyPreferences) => void;
  onOptimizePlan: () => void;
  onLaunchHomeworkForTask: (
    courseCode: string,
    problemPrompt: string,
    mode?: HomeworkAssistantMode,
    autoRun?: boolean
  ) => void;
}

export function ExamsView({
  exams,
  assignments,
  preferences,
  isOptimizing,
  onSwitchGradeLevel,
  onAddExam,
  onDeleteExam,
  onUpdateTopicMastery,
  onAddTopicToExam,
  onOpenRecallQuiz,
  onOpenMockExam,
  onImportScannedSyllabus,
  onAddAssignment,
  onToggleAssignment,
  onDeleteAssignment,
  onUpdatePreferences,
  onOptimizePlan,
  onLaunchHomeworkForTask,
}: ExamsViewProps) {
  const todayIso = getLocalDateIso();

  // New exam form state
  const [showExamForm, setShowExamForm] = useState(false);
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(addDaysIso(todayIso, 10));
  const [difficulty, setDifficulty] = useState(4);
  const [topicsRaw, setTopicsRaw] = useState('');

  // Quick add topic per exam
  const [topicDrafts, setTopicDrafts] = useState<Record<string, string>>({});

  // New assignment form state
  const [hwCourse, setHwCourse] = useState(exams[0]?.courseCode || 'MATH 8');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDueDate, setHwDueDate] = useState(addDaysIso(todayIso, 3));
  const [hwMinutes, setHwMinutes] = useState(45);
  const [recentAssignmentOffer, setRecentAssignmentOffer] =
    useState<AssignmentItem | null>(null);

  // AI Syllabus / Date-Sheet Scanner state
  const [showScanner, setShowScanner] = useState(false);
  const [scanText, setScanText] = useState('');
  const [scanImagePreview, setScanImagePreview] = useState<string | null>(null);
  const [scanImageBase64, setScanImageBase64] = useState<string | undefined>(
    undefined
  );
  const [scanImageMime, setScanImageMime] = useState<string | undefined>(
    undefined
  );
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const scanFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (exams.length > 0 && !exams.some((e) => e.courseCode === hwCourse)) {
      setHwCourse(exams[0].courseCode);
    }
  }, [exams, hwCourse]);

  function handleScanFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      if (idx !== -1) {
        setScanImagePreview(result);
        setScanImageBase64(result.slice(idx + 1));
        setScanImageMime(file.type || 'image/png');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleRunSyllabusScan(e: React.FormEvent) {
    e.preventDefault();
    if (!scanText.trim() && !scanImageBase64) {
      setScanError('Paste exam dates/syllabus text or attach a timetable photo.');
      return;
    }
    setIsScanning(true);
    setScanError(null);
    try {
      const scanned = await scanSyllabusWithAi({
        rawText: scanText,
        imageBase64: scanImageBase64,
        imageMimeType: scanImageMime,
        gradeLevel: preferences.gradeLevel,
      });
      onImportScannedSyllabus(scanned);
      setScanText('');
      setScanImagePreview(null);
      setScanImageBase64(undefined);
      setScanImageMime(undefined);
      setShowScanner(false);
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Failed to scan syllabus.'
      );
    } finally {
      setIsScanning(false);
    }
  }

  const sortedExams = [...exams].sort((a, b) =>
    a.examDate.localeCompare(b.examDate)
  );

  function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    if (!courseCode.trim() || !examTitle.trim() || !examDate) return;

    const topicNames = topicsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newExam: ExamItem = {
      id: `exam-${Date.now()}`,
      courseCode: courseCode.trim().toUpperCase(),
      courseName: courseName.trim() || courseCode.trim().toUpperCase(),
      examTitle: examTitle.trim(),
      examDate,
      difficulty,
      topics: (topicNames.length > 0 ? topicNames : ['Core Concepts']).map(
        (name, idx) => ({
          id: `topic-${Date.now()}-${idx}`,
          name,
          mastery: 2,
        })
      ),
    };

    onAddExam(newExam);
    setCourseCode('');
    setCourseName('');
    setExamTitle('');
    setTopicsRaw('');
    setShowExamForm(false);
  }

  function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!hwTitle.trim()) return;
    const newHw: AssignmentItem = {
      id: `hw-${Date.now()}`,
      courseCode: hwCourse.trim() || 'GENERAL',
      title: hwTitle.trim(),
      dueDate: hwDueDate,
      estimatedMinutes: hwMinutes,
      completed: false,
    };
    onAddAssignment(newHw);
    setRecentAssignmentOffer(newHw);
    setHwTitle('');
  }

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {preferences.gradeLevel} Syllabus, Chapter Mastery &amp; Study
            Capacity
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Exams &amp; Syllabus
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
                  preferences.gradeLevel === grade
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
            onClick={() => setShowScanner((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2 text-sm font-medium text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
          >
            <FileScan className="h-4 w-4" />
            <span>{showScanner ? 'Close AI Scanner' : 'Scan Date-Sheet'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExamForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showExamForm ? 'Close Form' : 'Add Exam'}</span>
          </button>
        </div>
      </div>

      {/* AI Syllabus / Date-Sheet Scanner */}
      {showScanner && (
        <form
          onSubmit={handleRunSyllabusScan}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                AI Date-Sheet &amp; Syllabus Scanner
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Paste a teacher notice, exam timetable, or upload a photo — AI
                extracts {preferences.gradeLevel} exams, chapters, and homework
                deadlines automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setScanText(
                  preferences.gradeLevel === 'Class 9'
                    ? 'Unit Test 2: MATH 9 on 20th (Polynomials, Coordinate Geometry, Heron’s Formula). SCI 9 on 24th (Laws of Motion, Gravitation, Tissues). Homework: NCERT Polynomials Ex 2.5 due in 3 days.'
                    : 'Midterm Notice: MATH 8 in 7 days (Algebraic Expressions, Mensuration, Exponents). SCI 8 in 11 days (Light, Chemical Effects of Electric Current, Sound). Homework: Mensuration Worksheet due in 2 days.'
                )
              }
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
            >
              Load Sample Notice
            </button>
          </div>

          <textarea
            rows={4}
            value={scanText}
            onChange={(e) => setScanText(e.target.value)}
            placeholder="Paste school date-sheet, syllabus chapters, or WhatsApp notice from your teacher…"
            className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <input
                ref={scanFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleScanFileChange}
                className="hidden"
                id="syllabus-scan-upload"
              />
              {scanImagePreview ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700">
                  <img
                    src={scanImagePreview}
                    alt="Uploaded timetable"
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded object-cover"
                  />
                  <span>Date-sheet image attached</span>
                  <button
                    type="button"
                    onClick={() => {
                      setScanImagePreview(null);
                      setScanImageBase64(undefined);
                      setScanImageMime(undefined);
                    }}
                    className="text-slate-500 hover:text-slate-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => scanFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <ImagePlus className="h-4 w-4 text-slate-500" />
                  <span>Attach photo of date-sheet</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isScanning && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {isScanning ? 'Extracting Syllabus…' : 'Extract Exams & Topics'}
                </span>
              </button>
            </div>
          </div>

          {scanError && (
            <p className="text-xs font-medium text-red-700">{scanError}</p>
          )}
        </form>
      )}

      {/* Add Exam Form */}
      {showExamForm && (
        <form
          onSubmit={handleCreateExam}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="font-display text-lg font-semibold text-slate-900">
            New Upcoming Exam
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Subject Code
              </span>
              <input
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder={preferences.gradeLevel === 'Class 9' ? 'COMP 9' : 'COMP 8'}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Subject Name
              </span>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder={`${preferences.gradeLevel} Computer Science`}
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Exam Title
              </span>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Unit Test: Python & Flowcharts"
                className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Exam Date
                </span>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Difficulty (1–5)
                </span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(Number(e.target.value))}
                  className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
                >
                  {[1, 2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} / 5
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-700">
              Syllabus Topics (comma-separated)
            </span>
            <input
              type="text"
              value={topicsRaw}
              onChange={(e) => setTopicsRaw(e.target.value)}
              placeholder="Gauss's Law, Electric Potential, Faraday's Law, Ampere-Maxwell"
              className="mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </label>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowExamForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Save Exam
            </button>
          </div>
        </form>
      )}

      {/* Main 2-Column Layout: Exams List + Preferences/Homework */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Exam Cards with Topic Mastery Controls */}
        <section className="lg:col-span-7 space-y-5">
          {sortedExams.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-900">
                No upcoming exams added
              </p>
              <p className="mt-1 text-sm text-slate-600">
                Add your first exam to unlock AI-optimized spaced-repetition
                schedules.
              </p>
            </div>
          ) : (
            sortedExams.map((exam) => {
              const daysLeft = daysBetweenIso(todayIso, exam.examDate);
              return (
                <article
                  key={exam.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">
                          {exam.courseCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{exam.courseName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(exam.examDate)} (
                          {formatCountdownLabel(daysLeft)})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Difficulty {exam.difficulty}/5
                        </span>
                      </div>
                      <h2 className="mt-1 font-display text-lg font-semibold text-slate-900">
                        {exam.examTitle}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenMockExam(exam)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        <span>Mock Test</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        aria-label={`Remove ${exam.examTitle}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Topic Mastery Rows */}
                  <div className="mt-4 divide-y divide-slate-100">
                    {exam.topics.map((topic) => (
                      <div
                        key={topic.id}
                        className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="text-sm font-medium text-slate-800">
                          {topic.name}
                        </span>

                        <div className="flex items-center gap-3 shrink-0">
                          <div
                            role="group"
                            aria-label={`Mastery rating for ${topic.name}`}
                            className="flex items-center gap-1"
                          >
                            {[1, 2, 3, 4, 5].map((level) => (
                              <button
                                key={level}
                                type="button"
                                onClick={() =>
                                  onUpdateTopicMastery(exam.id, topic.id, level)
                                }
                                title={`Mastery ${level} of 5`}
                                className={`h-7 w-7 rounded font-mono text-xs font-medium tabular-nums transition-colors ${
                                  topic.mastery >= level
                                    ? 'bg-blue-700 text-white'
                                    : 'border border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                                }`}
                              >
                                {level}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenRecallQuiz(exam, topic)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Test Recall</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Topic Inline */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const draft = (topicDrafts[exam.id] || '').trim();
                      if (!draft) return;
                      onAddTopicToExam(exam.id, draft);
                      setTopicDrafts((prev) => ({ ...prev, [exam.id]: '' }));
                    }}
                    className="mt-4 flex gap-2 border-t border-slate-100 pt-3"
                  >
                    <input
                      type="text"
                      value={topicDrafts[exam.id] || ''}
                      onChange={(e) =>
                        setTopicDrafts((prev) => ({
                          ...prev,
                          [exam.id]: e.target.value,
                        }))
                      }
                      placeholder="Add another syllabus topic…"
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Add Topic
                    </button>
                  </form>
                </article>
              );
            })
          )}
        </section>

        {/* Right: Study Constraints & Homework Deadlines */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Study Constraints */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Schedule Preferences
            </h2>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>Daily Study Capacity</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {preferences.dailyHours.toFixed(1)} hrs / day
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={8}
                step={0.5}
                value={preferences.dailyHours}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    dailyHours: Number(e.target.value),
                  })
                }
                className="mt-2 w-full accent-blue-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Block Length
                </span>
                <select
                  value={preferences.sessionLengthMinutes}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      sessionLengthMinutes: Number(e.target.value),
                    })
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                >
                  <option value={25}>25 min</option>
                  <option value={40}>40 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Planning Horizon
                </span>
                <select
                  value={preferences.horizonDays}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      horizonDays: Number(e.target.value),
                    })
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                >
                  <option value={7}>7 days</option>
                  <option value={10}>10 days</option>
                  <option value={14}>14 days</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={onOptimizePlan}
              disabled={isOptimizing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
            >
              {isOptimizing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isOptimizing
                  ? 'Optimizing Schedule…'
                  : 'Apply & Optimize Plan'}
              </span>
            </button>
          </section>

          {/* Homework Assignments Manager */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Homework Deadlines
            </h2>

            <form onSubmit={handleCreateAssignment} className="space-y-3">
              <input
                type="text"
                required
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="Assignment title (e.g. Problem Set 8)"
                className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={hwCourse}
                  onChange={(e) => setHwCourse(e.target.value)}
                  placeholder="Course"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="date"
                  value={hwDueDate}
                  onChange={(e) => setHwDueDate(e.target.value)}
                  className="rounded-lg border border-slate-200 px-2 py-1.5 font-mono text-xs text-slate-900"
                />
                <select
                  value={hwMinutes}
                  onChange={(e) => setHwMinutes(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs text-slate-900"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                  <option value={90}>90 min</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100"
              >
                Add Assignment
              </button>
            </form>

            {recentAssignmentOffer && (
              <AssignmentAiOfferCard
                assignment={recentAssignmentOffer}
                onChooseOption={(hw, chosenMode) => {
                  setRecentAssignmentOffer(null);
                  onLaunchHomeworkForTask(
                    hw.courseCode,
                    hw.title,
                    chosenMode,
                    true
                  );
                }}
                onDismiss={() => setRecentAssignmentOffer(null)}
              />
            )}

            <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2">
              {assignments.map((hw) => (
                <div
                  key={hw.id}
                  className="flex items-start justify-between gap-3 py-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleAssignment(hw.id)}
                      aria-label={`Toggle ${hw.title}`}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        hw.completed
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {hw.completed && <Check className="h-3 w-3" />}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          hw.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {hw.title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {hw.courseCode} · Due {formatShortDate(hw.dueDate)} ·{' '}
                        {formatDuration(hw.estimatedMinutes)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRecentAssignmentOffer(hw)}
                      aria-label={`Open AI options for ${hw.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-blue-700 hover:bg-blue-50"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAssignment(hw.id)}
                      aria-label={`Delete ${hw.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
