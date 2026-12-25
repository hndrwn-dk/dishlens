import { CircleAlert } from 'lucide-react';

export const LIMIT_REACHED =
  'Lots of people are cooking right now. Try again in a minute, or tomorrow if it keeps happening.';

interface ErrorNoteProps {
  message: string;
  onRetry?: () => void; // leave out when trying the same again can't help
}

export default function ErrorNote({ message, onRetry }: ErrorNoteProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-alert p-3 text-left text-alert-ink">
      <CircleAlert className="size-5 shrink-0" aria-hidden />
      <p className="min-w-40 flex-1 wrap-anywhere">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn border border-alert-ink bg-white">
          Try again
        </button>
      )}
    </div>
  );
}
