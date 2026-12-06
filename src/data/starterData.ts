import type {
  AssignmentItem,
  ExamItem,
  GradeLevel,
  StudyPlan,
  StudyPreferences,
} from '../types';
import { addDaysIso, getLocalDateIso } from '../utils/dateUtils';

export function createStarterPreferences(
  gradeLevel: GradeLevel = 'Class 8'
): StudyPreferences {
  return {
    gradeLevel,
    dailyHours: 2.5,
    sessionLengthMinutes: 40,
    preferredWindow: 'balanced',
    horizonDays: 10,
  };
}

export function createStarterExams(
  gradeLevel: GradeLevel = 'Class 8'
): ExamItem[] {
  const today = getLocalDateIso();

  if (gradeLevel === 'Class 9') {
    return [
      {
        id: 'exam-math9',
        courseCode: 'MATH 9',
        courseName: 'Class 9 Mathematics',
        examTitle: 'Unit Test: Polynomials & Number Systems',
        examDate: addDaysIso(today, 4),
        difficulty: 4,
        topics: [
          { id: 't-m9-1', name: 'Rationalization & Laws of Exponents', mastery: 2 },
          { id: 't-m9-2', name: 'Polynomials, Remainder & Factor Theorem', mastery: 2 },
          { id: 't-m9-3', name: 'Algebraic Identities & Factorization', mastery: 3 },
          { id: 't-m9-4', name: 'Linear Equations in Two Variables', mastery: 4 },
        ],
      },
      {
        id: 'exam-sci9',
        courseCode: 'SCI 9',
        courseName: 'Class 9 Science',
        examTitle: 'Midterm: Motion, Force & Fundamental Unit of Life',
        examDate: addDaysIso(today, 9),
        difficulty: 4,
        topics: [
          { id: 't-s9-1', name: 'Equations of Motion & Velocity-Time Graphs', mastery: 2 },
          { id: 't-s9-2', name: "Newton's Laws of Motion & Momentum", mastery: 3 },
          { id: 't-s9-3', name: 'Atoms, Molecules & Mole Concept', mastery: 2 },
          { id: 't-s9-4', name: 'Cell Organelles & Plant vs Animal Cell', mastery: 4 },
        ],
      },
      {
        id: 'exam-eng9',
        courseCode: 'ENG 9',
        courseName: 'Class 9 English',
        examTitle: 'Grammar & Writing Assessment',
        examDate: addDaysIso(today, 14),
        difficulty: 3,
        topics: [
          { id: 't-e9-1', name: 'Tenses, Modals & Subject-Verb Concord', mastery: 3 },
          { id: 't-e9-2', name: 'Reported Speech & Gap-Filling Editing', mastery: 3 },
          { id: 't-e9-3', name: 'Descriptive Paragraph & Story Writing', mastery: 4 },
        ],
      },
      {
        id: 'exam-sst9',
        courseCode: 'SST 9',
        courseName: 'Class 9 Social Science',
        examTitle: 'Periodic Test: French Revolution & Physical India',
        examDate: addDaysIso(today, 20),
        difficulty: 3,
        topics: [
          { id: 't-ss9-1', name: 'The French Revolution & Estates System', mastery: 3 },
          { id: 't-ss9-2', name: 'Physical Features of India & Himalayas', mastery: 4 },
          { id: 't-ss9-3', name: 'Constitutional Design & Democracy', mastery: 3 },
        ],
      },
    ];
  }

  return [
    {
      id: 'exam-math8',
      courseCode: 'MATH 8',
      courseName: 'Class 8 Mathematics',
      examTitle: 'Unit Test: Linear Equations & Algebraic Identities',
      examDate: addDaysIso(today, 4),
      difficulty: 4,
      topics: [
        { id: 't-m8-1', name: 'Linear Equations in One Variable', mastery: 2 },
        { id: 't-m8-2', name: 'Algebraic Expressions & Identities', mastery: 2 },
        { id: 't-m8-3', name: 'Understanding Quadrilaterals & Angles', mastery: 3 },
        { id: 't-m8-4', name: 'Mensuration: Area of Trapezium & Polygons', mastery: 4 },
      ],
    },
    {
      id: 'exam-sci8',
      courseCode: 'SCI 8',
      courseName: 'Class 8 Science',
      examTitle: 'Midterm: Force, Pressure, Light & Microorganisms',
      examDate: addDaysIso(today, 9),
      difficulty: 4,
      topics: [
        { id: 't-s8-1', name: 'Force, Pressure & Friction Numericals', mastery: 2 },
        { id: 't-s8-2', name: 'Light: Laws of Reflection & Multiple Images', mastery: 3 },
        { id: 't-s8-3', name: 'Microorganisms: Friend and Foe (Nitrogen Cycle)', mastery: 4 },
        { id: 't-s8-4', name: 'Chemical Effects of Electric Current', mastery: 3 },
      ],
    },
    {
      id: 'exam-eng8',
      courseCode: 'ENG 8',
      courseName: 'Class 8 English',
      examTitle: 'Grammar & Comprehension Exam',
      examDate: addDaysIso(today, 14),
      difficulty: 3,
      topics: [
        { id: 't-e8-1', name: 'Active & Passive Voice Transformations', mastery: 3 },
        { id: 't-e8-2', name: 'Direct & Indirect Speech', mastery: 2 },
        { id: 't-e8-3', name: 'Formal Letter & Notice Writing', mastery: 4 },
      ],
    },
    {
      id: 'exam-sst8',
      courseCode: 'SST 8',
      courseName: 'Class 8 Social Science',
      examTitle: 'Periodic Test: 1857 Revolt, Resources & Constitution',
      examDate: addDaysIso(today, 20),
      difficulty: 3,
      topics: [
        { id: 't-ss8-1', name: 'When People Rebel: 1857 & After', mastery: 3 },
        { id: 't-ss8-2', name: 'Land, Soil, Water & Agricultural Resources', mastery: 4 },
        { id: 't-ss8-3', name: 'The Indian Constitution & Parliament', mastery: 3 },
      ],
    },
  ];
}

