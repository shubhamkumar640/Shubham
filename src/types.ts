export type NavTab = 'overview' | 'schedule' | 'homework' | 'exams';

export interface TopicItem {
  id: string;
  name: string;
  mastery: number; // 1 to 5
}

export interface ExamItem {
  id: string;
  courseCode: string;
  courseName: string;
  examTitle: string;
  examDate: string; // YYYY-MM-DD
  difficulty: number; // 1 to 5
  topics: TopicItem[];
}

export interface AssignmentItem {
  id: string;
  courseCode: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  estimatedMinutes: number;
  completed: boolean;
}

export type GradeLevel = 'Class 8' | 'Class 9';

export interface StudyPreferences {
  gradeLevel: GradeLevel;
  dailyHours: number;
  sessionLengthMinutes: number;
  preferredWindow: 'morning' | 'afternoon' | 'evening' | 'balanced';
  horizonDays: number;
}

export type SessionType =
  | 'Active Recall'
  | 'Practice Problems'
  | 'Concept Review'
  | 'Mock Exam'
  | 'Homework Sprint';

export type PriorityLevel = 'Urgent' | 'High' | 'Standard';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  courseCode: string;
  examId: string;
  topicName: string;
  sessionType: SessionType;
  durationMinutes: number;
  priority: PriorityLevel;
  studyBrief: string;
  spacedRepetitionInterval: string;
  completed: boolean;
}

export interface CourseAllocation {
  courseCode: string;
  urgencyLevel: 'Urgent' | 'Elevated' | 'On Track';
  targetHours: number;
  rationale: string;
}

export interface StudyPlan {
  generatedAt: string;
  isAiGenerated: boolean;
  strategySummary: string;
  weeklyHoursAllocated: number;
  courseAllocations: CourseAllocation[];
  sessions: StudySession[];
}

export type HomeworkMode = 'step-by-step' | 'socratic' | 'check-work';

export type HomeworkAssistantMode =
  | 'explain-concepts'
  | 'practice-problems'
  | 'step-by-step'
  | 'socratic'
  | 'check-work';

export interface HomeworkStep {
  stepNumber: number;
  title: string;
  explanation: string;
  mathOrCode: string;
  checkQuestion: string;
}

export interface HomeworkSolution {
  subjectDetected: string;
  conceptSummary: string;
  difficultyLevel: string;
  attemptDiagnosis: string;
  steps: HomeworkStep[];
  keyFormulasOrRules: string[];
  commonPitfall: string;
  finalConclusion: string;
  socraticPrompt: string;
}

export interface ConceptItem {
  name: string;
  intuition: string;
  formalRuleOrFormula: string;
  whenToUse: string;
}

export interface ConceptExplanation {
  topicTitle: string;
  bigPictureOverview: string;
  concepts: ConceptItem[];
  miniWorkedExample: {
    prompt: string;
    walkthrough: string;
  };
  commonMistakes: string[];
  readinessCheckQuestion: string;
}

export interface PracticeProblemItem {
  number: number;
  tier: string;
  question: string;
  hint: string;
  workedSolution: string;
  finalAnswer: string;
}

export interface PracticeProblemSet {
  focusArea: string;
  strategyNote: string;
  problems: PracticeProblemItem[];
}

export interface HomeworkPrefill {
  courseCode: string;
  problemText: string;
  mode?: HomeworkAssistantMode;
  autoRun?: boolean;
}

export interface FollowUpMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface SavedHomeworkEntry {
  id: string;
  createdAt: string;
  courseCode: string;
  mode: HomeworkMode;
  problemText: string;
  hasImage: boolean;
  solution: HomeworkSolution;
  followUps: FollowUpMessage[];
}

export interface RecallQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ScannedSyllabusExam {
  courseCode: string;
  courseName: string;
  examTitle: string;
  examDate: string;
  difficulty: number;
  topics: string[];
}

export interface ScannedSyllabusAssignment {
  courseCode: string;
  title: string;
  dueDate: string;
  estimatedMinutes: number;
}

export interface ScannedSyllabusResult {
  summary: string;
  exams: ScannedSyllabusExam[];
  assignments: ScannedSyllabusAssignment[];
}

export interface MockExamQuestion {
  number: number;
  type: 'mcq' | 'short-answer';
  topicId: string;
  topicName: string;
  maxMarks: number;
  prompt: string;
  options: string[];
}

export interface MockExamSet {
  examTitle: string;
  estimatedMinutes: number;
  totalMarks: number;
  examTip: string;
  questions: MockExamQuestion[];
}

export interface MockGradedQuestionResult {
  number: number;
  marksEarned: number;
  maxMarks: number;
  status: 'correct' | 'partial' | 'incorrect';
  feedback: string;
  correctAnswer: string;
}

export interface MockTopicUpdate {
  topicId: string;
  topicName: string;
  recommendedMastery: number;
  focusNote: string;
}

export interface MockExamGradeResult {
  totalMarksEarned: number;
  totalMarksPossible: number;
  overallAdvice: string;
  questionResults: MockGradedQuestionResult[];
  topicUpdates: MockTopicUpdate[];
}

