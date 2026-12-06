import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleApiError(res: Response, error: unknown, context: string) {
  console.error(`[${context}]`, error);
  const message =
    error instanceof Error ? error.message : 'Unexpected server error.';

  if (
    message.includes('GEMINI_API_KEY') ||
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED')
  ) {
    res.status(401).json({
      error:
        'Gemini API key is missing or invalid. Please verify it in Settings > Secrets.',
    });
    return;
  }

  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error:
        'Rate limit reached on the Gemini API. Please wait a moment and try again.',
    });
    return;
  }

  res.status(500).json({ error: message });
}

interface TopicInput {
  id: string;
  name: string;
  mastery: number;
}

interface ExamInput {
  id: string;
  courseCode: string;
  courseName: string;
  examTitle: string;
  examDate: string;
  difficulty: number;
  topics: TopicInput[];
}

interface AssignmentInput {
  id: string;
  courseCode: string;
  title: string;
  dueDate: string;
  estimatedMinutes: number;
  completed: boolean;
}

interface PreferencesInput {
  gradeLevel?: 'Class 8' | 'Class 9';
  dailyHours: number;
  sessionLengthMinutes: number;
  preferredWindow: 'morning' | 'afternoon' | 'evening' | 'balanced';
  horizonDays: number;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Optimize spaced-repetition study schedule based on exam dates, mastery, and homework deadlines
  app.post('/api/study-plan/optimize', async (req: Request, res: Response) => {
    try {
      const {
        todayIso,
        exams,
        assignments,
        preferences,
        deepThinking,
        customInstructions,
      } = req.body as {
        todayIso: string;
        exams: ExamInput[];
        assignments: AssignmentInput[];
        preferences: PreferencesInput;
        deepThinking?: boolean;
        customInstructions?: string;
      };

      if (!Array.isArray(exams) || exams.length === 0) {
        res.status(400).json({
          error: 'Add at least one upcoming exam before generating a study plan.',
        });
        return;
      }

      const ai = createAiClient();

      const gradeLevel = preferences?.gradeLevel || 'Class 8';
      const horizon = Math.min(Math.max(preferences?.horizonDays || 10, 3), 14);
      const dailyMinutes = Math.round((preferences?.dailyHours || 2.5) * 60);
      const sessionLen = preferences?.sessionLengthMinutes || 40;
      const windowPref = preferences?.preferredWindow || 'balanced';

      const pendingAssignments = (assignments || []).filter((a) => !a.completed);
      const trimmedInstructions = customInstructions?.trim();

      const prompt = `
You are an academic study strategist building an optimal spaced-repetition and exam-weighted study schedule for a ${gradeLevel} school student (ages 13-15).

Student Grade: ${gradeLevel}
Current Date: ${todayIso}
Planning Horizon: ${horizon} days starting from ${todayIso}
Daily Study Budget: ${dailyMinutes} minutes/day (${preferences?.dailyHours || 2.5} hours/day)
Target Block Duration: ${sessionLen} minutes (keep sessions realistic for a ${gradeLevel} student, e.g., 25-60 min)
Preferred Study Window: ${windowPref}
${trimmedInstructions ? `\nStudent's Personal Schedule Constraints & Coach Request (HIGHEST PRIORITY — strictly obey these):\n${trimmedInstructions}\n` : ''}
Upcoming Exams:
${JSON.stringify(exams, null, 2)}

Pending Homework Assignments:
${JSON.stringify(pendingAssignments, null, 2)}

Scheduling Principles (strictly enforce):
1. Urgency & Weighting: Exams sooner than 5 days away and chapters/topics with mastery 1-2 (on a 1-5 scale) get highest immediate allocation.
2. Spaced Repetition: Never dump all review for a distant exam onto one day. Spread chapters across increasing intervals (initial Concept Review -> Active Recall -> Practice Problems -> Mock Exam 1-2 days before the exam date).
3. Homework Integration: Schedule "Homework Sprint" blocks for pending assignments strictly BEFORE their dueDate.
4. Interleaving: Mix complementary school subjects (e.g., Maths + English or Science + Social Science) across each day to avoid fatigue.
5. Do NOT schedule sessions after an exam's examDate for that exam.
6. Every session must include a concrete, ${gradeLevel}-appropriate "studyBrief" telling the student exactly what to practice (e.g., "Solve 6 linear equation word problems from textbook exercises without notes, then check answers").
7. Produce a clean, realistic schedule covering the next ${Math.min(horizon, 10)} days (at least 12-20 well-paced sessions total).
`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            `You are Cadence, an encouraging ${gradeLevel} school study planner. Output strictly valid JSON matching the requested schema.`,
          thinkingConfig: {
            thinkingLevel: deepThinking
              ? ThinkingLevel.XHIGH
              : ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategySummary: {
                type: Type.STRING,
                description:
                  '2-3 sentence executive summary explaining how study hours were prioritized across upcoming exams and weak topics.',
              },
              weeklyHoursAllocated: {
                type: Type.NUMBER,
                description: 'Total hours scheduled across the next 7 days.',
              },
              courseAllocations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    courseCode: { type: Type.STRING },
                    urgencyLevel: {
                      type: Type.STRING,
                      description: 'Must be one of: Urgent, Elevated, On Track',
                    },
                    targetHours: { type: Type.NUMBER },
                    rationale: { type: Type.STRING },
                  },
                  required: ['courseCode', 'urgencyLevel', 'targetHours', 'rationale'],
                },
              },
              sessions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    date: {
                      type: Type.STRING,
                      description: 'ISO date YYYY-MM-DD within the planning horizon.',
                    },
                    timeSlot: {
                      type: Type.STRING,
                      description: '24h start time like 09:00 or 16:30.',
                    },
                    courseCode: { type: Type.STRING },
                    examId: { type: Type.STRING },
                    topicName: { type: Type.STRING },
                    sessionType: {
                      type: Type.STRING,
                      description:
                        'One of: Active Recall, Practice Problems, Concept Review, Mock Exam, Homework Sprint',
                    },
                    durationMinutes: { type: Type.INTEGER },
                    priority: {
                      type: Type.STRING,
                      description: 'One of: Urgent, High, Standard',
                    },
                    studyBrief: {
                      type: Type.STRING,
                      description: 'Specific actionable task for this study session.',
                    },
                    spacedRepetitionInterval: {
                      type: Type.STRING,
                      description: 'Short label like Day 1 Pass, +3d Recall, Pre-Exam Mock.',
                    },
                  },
                  required: [
                    'date',
                    'timeSlot',
                    'courseCode',
                    'examId',
                    'topicName',
                    'sessionType',
                    'durationMinutes',
                    'priority',
                    'studyBrief',
                    'spacedRepetitionInterval',
                  ],
                },
              },
            },
            required: [
              'strategySummary',
              'weeklyHoursAllocated',
              'courseAllocations',
              'sessions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'study-plan/optimize');
    }
  });

  // Active-recall mini quiz generator for any exam topic
  app.post('/api/study-plan/recall-check', async (req: Request, res: Response) => {
    try {
      const { courseCode, courseName, topicName, currentMastery, gradeLevel } =
        req.body as {
          courseCode: string;
          courseName: string;
          topicName: string;
          currentMastery: number;
          gradeLevel?: 'Class 8' | 'Class 9';
        };

      if (!topicName) {
        res.status(400).json({ error: 'Topic name is required.' });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const prompt = `Create 3 targeted active-recall practice questions for a ${targetGrade} school student studying ${courseCode} (${courseName}) on the chapter/topic "${topicName}".
Keep questions strictly aligned with ${targetGrade} school syllabus level (clear, age-appropriate wording, no university/calculus concepts).
Current mastery level: ${currentMastery}/5.
Include concise, clear options and one short, encouraging explanation per question.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: 'Exactly 4 concise multiple-choice options.',
                    },
                    correctIndex: {
                      type: Type.INTEGER,
                      description: '0-based index of the correct option.',
                    },
                    explanation: { type: Type.STRING },
                  },
                  required: ['prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'study-plan/recall-check');
    }
  });

  // Homework tutor: supports text + optional image upload + 3 tutoring modes
  app.post('/api/homework/solve', async (req: Request, res: Response) => {
    try {
      const {
        problemText,
        courseContext,
        gradeLevel,
        mode,
        studentAttempt,
        imageBase64,
        imageMimeType,
        deepThinking,
      } = req.body as {
        problemText?: string;
        courseContext?: string;
        gradeLevel?: 'Class 8' | 'Class 9';
        mode: 'step-by-step' | 'socratic' | 'check-work';
        studentAttempt?: string;
        imageBase64?: string;
        imageMimeType?: string;
        deepThinking?: boolean;
      };

      if (!problemText?.trim() && !imageBase64) {
        res.status(400).json({
          error: 'Please enter a homework problem or upload an image of the question.',
        });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const modeInstructions: Record<string, string> = {
        'step-by-step':
          'Provide a clear, easy-to-follow step-by-step walkthrough suitable for a school student, explaining WHY each step works, and verify the final answer.',
        socratic:
          'Act as a Socratic school tutor. Do NOT give away the final numerical or written answer directly in finalConclusion. Instead, structure steps as scaffolded hints and guided checkpoints, ending with a specific prompt asking the student to take the final step themselves.',
        'check-work':
          'Audit the student attempt carefully and kindly. Identify what they did right, pinpoint the exact step where any mistake occurs (if any), explain why simply, and show the corrected continuation.',
      };

      const promptText = `
Student Grade Level: ${targetGrade} (school syllabus, ages 13-15)
Subject Context: ${courseContext || `${targetGrade} Subject`}
Tutoring Mode: ${mode}
Mode Instruction: ${modeInstructions[mode] || modeInstructions['step-by-step']}

Problem Statement:
${problemText?.trim() || '(See attached image of the problem)'}

${studentAttempt?.trim() ? `Student's Current Attempt:\n${studentAttempt.trim()}` : ''}
`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (imageBase64 && imageMimeType) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          systemInstruction:
            `You are a patient, encouraging ${targetGrade} school homework tutor. Keep explanations clear, friendly, and aligned with the ${targetGrade} school syllabus (avoid advanced college/university math or jargon). Write clean plain text and readable notation (e.g. √, ², ³, ÷, ×, °, →, ≤).`,
          thinkingConfig: {
            thinkingLevel: deepThinking
              ? ThinkingLevel.XHIGH
              : ThinkingLevel.HIGH,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subjectDetected: { type: Type.STRING },
              conceptSummary: {
                type: Type.STRING,
                description: '1-2 sentence summary of the underlying concept being tested.',
              },
              difficultyLevel: {
                type: Type.STRING,
                description: 'Foundational, Intermediate, or Advanced',
              },
              attemptDiagnosis: {
                type: Type.STRING,
                description:
                  'For check-work mode: diagnosis of the student attempt. Empty string if not applicable.',
              },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    mathOrCode: {
                      type: Type.STRING,
                      description:
                        'Optional equation, derivation line, or code snippet for this step. Empty string if prose only.',
                    },
                    checkQuestion: {
                      type: Type.STRING,
                      description: 'Quick self-check question to confirm understanding of this step.',
                    },
                  },
                  required: ['stepNumber', 'title', 'explanation', 'mathOrCode', 'checkQuestion'],
                },
              },
              keyFormulasOrRules: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              commonPitfall: { type: Type.STRING },
              finalConclusion: {
                type: Type.STRING,
                description:
                  'Verified final answer (or in socratic mode, how to verify once the student computes the final step).',
              },
              socraticPrompt: {
                type: Type.STRING,
                description: 'A direct follow-up question for the student to test mastery.',
              },
            },
            required: [
              'subjectDetected',
              'conceptSummary',
              'difficultyLevel',
              'attemptDiagnosis',
              'steps',
              'keyFormulasOrRules',
              'commonPitfall',
              'finalConclusion',
              'socraticPrompt',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'homework/solve');
    }
  });

  // Follow-up homework chat endpoint
  app.post('/api/homework/followup', async (req: Request, res: Response) => {
    try {
      const {
        courseContext,
        gradeLevel,
        mode,
        problemText,
        initialSolutionSummary,
        history,
        question,
      } = req.body as {
        courseContext?: string;
        gradeLevel?: 'Class 8' | 'Class 9';
        mode?: string;
        problemText: string;
        initialSolutionSummary: string;
        history: Array<{ role: 'user' | 'model'; text: string }>;
        question: string;
      };

      if (!question?.trim()) {
        res.status(400).json({ error: 'Follow-up question cannot be empty.' });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const transcript = (history || [])
        .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
        .join('\n\n');

      const prompt = `
Student Grade: ${targetGrade}
Subject: ${courseContext || 'General'}
Tutoring Mode: ${mode || 'step-by-step'}
Original Problem: ${problemText}
Initial Explanation Summary: ${initialSolutionSummary}

Previous Conversation:
${transcript || '(None yet)'}

Student's New Question:
${question.trim()}

Respond clearly, kindly, and at a ${targetGrade} school level in 1-3 short paragraphs. Use readable notation (Unicode symbols like x², √, ÷, ×, °, →) and simple explanations. If the mode is Socratic, guide the student rather than spoiling the answer unless they explicitly ask for a worked example.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ answer: (response.text ?? '').trim() });
    } catch (error) {
      handleApiError(res, error, 'homework/followup');
    }
  });

  // Explain core concepts behind a homework assignment or problem
  app.post('/api/homework/concepts', async (req: Request, res: Response) => {
    try {
      const {
        problemText,
        courseContext,
        gradeLevel,
        imageBase64,
        imageMimeType,
        deepThinking,
      } = req.body as {
        problemText?: string;
        courseContext?: string;
        gradeLevel?: 'Class 8' | 'Class 9';
        imageBase64?: string;
        imageMimeType?: string;
        deepThinking?: boolean;
      };

      if (!problemText?.trim() && !imageBase64) {
        res.status(400).json({
          error:
            'Enter a homework assignment title, topic, or problem to explain concepts.',
        });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const promptText = `
Student Grade Level: ${targetGrade} (school syllabus, ages 13-15)
Subject Context: ${courseContext || `${targetGrade} Subject`}
Homework Assignment / Problem:
${problemText?.trim() || '(See attached image)'}

Explain the underlying ${targetGrade} concepts a student must understand to complete this homework assignment confidently.
Break it into 2-4 clear conceptual pillars with everyday analogies, school-level formulas or rules, a simple worked example, and how each concept connects directly to solving this assignment.`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (imageBase64 && imageMimeType) {
        parts.push({
          inlineData: { mimeType: imageMimeType, data: imageBase64 },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          systemInstruction:
            `You are a friendly, clear ${targetGrade} school tutor teaching conceptual intuition before problem solving. Keep explanations strictly at ${targetGrade} school syllabus level using clean Unicode math/science symbols (√, ², ³, ÷, ×, °, →).`,
          thinkingConfig: {
            thinkingLevel: deepThinking
              ? ThinkingLevel.XHIGH
              : ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topicTitle: { type: Type.STRING },
              bigPictureOverview: {
                type: Type.STRING,
                description:
                  '2-3 sentence intuitive overview of why these concepts matter for this assignment.',
              },
              concepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    intuition: { type: Type.STRING },
                    formalRuleOrFormula: { type: Type.STRING },
                    whenToUse: { type: Type.STRING },
                  },
                  required: [
                    'name',
                    'intuition',
                    'formalRuleOrFormula',
                    'whenToUse',
                  ],
                },
              },
              miniWorkedExample: {
                type: Type.OBJECT,
                properties: {
                  prompt: { type: Type.STRING },
                  walkthrough: { type: Type.STRING },
                },
                required: ['prompt', 'walkthrough'],
              },
              commonMistakes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              readinessCheckQuestion: { type: Type.STRING },
            },
            required: [
              'topicTitle',
              'bigPictureOverview',
              'concepts',
              'miniWorkedExample',
              'commonMistakes',
              'readinessCheckQuestion',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'homework/concepts');
    }
  });

  // Generate graduated practice problems tailored to a homework assignment
  app.post('/api/homework/practice', async (req: Request, res: Response) => {
    try {
      const {
        problemText,
        courseContext,
        gradeLevel,
        imageBase64,
        imageMimeType,
        deepThinking,
      } = req.body as {
        problemText?: string;
        courseContext?: string;
        gradeLevel?: 'Class 8' | 'Class 9';
        imageBase64?: string;
        imageMimeType?: string;
        deepThinking?: boolean;
      };

      if (!problemText?.trim() && !imageBase64) {
        res.status(400).json({
          error:
            'Enter a homework assignment or problem description to generate practice problems.',
        });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const promptText = `
Student Grade Level: ${targetGrade} (school syllabus, ages 13-15)
Subject Context: ${courseContext || `${targetGrade} Subject`}
Homework Assignment / Reference Problem:
${problemText?.trim() || '(See attached image)'}

Generate exactly 3 original ${targetGrade}-level practice problems that build mastery for this homework assignment:
1. Foundational (warm-up verifying basic definitions and direct formulas)
2. Core Assignment Level (mirrors standard ${targetGrade} textbook/exam difficulty)
3. Stretch Challenge (word problem or multi-step application within ${targetGrade} syllabus)

For each problem, include a helpful progressive hint, a clear step-by-step worked solution, and a concise final answer.`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (imageBase64 && imageMimeType) {
        parts.push({
          inlineData: { mimeType: imageMimeType, data: imageBase64 },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          systemInstruction:
            `You are an encouraging ${targetGrade} school teacher designing targeted practice problems strictly within the ${targetGrade} syllabus. Use clear Unicode math/science notation (√, ², ³, ÷, ×, °, →).`,
          thinkingConfig: {
            thinkingLevel: deepThinking
              ? ThinkingLevel.XHIGH
              : ThinkingLevel.MEDIUM,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              focusArea: { type: Type.STRING },
              strategyNote: { type: Type.STRING },
              problems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    tier: {
                      type: Type.STRING,
                      description:
                        'One of: Foundational, Assignment Level, Challenge',
                    },
                    question: { type: Type.STRING },
                    hint: { type: Type.STRING },
                    workedSolution: { type: Type.STRING },
                    finalAnswer: { type: Type.STRING },
                  },
                  required: [
                    'number',
                    'tier',
                    'question',
                    'hint',
                    'workedSolution',
                    'finalAnswer',
                  ],
                },
              },
            },
            required: ['focusArea', 'strategyNote', 'problems'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'homework/practice');
    }
  });

  // AI Exam Date-Sheet & Syllabus Scanner (text and/or image upload)
  app.post('/api/study-plan/scan-syllabus', async (req: Request, res: Response) => {
    try {
      const { rawText, imageBase64, imageMimeType, gradeLevel, todayIso } =
        req.body as {
          rawText?: string;
          imageBase64?: string;
          imageMimeType?: string;
          gradeLevel?: 'Class 8' | 'Class 9';
          todayIso: string;
        };

      if (!rawText?.trim() && !imageBase64) {
        res.status(400).json({
          error:
            'Paste a date-sheet / syllabus notice or upload an image to scan.',
        });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';
      const gradeNum = targetGrade === 'Class 9' ? '9' : '8';

      const promptText = `
Extract all upcoming exams, syllabus chapters, and any homework assignments mentioned in this ${targetGrade} school date-sheet, syllabus, or teacher note.

Reference Today's Date: ${todayIso}
Target Class: ${targetGrade}

Rules:
- Convert dates into valid YYYY-MM-DD format relative to ${todayIso} (if only month/day are given without a year, infer the nearest upcoming date on or after ${todayIso}).
- Format courseCode cleanly for ${targetGrade} (e.g., MATH ${gradeNum}, SCI ${gradeNum}, ENG ${gradeNum}, SST ${gradeNum}, COMP ${gradeNum}, HINDI ${gradeNum}).
- Extract 2 to 5 specific chapter/topic names per exam into "topics".
- Estimate realistic exam difficulty on a 1-5 scale.
- If homework/projects/worksheets with due dates are mentioned, include them in "assignments" (otherwise return an empty array).
- Provide a brief 1-sentence "summary" of what was extracted.

Input Text:
${rawText?.trim() || '(See attached syllabus or timetable image)'}
`;

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (imageBase64 && imageMimeType) {
        parts.push({
          inlineData: { mimeType: imageMimeType, data: imageBase64 },
        });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: { parts },
        config: {
          systemInstruction: `You are an accurate ${targetGrade} academic planner assistant extracting structured exam timetables and syllabi into valid JSON.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              exams: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    courseCode: { type: Type.STRING },
                    courseName: { type: Type.STRING },
                    examTitle: { type: Type.STRING },
                    examDate: {
                      type: Type.STRING,
                      description: 'ISO date YYYY-MM-DD',
                    },
                    difficulty: { type: Type.INTEGER },
                    topics: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'courseCode',
                    'courseName',
                    'examTitle',
                    'examDate',
                    'difficulty',
                    'topics',
                  ],
                },
              },
              assignments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    courseCode: { type: Type.STRING },
                    title: { type: Type.STRING },
                    dueDate: {
                      type: Type.STRING,
                      description: 'ISO date YYYY-MM-DD',
                    },
                    estimatedMinutes: { type: Type.INTEGER },
                  },
                  required: [
                    'courseCode',
                    'title',
                    'dueDate',
                    'estimatedMinutes',
                  ],
                },
              },
            },
            required: ['summary', 'exams', 'assignments'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'study-plan/scan-syllabus');
    }
  });

  // AI Mock Exam Generator (3 MCQs + 2 short-answer/numericals mapped to exam topics)
  app.post('/api/study-plan/mock-exam', async (req: Request, res: Response) => {
    try {
      const { exam, gradeLevel } = req.body as {
        exam: ExamInput;
        gradeLevel?: 'Class 8' | 'Class 9';
      };

      if (!exam || !exam.topics || exam.topics.length === 0) {
        res.status(400).json({
          error: 'Exam with at least one topic is required for a mock test.',
        });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const prompt = `
Create a balanced 5-question ${targetGrade} Mock Mini-Exam for:
Subject: ${exam.courseCode} — ${exam.courseName}
Exam Title: ${exam.examTitle}
Chapters/Topics to cover:
${exam.topics.map((t) => `- topicId: "${t.id}", topicName: "${t.name}", currentMastery: ${t.mastery}/5`).join('\n')}

Requirements:
1. Generate exactly 5 questions strictly within the ${targetGrade} school syllabus (no college/calculus concepts):
   - Questions 1, 2, and 3 MUST have type "mcq" with exactly 4 concise options, maxMarks: 1 each.
   - Questions 4 and 5 MUST have type "short-answer" (numerical calculation, diagram/concept reasoning, or short paragraph depending on the subject) with options: [] and maxMarks: 3 each (Total = 9 marks).
2. Prioritize testing lower-mastery topics while still sampling across the exam's chapters.
3. Map every question to an exact topicId and topicName from the list above.
4. Provide a concise "examTip" and estimatedMinutes (typically 12-18 minutes).
5. Use clean Unicode symbols (√, ², ³, ÷, ×, °, →, ≤).`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a ${targetGrade} school examiner crafting a fair, diagnostic mini mock exam.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              examTitle: { type: Type.STRING },
              estimatedMinutes: { type: Type.INTEGER },
              totalMarks: { type: Type.INTEGER },
              examTip: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    type: {
                      type: Type.STRING,
                      description: 'Must be "mcq" or "short-answer"',
                    },
                    topicId: { type: Type.STRING },
                    topicName: { type: Type.STRING },
                    maxMarks: { type: Type.INTEGER },
                    prompt: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description:
                        '4 options for mcq; empty array [] for short-answer.',
                    },
                  },
                  required: [
                    'number',
                    'type',
                    'topicId',
                    'topicName',
                    'maxMarks',
                    'prompt',
                    'options',
                  ],
                },
              },
            },
            required: [
              'examTitle',
              'estimatedMinutes',
              'totalMarks',
              'examTip',
              'questions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'study-plan/mock-exam');
    }
  });

  // AI Mock Exam Grader & Weakness Coach (uses ThinkingLevel.XHIGH)
  app.post('/api/study-plan/grade-mock', async (req: Request, res: Response) => {
    try {
      const { exam, gradeLevel, questions, studentAnswers } = req.body as {
        exam: ExamInput;
        gradeLevel?: 'Class 8' | 'Class 9';
        questions: Array<{
          number: number;
          type: 'mcq' | 'short-answer';
          topicId: string;
          topicName: string;
          maxMarks: number;
          prompt: string;
          options: string[];
        }>;
        studentAnswers: Record<string, string>;
      };

      if (!exam || !Array.isArray(questions) || questions.length === 0) {
        res.status(400).json({ error: 'Questions and exam data are required.' });
        return;
      }

      const ai = createAiClient();
      const targetGrade = gradeLevel || 'Class 8';

      const submissionBlock = questions
        .map((q) => {
          const ans = (studentAnswers?.[String(q.number)] ?? '').trim();
          return `Q${q.number} [${q.type}, ${q.maxMarks} mark(s), Topic: ${q.topicName} (${q.topicId})]:
Prompt: ${q.prompt}
${q.options.length > 0 ? `Options: ${q.options.map((o, i) => `${i + 1}) ${o}`).join(' | ')}` : ''}
Student Answer: ${ans || '(Blank / No answer submitted)'}`;
        })
        .join('\n\n');

      const prompt = `
Grade this ${targetGrade} student's mock mini-exam kindly, fairly, and thoroughly.

Subject: ${exam.courseCode} — ${exam.courseName}
Exam: ${exam.examTitle}
Existing Topic Masteries (1-5):
${exam.topics.map((t) => `- ${t.id} (${t.name}): current mastery ${t.mastery}/5`).join('\n')}

Student Submission:
${submissionBlock}

Grading Instructions:
1. Award marks for every question from 0 up to maxMarks (allow partial marks on 3-mark short-answer questions if reasoning is partially right).
2. Set status to "correct" (full marks), "partial" (some marks), or "incorrect" (0 marks).
3. Give clear, encouraging ${targetGrade}-level feedback explaining what was right or what went wrong, plus the concise model/correct answer.
4. Compute totalMarksEarned and totalMarksPossible.
5. For every topic tested (and any topics in the exam), produce "topicUpdates" recommending an updated mastery score (integer 1 to 5) based on demonstrated performance, plus a short actionable "focusNote" (what to revise next).
6. Provide a 2-3 sentence "overallAdvice" coaching summary.`;

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a supportive, insightful ${targetGrade} teacher grading a mock test and diagnosing chapter weaknesses. Output strictly valid JSON.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              totalMarksEarned: { type: Type.NUMBER },
              totalMarksPossible: { type: Type.INTEGER },
              overallAdvice: { type: Type.STRING },
              questionResults: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.INTEGER },
                    marksEarned: { type: Type.NUMBER },
                    maxMarks: { type: Type.INTEGER },
                    status: {
                      type: Type.STRING,
                      description: 'One of: correct, partial, incorrect',
                    },
                    feedback: { type: Type.STRING },
                    correctAnswer: { type: Type.STRING },
                  },
                  required: [
                    'number',
                    'marksEarned',
                    'maxMarks',
                    'status',
                    'feedback',
                    'correctAnswer',
                  ],
                },
              },
              topicUpdates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topicId: { type: Type.STRING },
                    topicName: { type: Type.STRING },
                    recommendedMastery: { type: Type.INTEGER },
                    focusNote: { type: Type.STRING },
                  },
                  required: [
                    'topicId',
                    'topicName',
                    'recommendedMastery',
                    'focusNote',
                  ],
                },
              },
            },
            required: [
              'totalMarksEarned',
              'totalMarksPossible',
              'overallAdvice',
              'questionResults',
              'topicUpdates',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error) {
      handleApiError(res, error, 'study-plan/grade-mock');
    }
  });

  // Serve Vite middleware in dev or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
