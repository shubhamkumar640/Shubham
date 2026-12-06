import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type {
  AssignmentItem,
  ExamItem,
  GradeLevel,
  HomeworkAssistantMode,
  HomeworkPrefill,
  NavTab,
  SavedHomeworkEntry,
  ScannedSyllabusResult,
  StudyPlan,
  StudyPreferences,
  StudySession,
  TopicItem,
} from './types';
import {
  createStarterAssignments,
  createStarterExams,
  createStarterPlan,
  createStarterPreferences,
} from './data/starterData';
import { optimizeStudyPlan } from './services/api';
import { TopBar } from './components/TopBar';
import { FocusTimerBar } from './components/FocusTimerBar';
import { MockExamModal } from './components/MockExamModal';
import { RecallQuizModal } from './components/RecallQuizModal';
import { OverviewView } from './components/OverviewView';
import { ScheduleView } from './components/ScheduleView';
import { HomeworkView } from './components/HomeworkView';
import { ExamsView } from './components/ExamsView';

const STORAGE_KEYS = {
  exams: 'cadence_exams_v2',
  assignments: 'cadence_assignments_v2',
  preferences: 'cadence_prefs_v2',
  plan: 'cadence_plan_v2',
  homeworkLog: 'cadence_homework_log_v2',
};

