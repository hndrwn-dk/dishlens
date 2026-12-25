import { TriangleAlert } from 'lucide-react';
import { Kitchen } from '@/lib/kitchen';

export default function LabelNote({ kitchen }: { kitchen: Kitchen }) {
  if (!kitchen.avoid.length && !kitchen.custom.length) return null;
  return (
    <p className="flex items-center gap-2 rounded-xl bg-sand px-3 py-2 text-sm font-medium text-sand-ink">
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      AI-made recipe. Check labels.
    </p>
  );
}
