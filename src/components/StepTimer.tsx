import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Counts down for one step and starts by itself. Give it a new key for each step. */
export default function StepTimer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  const [running, setRunning] = useState(true);

  // Counts towards a moment on the clock, so it stays right when the phone sleeps.
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const tick = setInterval(() => {
      const now = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(now);
      if (!now) setRunning(false);
    }, 250);
    return () => clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the time left only matters when it starts
  }, [running]);

  const reset = () => {
    setRunning(false);
    setLeft(seconds);
  };

  return (
    <div className="panel flex flex-wrap items-center justify-between gap-3">
      <div>
        {left > 0 && <p role="timer" className="text-5xl font-bold tabular-nums">{clock(left)}</p>}
        <p role="status" className="text-4xl font-bold empty:hidden">{left === 0 && "Time's up"}</p>
      </div>
      <div className="flex gap-2">
        {left > 0 && (
          <button onClick={() => setRunning(!running)} aria-label={running ? 'Pause timer' : 'Start timer'} className="btn btn-soft min-h-13 min-w-13">
            {running ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
          </button>
        )}
        <button onClick={reset} aria-label="Reset timer" className="btn btn-soft min-h-13 min-w-13">
          <RotateCcw className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
