interface ErrorNoteProps {
  message: string;
  onRetry: () => void;
}

export default function ErrorNote({ message, onRetry }: ErrorNoteProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 bg-red-50 border border-red-200 text-red-800 rounded-xl p-4">
      <p>{message}</p>
      <button type="button" onClick={onRetry} className="min-h-11 px-4 bg-white border border-red-300 rounded-lg font-medium hover:bg-red-100">
        Try again
      </button>
    </div>
  );
}
