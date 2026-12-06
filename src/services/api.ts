import type {
  AssignmentItem,
  ConceptExplanation,
  ExamItem,
  FollowUpMessage,
  GradeLevel,
  HomeworkMode,
  HomeworkSolution,
  MockExamGradeResult,
  MockExamQuestion,
  MockExamSet,
  PracticeProblemSet,
  RecallQuizQuestion,
  ScannedSyllabusResult,
  StudyPlan,
  StudyPreferences,
} from '../types';
import { getLocalDateIso } from '../utils/dateUtils';

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

interface OptimizePlanApiResponse {
  strategySummary: string;
  weeklyHoursAllocated: number;
  courseAllocations: StudyPlan['courseAllocations'];
  sessions: Array<{
    date: string;
    timeSlot: string;
    courseCode: string;
    examId: string;
    topicName: string;
    sessionType: StudyPlan['sessions'][number]['sessionType'];
    durationMinutes: number;
    priority: StudyPlan['sessions'][number]['priority'];
    studyBrief: string;
    spacedRepetitionInterval: string;
  }>;
}

export async function optimizeStudyPlan(params: {
  exams: ExamItem[];
  assignments: AssignmentItem[];
  preferences: StudyPreferences;
  deepThinking?: boolean;
  customInstructions?: string;
}): Promise<StudyPlan> {
  const todayIso = getLocalDateIso();
  const data = await postJson<OptimizePlanApiResponse>(
    '/api/study-plan/optimize',
    {
      todayIso,
      exams: params.exams,
      assignments: params.assignments,
      preferences: params.preferences,
      deepThinking: params.deepThinking,
      customInstructions: params.customInstructions,
    }
  );

  return {
    generatedAt: new Date().toISOString(),
    isAiGenerated: true,
    strategySummary: data.strategySummary,
    weeklyHoursAllocated: data.weeklyHoursAllocated,
    courseAllocations: data.courseAllocations || [],
    sessions: (data.sessions || []).map((s, idx) => ({
      ...s,
      id: `ai-sess-${Date.now()}-${idx}`,
      completed: false,
    })),
  };
}

export async function generateRecallQuiz(params: {
  courseCode: string;
  courseName: string;
  topicName: string;
  currentMastery: number;
  gradeLevel: GradeLevel;
}): Promise<RecallQuizQuestion[]> {
  const data = await postJson<{ questions: RecallQuizQuestion[] }>(
    '/api/study-plan/recall-check',
    params
  );
  return data.questions || [];
}

export async function scanSyllabusWithAi(params: {
  rawText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  gradeLevel: GradeLevel;
}): Promise<ScannedSyllabusResult> {
  const todayIso = getLocalDateIso();
  return postJson<ScannedSyllabusResult>('/api/study-plan/scan-syllabus', {
    ...params,
    todayIso,
  });
}

export async function generateMockExam(params: {
  exam: ExamItem;
  gradeLevel: GradeLevel;
}): Promise<MockExamSet> {
  return postJson<MockExamSet>('/api/study-plan/mock-exam', params);
}

export async function gradeMockExam(params: {
  exam: ExamItem;
  gradeLevel: GradeLevel;
  questions: MockExamQuestion[];
  studentAnswers: Record<string, string>;
}): Promise<MockExamGradeResult> {
  return postJson<MockExamGradeResult>('/api/study-plan/grade-mock', params);
}

export async function solveHomeworkProblem(params: {
  problemText: string;
  courseContext: string;
  gradeLevel: GradeLevel;
  mode: HomeworkMode;
  studentAttempt?: string;
  imageBase64?: string;
  imageMimeType?: string;
  deepThinking?: boolean;
}): Promise<HomeworkSolution> {
  return postJson<HomeworkSolution>('/api/homework/solve', params);
}

export async function explainHomeworkConcepts(params: {
  problemText: string;
  courseContext: string;
  gradeLevel: GradeLevel;
  imageBase64?: string;
  imageMimeType?: string;
  deepThinking?: boolean;
}): Promise<ConceptExplanation> {
  return postJson<ConceptExplanation>('/api/homework/concepts', params);
}

export async function generateHomeworkPractice(params: {
  problemText: string;
  courseContext: string;
  gradeLevel: GradeLevel;
  imageBase64?: string;
  imageMimeType?: string;
  deepThinking?: boolean;
}): Promise<PracticeProblemSet> {
  return postJson<PracticeProblemSet>('/api/homework/practice', params);
}

export async function askHomeworkFollowUp(params: {
  courseContext: string;
  gradeLevel: GradeLevel;
  mode: string;
  problemText: string;
  initialSolutionSummary: string;
  history: FollowUpMessage[];
  question: string;
}): Promise<string> {
  const data = await postJson<{ answer: string }>('/api/homework/followup', {
    ...params,
    history: params.history.map((h) => ({ role: h.role, text: h.text })),
  });
  return data.answer;
}

