import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, X, XCircle } from 'lucide-react';
import type {
  ExamItem,
  GradeLevel,
  RecallQuizQuestion,
  TopicItem,
} from '../types';
import { generateRecallQuiz } from '../services/api';

interface RecallQuizModalProps {
  exam: ExamItem;
  topic: TopicItem;
  gradeLevel: GradeLevel;
  onUpdateMastery: (examId: string, topicId: string, mastery: number) => void;
  onClose: () => void;
}

export function RecallQuizModal({
  exam,
  topic,
  gradeLevel,
  onUpdateMastery,
  onClose,
}: RecallQuizModalProps) {
  const [questions, setQuestions] = useState<RecallQuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>(
    {}
  );
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadQuiz() {
      setLoading(true);
      setError(null);
      try {
        const qs = await generateRecallQuiz({
          courseCode: exam.courseCode,
          courseName: exam.courseName,
          topicName: topic.name,
          currentMastery: topic.mastery,
          gradeLevel,
        });
        if (!cancelled) {
          setQuestions(qs);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to generate recall check.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadQuiz();
    return () => {
      cancelled = true;
    };
  }, [exam.courseCode, exam.courseName, topic.name, topic.mastery, gradeLevel]);

  const correctCount = questions.reduce((acc, q, idx) => {
    return acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);

  const recommendedMastery =
    questions.length > 0
      ? Math.max(
          1,
          Math.min(
            5,
            Math.round((correctCount / questions.length) * 4) + 1
          )
        )
      : topic.mastery;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recall-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {exam.courseCode} · Active Recall Check · Current Mastery{' '}
              <span className="tabular-nums">{topic.mastery}/5</span>
            </p>
            <h2
              id="recall-modal-title"
              className="mt-1 font-display text-xl font-semibold text-slate-900 text-balance"
            >
              {topic.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recall check"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
              <p className="mt-3 text-sm text-slate-600">
                Generating targeted recall questions…
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </div>
          )}

          {!loading && !error && questions.length > 0 && (
            <div className="divide-y divide-slate-200">
              {questions.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                return (
                  <div key={qIdx} className="py-5 first:pt-0 last:pb-0">
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="font-mono text-slate-500 tabular-nums">
                        0{qIdx + 1}.
                      </span>{' '}
                      {q.prompt}
                    </p>
                    <div className="mt-3 grid gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isSelected = chosen === oIdx;
                        const isCorrect = oIdx === q.correctIndex;

                        let borderCls =
                          'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                        if (submitted) {
                          if (isCorrect) {
                            borderCls =
                              'border-emerald-300 bg-emerald-50 text-emerald-950';
                          } else if (isSelected && !isCorrect) {
                            borderCls =
                              'border-red-300 bg-red-50 text-red-950';
                          }
                        } else if (isSelected) {
                          borderCls =
                            'border-blue-700 bg-blue-50 text-blue-950';
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({
                                ...prev,
                                [qIdx]: oIdx,
                              }))
                            }
                            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${borderCls}`}
                          >
                            <span>{opt}</span>
                            {submitted && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                            )}
                            {submitted && isSelected && !isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-red-700" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!loading && !error && questions.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {!submitted ? (
              <>
                <span className="text-xs text-slate-500 tabular-nums">
                  {Object.keys(selectedAnswers).length} of {questions.length}{' '}
                  answered
                </span>
                <button
                  type="button"
                  disabled={
                    Object.keys(selectedAnswers).length < questions.length
                  }
                  onClick={() => setSubmitted(true)}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Check Answers
                </button>
              </>
            ) : (
              <>
                <div className="text-sm text-slate-700">
                  Score:{' '}
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {correctCount}/{questions.length}
                  </span>{' '}
                  · Suggested mastery:{' '}
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {recommendedMastery}/5
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateMastery(exam.id, topic.id, recommendedMastery);
                      onClose();
                    }}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    Save Mastery ({recommendedMastery}/5)
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