export function createStarterAssignments(
  gradeLevel: GradeLevel = 'Class 8'
): AssignmentItem[] {
  const today = getLocalDateIso();

  if (gradeLevel === 'Class 9') {
    return [
      {
        id: 'hw-9-1',
        courseCode: 'MATH 9',
        title: 'Exercise: Factor Theorem & Remainder Theorem (10 Problems)',
        dueDate: addDaysIso(today, 2),
        estimatedMinutes: 45,
        completed: false,
      },
      {
        id: 'hw-9-2',
        courseCode: 'SCI 9',
        title: 'Numericals Worksheet: Equations of Motion (v = u + at, s = ut + ½at²)',
        dueDate: addDaysIso(today, 4),
        estimatedMinutes: 40,
        completed: false,
      },
      {
        id: 'hw-9-3',
        courseCode: 'SST 9',
        title: 'Short Notes: Causes of the French Revolution & Three Estates',
        dueDate: addDaysIso(today, 6),
        estimatedMinutes: 35,
        completed: false,
      },
    ];
  }

  return [
    {
      id: 'hw-8-1',
      courseCode: 'MATH 8',
      title: 'Worksheet: Solving Linear Equations & Age Word Problems',
      dueDate: addDaysIso(today, 2),
      estimatedMinutes: 45,
      completed: false,
    },
    {
      id: 'hw-8-2',
      courseCode: 'SCI 8',
      title: 'Lab Sheet: Pressure (P = F/A), Friction & Ray Diagrams',
      dueDate: addDaysIso(today, 4),
      estimatedMinutes: 40,
      completed: false,
    },
    {
      id: 'hw-8-3',
      courseCode: 'ENG 8',
      title: 'Grammar Practice: Active-Passive Voice & Direct-Indirect Speech',
      dueDate: addDaysIso(today, 6),
      estimatedMinutes: 30,
      completed: false,
    },
  ];
}

