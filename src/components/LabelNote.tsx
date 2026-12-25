import { TriangleAlert } from 'lucide-react';
import { Kitchen } from '@/lib/kitchen';

export default function LabelNote({ kitchen }: { kitchen: Kitchen }) {
  if (!kitchen.avoid.length && !kitchen.custom.length) return null;
  return (
    <p className="flex items-center gap-2 text-sm text-orange-900 bg-orange-50 rounded-lg p-2">
      <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden />
      AI-made recipe. Check labels.
    </p>
  );
}
