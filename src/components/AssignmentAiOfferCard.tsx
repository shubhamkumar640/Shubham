import { BookOpen, Layers, ListChecks, X } from 'lucide-react';
import type { AssignmentItem, HomeworkAssistantMode } from '../types';
import { formatShortDate } from '../utils/dateUtils';

interface AssignmentAiOfferCardProps {
  assignment: AssignmentItem;
  onChooseOption: (
    assignment: AssignmentItem,
    mode: HomeworkAssistantMode
  ) => void;
  onDismiss: () => void;
}

export function AssignmentAiOfferCard({
  assignment,
  onChooseOption,
  onDismiss,
}: AssignmentAiOfferCardProps) {
  return (
    <div
      role="region"
      aria-label="AI homework assistance options"
      className="rounded-xl border border-blue-200 bg-blue-50/60 p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-blue-800">
            Homework Added · {assignment.courseCode} · Due{' '}
            {formatShortDate(assignment.dueDate)}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            How would you like AI help with “{assignment.title}”?
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss AI homework offer"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-blue-100 hover:text-slate-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChooseOption(assignment, 'explain-concepts')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-800 whitespace-nowrap shrink-0"
        >
          <Layers className="h-3.5 w-3.5 text-blue-700" />
          <span>Explain Concepts</span>
        </button>

        <button
          type="button"
          onClick={() => onChooseOption(assignment, 'practice-problems')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-800 whitespace-nowrap shrink-0"
        >
          <ListChecks className="h-3.5 w-3.5 text-blue-700" />
          <span>Practice Problems</span>
        </button>

        <button
          type="button"
          onClick={() => onChooseOption(assignment, 'step-by-step')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Guide Step-by-Step</span>
        </button>
      </div>
    </div>
  );
}