export function createStarterPlan(
  gradeLevel: GradeLevel = 'Class 8'
): StudyPlan {
  const today = getLocalDateIso();

  if (gradeLevel === 'Class 9') {
    return {
      generatedAt: new Date().toISOString(),
      isAiGenerated: false,
      strategySummary:
        'Class 9 starter schedule prioritizing MATH 9 (4 days away) on Polynomials & Rationalization while spacing SCI 9 Motion numericals and SST 9 history revision before upcoming deadlines.',
      weeklyHoursAllocated: 13.5,
      courseAllocations: [
        {
          courseCode: 'MATH 9',
          urgencyLevel: 'Urgent',
          targetHours: 5.5,
          rationale: 'Unit test in 4 days; low-mastery topics in Rationalization and Factor Theorem.',
        },
        {
          courseCode: 'SCI 9',
          urgencyLevel: 'Elevated',
          targetHours: 4.5,
          rationale: 'Midterm in 9 days; regular drills on Equations of Motion and Mole Concept.',
        },
        {
          courseCode: 'ENG 9',
          urgencyLevel: 'On Track',
          targetHours: 2.0,
          rationale: 'Spaced grammar editing and paragraph structure practice.',
        },
        {
          courseCode: 'SST 9',
          urgencyLevel: 'On Track',
          targetHours: 1.5,
          rationale: 'Light timeline and map revision ahead of the 20-day test.',
        },
      ],
      sessions: [
        {
          id: 'sess-9-1',
          date: today,
          timeSlot: '16:30',
          courseCode: 'MATH 9',
          examId: 'exam-math9',
          topicName: 'Rationalization & Laws of Exponents',
          sessionType: 'Active Recall',
          durationMinutes: 40,
          priority: 'Urgent',
          studyBrief:
            'Write all exponent rules from memory, then solve 6 denominator rationalization exercises.',
          spacedRepetitionInterval: 'Day 1 Pass',
          completed: false,
        },
        {
          id: 'sess-9-2',
          date: today,
          timeSlot: '17:30',
          courseCode: 'MATH 9',
          examId: 'exam-math9',
          topicName: 'Exercise: Factor Theorem & Remainder Theorem (10 Problems)',
          sessionType: 'Homework Sprint',
          durationMinutes: 45,
          priority: 'Urgent',
          studyBrief:
            'Work through all 10 Factor Theorem problems and double-check sign substitutions.',
          spacedRepetitionInterval: 'Due in 2d',
          completed: false,
        },
        {
          id: 'sess-9-3',
          date: today,
          timeSlot: '19:30',
          courseCode: 'SCI 9',
          examId: 'exam-sci9',
          topicName: 'Equations of Motion & Velocity-Time Graphs',
          sessionType: 'Concept Review',
          durationMinutes: 40,
          priority: 'High',
          studyBrief:
            'Review the 3 equations of motion and practice reading slope and area from velocity-time graphs.',
          spacedRepetitionInterval: 'Day 1 Pass',
          completed: false,
        },
        {
          id: 'sess-9-4',
          date: addDaysIso(today, 1),
          timeSlot: '16:30',
          courseCode: 'MATH 9',
          examId: 'exam-math9',
          topicName: 'Algebraic Identities & Factorization',
          sessionType: 'Practice Problems',
          durationMinutes: 45,
          priority: 'Urgent',
          studyBrief:
            'Factor 8 cubic and quadratic polynomials using identities like (x + y + z)² and a³ + b³.',
          spacedRepetitionInterval: 'Day 2 Drill',
          completed: false,
        },
        {
          id: 'sess-9-5',
          date: addDaysIso(today, 1),
          timeSlot: '18:00',
          courseCode: 'SCI 9',
          examId: 'exam-sci9',
          topicName: 'Atoms, Molecules & Mole Concept',
          sessionType: 'Concept Review',
          durationMinutes: 40,
          priority: 'High',
          studyBrief:
            'Practice calculating molar mass and converting grams to moles for 6 simple compounds.',
          spacedRepetitionInterval: 'Day 1 Pass',
          completed: false,
        },
        {
          id: 'sess-9-6',
          date: addDaysIso(today, 2),
          timeSlot: '17:00',
          courseCode: 'MATH 9',
          examId: 'exam-math9',
          topicName: 'Unit Test: Timed Mock Practice',
          sessionType: 'Mock Exam',
          durationMinutes: 50,
          priority: 'Urgent',
          studyBrief:
            'Complete a 25-mark timed practice paper covering Number Systems and Polynomials.',
          spacedRepetitionInterval: 'Pre-Exam Mock',
          completed: false,
        },
        {
          id: 'sess-9-7',
          date: addDaysIso(today, 3),
          timeSlot: '16:30',
          courseCode: 'SCI 9',
          examId: 'exam-sci9',
          topicName: 'Numericals Worksheet: Equations of Motion (v = u + at, s = ut + ½at²)',
          sessionType: 'Homework Sprint',
          durationMinutes: 40,
          priority: 'High',
          studyBrief:
            'Solve the Motion numericals worksheet, converting km/h to m/s cleanly before substituting.',
          spacedRepetitionInterval: 'Due in 4d',
          completed: false,
        },
      ],
    };
  }

  return {
    generatedAt: new Date().toISOString(),
    isAiGenerated: false,
    strategySummary:
      'Class 8 starter schedule prioritizing MATH 8 (4 days away) on Linear Equations & Algebraic Identities while spacing SCI 8 Force/Pressure numericals and ENG 8 grammar drills.',
    weeklyHoursAllocated: 13.0,
    courseAllocations: [
      {
        courseCode: 'MATH 8',
        urgencyLevel: 'Urgent',
        targetHours: 5.5,
        rationale: 'Unit test in 4 days with Linear Equations and Identities needing extra practice.',
      },
      {
        courseCode: 'SCI 8',
        urgencyLevel: 'Elevated',
        targetHours: 4.0,
        rationale: 'Midterm in 9 days; spacing Force/Pressure numericals and Light ray diagrams.',
      },
      {
        courseCode: 'ENG 8',
        urgencyLevel: 'On Track',
        targetHours: 2.0,
        rationale: 'Spaced practice on Active/Passive Voice and Direct/Indirect Speech.',
      },
      {
        courseCode: 'SST 8',
        urgencyLevel: 'On Track',
        targetHours: 1.5,
        rationale: 'Early chapter summary review ahead of the 20-day periodic test.',
      },
    ],
    sessions: [
      {
        id: 'sess-8-1',
        date: today,
        timeSlot: '16:30',
        courseCode: 'MATH 8',
        examId: 'exam-math8',
        topicName: 'Linear Equations in One Variable',
        sessionType: 'Active Recall',
        durationMinutes: 40,
        priority: 'Urgent',
        studyBrief:
          'Practice transposing variables and solving 6 word problems on perimeter, age, and fractions.',
        spacedRepetitionInterval: 'Day 1 Pass',
        completed: false,
      },
      {
        id: 'sess-8-2',
        date: today,
        timeSlot: '17:30',
        courseCode: 'MATH 8',
        examId: 'exam-math8',
        topicName: 'Worksheet: Solving Linear Equations & Age Word Problems',
        sessionType: 'Homework Sprint',
        durationMinutes: 45,
        priority: 'Urgent',
        studyBrief:
          'Complete the Linear Equations homework worksheet and check each answer by substituting back.',
        spacedRepetitionInterval: 'Due in 2d',
        completed: false,
      },
      {
        id: 'sess-8-3',
        date: today,
        timeSlot: '19:30',
        courseCode: 'SCI 8',
        examId: 'exam-sci8',
        topicName: 'Force, Pressure & Friction Numericals',
        sessionType: 'Concept Review',
        durationMinutes: 40,
        priority: 'High',
        studyBrief:
          'Review P = F / A (Pascal units) and list 4 everyday examples of increasing or reducing friction.',
        spacedRepetitionInterval: 'Day 1 Pass',
        completed: false,
      },
      {
        id: 'sess-8-4',
        date: addDaysIso(today, 1),
        timeSlot: '16:30',
        courseCode: 'MATH 8',
        examId: 'exam-math8',
        topicName: 'Algebraic Expressions & Identities',
        sessionType: 'Practice Problems',
        durationMinutes: 45,
        priority: 'Urgent',
        studyBrief:
          'Solve 8 expansion and simplification problems using (a + b)², (a - b)², and a² - b².',
        spacedRepetitionInterval: 'Day 2 Drill',
        completed: false,
      },
      {
        id: 'sess-8-5',
        date: addDaysIso(today, 1),
        timeSlot: '18:00',
        courseCode: 'ENG 8',
        examId: 'exam-eng8',
        topicName: 'Direct & Indirect Speech',
        sessionType: 'Concept Review',
        durationMinutes: 30,
        priority: 'Standard',
        studyBrief:
          'Review tense-backshift rules and convert 10 direct sentences into reported speech.',
        spacedRepetitionInterval: 'Day 1 Pass',
        completed: false,
      },
      {
        id: 'sess-8-6',
        date: addDaysIso(today, 2),
        timeSlot: '17:00',
        courseCode: 'MATH 8',
        examId: 'exam-math8',
        topicName: 'Unit Test: Full Timed Practice',
        sessionType: 'Mock Exam',
        durationMinutes: 45,
        priority: 'Urgent',
        studyBrief:
          'Take a 25-mark timed practice quiz covering Linear Equations, Identities, and Quadrilaterals.',
        spacedRepetitionInterval: 'Pre-Exam Mock',
        completed: false,
      },
      {
        id: 'sess-8-7',
        date: addDaysIso(today, 3),
        timeSlot: '16:30',
        courseCode: 'SCI 8',
        examId: 'exam-sci8',
        topicName: 'Lab Sheet: Pressure (P = F/A), Friction & Ray Diagrams',
        sessionType: 'Homework Sprint',
        durationMinutes: 40,
        priority: 'High',
        studyBrief:
          'Finish the Pressure numericals and draw neat angle-of-incidence = angle-of-reflection ray diagrams.',
        spacedRepetitionInterval: 'Due in 4d',
        completed: false,
      },
    ],
  };
}

