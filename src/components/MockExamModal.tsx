import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Loader2, X, XCircle } from 'lucide-react';
import type {
  ExamItem,
  GradeLevel,
  MockExamGradeResult,
  MockExamSet,
} from '../types';
import { generateMockExam, gradeMockExam } from '../services/api';

interface MockExamModalProps {
  exam: ExamItem;
  gradeLevel: GradeLevel;
  onApplyMasteryUpdates: (
    examId: string,
    updates: Array<{ topicId: string; mastery: number }>
  ) => void;
  onClose: () => void;
}

export function MockExamModal({
  exam,
  gradeLevel,
  onApplyMasteryUpdates,
  onClose,
}: MockExamModalProps) {
  const [mockSet, setMockSet] = useState<MockExamSet | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<MockExamGradeResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadMock() {
      setLoading(true);
      setError(null);
      try {
        const result = await generateMockExam({ exam, gradeLevel });
        if (!cancelled) {
          setMockSet(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not generate AI mock test.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadMock();
    return () => {
      cancelled = true;
    };
  }, [exam, gradeLevel]);

  async function handleSubmitExam(e: React.FormEvent) {
    e.preventDefault();
    if (!mockSet) return;
    setGrading(true);
    setError(null);
    try {
      const graded = await gradeMockExam({
        exam,
        gradeLevel,
        questions: mockSet.questions,
        studentAnswers: answers,
      });
      setGradeResult(graded);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to grade mock exam.'
      );
    } finally {
      setGrading(false);
    }
  }

  function handleApplyUpdates() {
    if (!gradeResult) return;
    const mapped = gradeResult.topicUpdates.map((u) => ({
      topicId: u.topicId,
      mastery: Math.max(1, Math.min(5, Math.round(u.recommendedMastery))),
    }));
    onApplyMasteryUpdates(exam.id, mapped);
    setApplied(true);
  }

  const answeredCount = mockSet
    ? mockSet.questions.filter((q) => (answers[String(q.number)] || '').trim())
        .length
    : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mock-exam-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {gradeLevel} · {exam.courseCode} · AI Mock Exam &amp; Weakness
              Coach
            </p>
            <h2
              id="mock-exam-modal-title"
              className="mt-1 font-display text-xl font-semibold text-slate-900 text-balance"
            >
              {mockSet?.examTitle || exam.examTitle}
            </h2>
            {mockSet && (
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {mockSet.questions.length} questions · {mockSet.totalMarks}{' '}
                marks · ~{mockSet.estimatedMinutes} min · {mockSet.examTip}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mock exam"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
              <p className="mt-3 text-sm text-slate-600">
                Drafting a {gradeLevel} mock test weighted toward your lower
                mastery chapters…
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </div>
          )}

          {!loading && mockSet && !gradeResult && (
            <form onSubmit={handleSubmitExam} className="space-y-6">
              <div className="divide-y divide-slate-200">
                {mockSet.questions.map((q) => {
                  const currentVal = answers[String(q.number)] || '';
                  return (
                    <div
                      key={q.number}
                      className="py-5 first:pt-0 last:pb-0 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          <span className="font-mono font-semibold text-blue-700 tabular-nums">
                            Q{String(q.number).padStart(2, '0')}
                          </span>{' '}
                          · {q.topicName} ·{' '}
                          {q.type === 'mcq' ? 'Multiple Choice' : 'Written'}
                        </span>
                        <span className="font-mono font-medium text-slate-700 tabular-nums">
                          {q.maxMarks} {q.maxMarks === 1 ? 'mark' : 'marks'}
                        </span>
                      </div>

                      <p className="text-sm font-semibold leading-relaxed text-slate-900">
                        {q.prompt}
                      </p>

                      {q.type === 'mcq' && q.options.length > 0 ? (
                        <div className="grid gap-2">
                          {q.options.map((opt, idx) => {
                            const selected = currentVal === opt;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [String(q.number)]: opt,
                                  }))
                                }
                                className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                                  selected
                                    ? 'border-blue-700 bg-blue-50 text-blue-950'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <textarea
                          rows={3}
                          value={currentVal}
                          onChange={(e) =>
                            setAnswers((prev) => ({
                              ...prev,
                              [String(q.number)]: e.target.value,
                            }))
                          }
                          placeholder="Write your steps, formula, and final answer…"
                          className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  {answeredCount} of {mockSet.questions.length} answered
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={grading || answeredCount === 0}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {grading && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                      {grading ? 'Grading with Deep Think…' : 'Submit & Grade'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {gradeResult && mockSet && (
            <div className="space-y-6">
              {/* Overall Score Summary */}
              <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    AI Graded Result
                  </p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {gradeResult.totalMarksEarned} /{' '}
                    {gradeResult.totalMarksPossible} marks
                  </p>
                </div>
                <p className="max-w-md text-xs leading-relaxed text-slate-700">
                  {gradeResult.overallAdvice}
                </p>
              </div>

              {/* Per-question graded breakdown */}
              <div className="divide-y divide-slate-200">
                {mockSet.questions.map((q) => {
                  const res = gradeResult.questionResults.find(
                    (r) => r.number === q.number
                  );
                  if (!res) return null;
                  const statusTone =
                    res.status === 'correct'
                      ? 'text-emerald-700'
                      : res.status === 'partial'
                      ? 'text-amber-700'
                      : 'text-red-700';

                  return (
                    <div
                      key={q.number}
                      className="py-4 first:pt-0 last:pb-0 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-600">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            Q{String(q.number).padStart(2, '0')}
                          </span>{' '}
                          · {q.topicName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono font-semibold tabular-nums ${statusTone}`}
                        >
                          {res.status === 'correct' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : res.status === 'incorrect' ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <ClipboardCheck className="h-3.5 w-3.5" />
                          )}
                          {res.marksEarned}/{res.maxMarks}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-slate-900">
                        {q.prompt}
                      </p>
                      <p className="text-xs text-slate-500">
                        Your answer:{' '}
                        <span className="text-slate-800">
                          {answers[String(q.number)] || '(No answer)'}
                        </span>
                      </p>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {res.feedback}
                      </p>
                      <p className="rounded bg-slate-50 px-3 py-2 text-xs text-slate-800">
                        <span className="font-semibold">Model Answer:</span>{' '}
                        {res.correctAnswer}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Chapter Mastery Recommendations */}
              {gradeResult.topicUpdates.length > 0 && (
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Recommended Chapter Mastery Updates
                  </h3>
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {gradeResult.topicUpdates.map((tu) => (
                      <div
                        key={tu.topicId}
                        className="flex flex-col gap-1 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {tu.topicName}
                          </p>
                          <p className="text-xs text-slate-600">
                            {tu.focusNote}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                          Set Mastery {tu.recommendedMastery}/5
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
                {!applied ? (
                  <button
                    type="button"
                    onClick={handleApplyUpdates}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                  >
                    Apply Mastery Updates to Planner
                  </button>
                ) : (
                  <span className="text-xs font-medium text-emerald-700">
                    Chapter masteries updated — re-optimize schedule to adjust
                    review priority.
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
