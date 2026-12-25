export const LIMIT_REACHED =
  'Lots of people are cooking right now. Try again in a minute, or tomorrow if it keeps happening.';

interface ErrorNoteProps {
  message: string;
  onRetry?: () => void; // leave out when trying the same again can't help
}

export default function ErrorNote({ message, onRetry }: ErrorNoteProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="min-h-11 px-4 bg-white border border-red-300 rounded-lg font-medium hover:bg-red-100">
          Try again
        </button>
      )}
    </div>
  );
}