function loadStored<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [exams, setExams] = useState<ExamItem[]>(() =>
    loadStored(STORAGE_KEYS.exams, createStarterExams)
  );
  const [assignments, setAssignments] = useState<AssignmentItem[]>(() =>
    loadStored(STORAGE_KEYS.assignments, createStarterAssignments)
  );
  const [preferences, setPreferences] = useState<StudyPreferences>(() =>
    loadStored(STORAGE_KEYS.preferences, createStarterPreferences)
  );
  const [plan, setPlan] = useState<StudyPlan>(() =>
    loadStored(STORAGE_KEYS.plan, createStarterPlan)
  );
  const [savedHomework, setSavedHomework] = useState<SavedHomeworkEntry[]>(() =>
    loadStored(STORAGE_KEYS.homeworkLog, () => [])
  );

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [deepThinkingSchedule, setDeepThinkingSchedule] = useState(false);
  const [coachInstructions, setCoachInstructions] = useState('');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [activeTimerSession, setActiveTimerSession] =
    useState<StudySession | null>(null);
  const [recallTarget, setRecallTarget] = useState<{
    exam: ExamItem;
    topic: TopicItem;
  } | null>(null);
  const [mockExamTarget, setMockExamTarget] = useState<ExamItem | null>(null);
  const [homeworkPrefill, setHomeworkPrefill] =
    useState<HomeworkPrefill | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.exams, JSON.stringify(exams));
    } catch {
      // Ignore storage quota errors
    }
  }, [exams]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.assignments,
        JSON.stringify(assignments)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [assignments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.preferences,
        JSON.stringify(preferences)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [preferences]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.plan, JSON.stringify(plan));
    } catch {
      // Ignore storage quota errors
    }
  }, [plan]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.homeworkLog,
        JSON.stringify(savedHomework)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedHomework]);

  async function handleOptimizePlan() {
    setIsOptimizing(true);
    setBannerError(null);
    setBannerNotice(null);
    try {
      const nextPlan = await optimizeStudyPlan({
        exams,
        assignments,
        preferences,
        deepThinking: deepThinkingSchedule,
        customInstructions: coachInstructions,
      });
      setPlan(nextPlan);
      setActiveTab('schedule');
      setBannerNotice(
        `Study plan optimized across ${nextPlan.sessions.length} spaced-repetition blocks${
          deepThinkingSchedule ? ' using Deep Think reasoning' : ''
        }.`
      );
    } catch (err) {
      setBannerError(
        err instanceof Error
          ? err.message
          : 'Could not optimize study plan. Please try again.'
      );
    } finally {
      setIsOptimizing(false);
    }
  }

  function handleToggleSessionComplete(sessionId: string) {
    setPlan((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, completed: !s.completed } : s
      ),
    }));
  }

  function handleCompleteFromTimer(sessionId: string) {
    setPlan((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, completed: true } : s
      ),
    }));
    setActiveTimerSession(null);
  }

  function handleUpdateTopicMastery(
    examId: string,
    topicId: string,
    mastery: number
  ) {
    setExams((prev) =>
      prev.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              topics: exam.topics.map((t) =>
                t.id === topicId ? { ...t, mastery } : t
              ),
            }
      )
    );
  }

  function handleApplyMockMasteryUpdates(
    examId: string,
    updates: Array<{ topicId: string; mastery: number }>
  ) {
    setExams((prev) =>
      prev.map((exam) => {
        if (exam.id !== examId) return exam;
        return {
          ...exam,
          topics: exam.topics.map((t) => {
            const match = updates.find((u) => u.topicId === t.id);
            return match ? { ...t, mastery: match.mastery } : t;
          }),
        };
      })
    );
  }

  function handleImportScannedSyllabus(result: ScannedSyllabusResult) {
    const now = Date.now();
    const newExams: ExamItem[] = (result.exams || []).map((ex, idx) => ({
      id: `scan-exam-${now}-${idx}`,
      courseCode: ex.courseCode.trim().toUpperCase(),
      courseName: ex.courseName.trim() || ex.courseCode,
      examTitle: ex.examTitle.trim(),
      examDate: ex.examDate,
      difficulty: Math.max(1, Math.min(5, Math.round(ex.difficulty || 3))),
      topics: (ex.topics.length > 0 ? ex.topics : ['Core Chapters']).map(
        (name, tIdx) => ({
          id: `scan-topic-${now}-${idx}-${tIdx}`,
          name,
          mastery: 2,
        })
      ),
    }));

    const newAssignments: AssignmentItem[] = (result.assignments || []).map(
      (hw, idx) => ({
        id: `scan-hw-${now}-${idx}`,
        courseCode: hw.courseCode.trim().toUpperCase(),
        title: hw.title.trim(),
        dueDate: hw.dueDate,
        estimatedMinutes: Math.max(15, Math.min(180, hw.estimatedMinutes || 45)),
        completed: false,
      })
    );

    if (newExams.length > 0) {
      setExams((prev) => [...prev, ...newExams]);
    }
    if (newAssignments.length > 0) {
      setAssignments((prev) => [...prev, ...newAssignments]);
    }

    setBannerError(null);
    setBannerNotice(
      result.summary ||
        `Imported ${newExams.length} exam(s) and ${newAssignments.length} assignment(s). Click Optimize Plan to rebuild your schedule.`
    );
  }

  function handleAddTopicToExam(examId: string, topicName: string) {
    setExams((prev) =>
      prev.map((exam) =>
        exam.id !== examId
          ? exam
          : {
              ...exam,
              topics: [
                ...exam.topics,
                {
                  id: `topic-${Date.now()}`,
                  name: topicName,
                  mastery: 2,
                },
              ],
            }
      )
    );
  }

  function handleLaunchHomework(
    courseCode: string,
    problemText: string,
    mode?: HomeworkAssistantMode,
    autoRun?: boolean
  ) {
    setHomeworkPrefill({ courseCode, problemText, mode, autoRun });
    setActiveTab('homework');
  }

  const handleConsumePrefill = useCallback(() => {
    setHomeworkPrefill(null);
  }, []);

  function handleSaveHomeworkEntry(entry: SavedHomeworkEntry) {
    setSavedHomework((prev) => {
      const exists = prev.some((item) => item.id === entry.id);
      if (exists) {
        return prev.map((item) => (item.id === entry.id ? entry : item));
      }
      return [entry, ...prev].slice(0, 20);
    });
  }

  function handleSwitchGradeLevel(nextGrade: GradeLevel) {
    if (nextGrade === preferences.gradeLevel) return;
    setPreferences((prev) => ({
      ...prev,
      gradeLevel: nextGrade,
    }));
    setExams(createStarterExams(nextGrade));
    setAssignments(createStarterAssignments(nextGrade));
    setPlan(createStarterPlan(nextGrade));
    setActiveTimerSession(null);
    setBannerError(null);
    setBannerNotice(`Loaded ${nextGrade} syllabus, exams, and study schedule.`);
  }

  function handleResetSampleData() {
    const grade = preferences.gradeLevel || 'Class 8';
    setExams(createStarterExams(grade));
    setAssignments(createStarterAssignments(grade));
    setPreferences(createStarterPreferences(grade));
    setPlan(createStarterPlan(grade));
    setSavedHomework([]);
    setActiveTimerSession(null);
    setBannerError(null);
    setBannerNotice(`${grade} starter syllabus restored.`);
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOptimizePlan={handleOptimizePlan}
        isOptimizing={isOptimizing}
      />

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 py-8">
        {bannerError && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
              <span>{bannerError}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              aria-label="Dismiss error"
              className="rounded p-1 text-red-700 hover:bg-red-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {bannerNotice && !bannerError && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800"
          >
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notice"
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTimerSession && (
          <FocusTimerBar
            session={activeTimerSession}
            onComplete={handleCompleteFromTimer}
            onClose={() => setActiveTimerSession(null)}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewView
            gradeLevel={preferences.gradeLevel}
            exams={exams}
            assignments={assignments}
            plan={plan}
            onSwitchGradeLevel={handleSwitchGradeLevel}
            onToggleSessionComplete={handleToggleSessionComplete}
            onStartSessionTimer={setActiveTimerSession}
            onAddAssignment={(hw) => setAssignments((prev) => [...prev, hw])}
            onLaunchHomeworkForTask={handleLaunchHomework}
            onNavigateTab={setActiveTab}
            onOpenRecallCheck={(exam) => {
              const lowestTopic =
                [...exam.topics].sort((a, b) => a.mastery - b.mastery)[0] ||
                exam.topics[0];
              if (lowestTopic) {
                setRecallTarget({ exam, topic: lowestTopic });
              }
            }}
            onOpenMockExam={(exam) => setMockExamTarget(exam)}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            exams={exams}
            plan={plan}
            preferences={preferences}
            isOptimizing={isOptimizing}
            deepThinking={deepThinkingSchedule}
            customInstructions={coachInstructions}
            onToggleDeepThinking={setDeepThinkingSchedule}
            onChangeCustomInstructions={setCoachInstructions}
            onUpdatePreferences={setPreferences}
            onOptimizePlan={handleOptimizePlan}
            onToggleSessionComplete={handleToggleSessionComplete}
            onStartSessionTimer={setActiveTimerSession}
            onLaunchHomeworkForTask={handleLaunchHomework}
          />
        )}

        {activeTab === 'homework' && (
          <HomeworkView
            gradeLevel={preferences.gradeLevel}
            exams={exams}
            assignments={assignments}
            savedEntries={savedHomework}
            onSaveEntry={handleSaveHomeworkEntry}
            onDeleteEntry={(id) =>
              setSavedHomework((prev) => prev.filter((item) => item.id !== id))
            }
            prefillTask={homeworkPrefill}
            onConsumePrefill={handleConsumePrefill}
          />
        )}

        {activeTab === 'exams' && (
          <ExamsView
            exams={exams}
            assignments={assignments}
            preferences={preferences}
            isOptimizing={isOptimizing}
            onSwitchGradeLevel={handleSwitchGradeLevel}
            onAddExam={(exam) => setExams((prev) => [...prev, exam])}
            onDeleteExam={(id) =>
              setExams((prev) => prev.filter((item) => item.id !== id))
            }
            onUpdateTopicMastery={handleUpdateTopicMastery}
            onAddTopicToExam={handleAddTopicToExam}
            onOpenRecallQuiz={(exam, topic) => setRecallTarget({ exam, topic })}
            onOpenMockExam={(exam) => setMockExamTarget(exam)}
            onImportScannedSyllabus={handleImportScannedSyllabus}
            onAddAssignment={(hw) => setAssignments((prev) => [...prev, hw])}
            onToggleAssignment={(id) =>
              setAssignments((prev) =>
                prev.map((hw) =>
                  hw.id === id ? { ...hw, completed: !hw.completed } : hw
                )
              )
            }
            onDeleteAssignment={(id) =>
              setAssignments((prev) => prev.filter((hw) => hw.id !== id))
            }
            onUpdatePreferences={setPreferences}
            onOptimizePlan={handleOptimizePlan}
            onLaunchHomeworkForTask={handleLaunchHomework}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-6 py-4 text-xs text-slate-500">
          <span>
            Cadence · {preferences.gradeLevel} Study Planner &amp; Homework
            Tutor
          </span>
          <button
            type="button"
            onClick={handleResetSampleData}
            className="font-medium text-slate-600 hover:text-slate-900"
          >
            Reset {preferences.gradeLevel} Syllabus
          </button>
        </div>
      </footer>

      {recallTarget && (
        <RecallQuizModal
          exam={recallTarget.exam}
          topic={recallTarget.topic}
          gradeLevel={preferences.gradeLevel}
          onUpdateMastery={handleUpdateTopicMastery}
          onClose={() => setRecallTarget(null)}
        />
      )}

      {mockExamTarget && (
        <MockExamModal
          exam={mockExamTarget}
          gradeLevel={preferences.gradeLevel}
          onApplyMasteryUpdates={handleApplyMockMasteryUpdates}
          onClose={() => setMockExamTarget(null)}
        />
      )}
    </div>
  );
}