export const SAMPLE_HOMEWORK_BY_GRADE: Record<
  GradeLevel,
  Array<{ label: string; courseCode: string; problemText: string }>
> = {
  'Class 8': [
    {
      label: 'Linear Equations',
      courseCode: 'MATH 8',
      problemText:
        'The perimeter of a rectangular swimming pool is 154 m. Its length is 2 m more than twice its breadth. Find the length and the breadth of the pool.',
    },
    {
      label: 'Force & Pressure',
      courseCode: 'SCI 8',
      problemText:
        'A box weighs 300 N and rests on a table. If the bottom area in contact with the table is 0.5 m², calculate the pressure exerted by the box on the table in Pascals (Pa). What happens if it is placed on a smaller face of area 0.2 m²?',
    },
    {
      label: 'Algebraic Identities',
      courseCode: 'MATH 8',
      problemText:
        'Using suitable algebraic identities, evaluate: (a) 103² and (b) 98 × 102 without direct multiplication.',
    },
  ],
  'Class 9': [
    {
      label: 'Factor Theorem',
      courseCode: 'MATH 9',
      problemText:
        'Find the value of k if (x - 1) is a factor of p(x) = 2x² + kx + √2. Also factorize x² - 5x + 6.',
    },
    {
      label: 'Equations of Motion',
      courseCode: 'SCI 9',
      problemText:
        'A train starts from rest and attains a velocity of 72 km/h in 5 minutes with uniform acceleration. Find (a) the acceleration in m/s² and (b) the distance travelled by the train to reach this velocity.',
    },
    {
      label: 'Mole Concept',
      courseCode: 'SCI 9',
      problemText:
        'Calculate the number of moles in (a) 52 g of Helium (atomic mass = 4 u) and (b) 12.044 × 10²³ atoms of Helium.',
    },
  ],
};
