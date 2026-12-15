import { SkeletonBlock } from '@/components/ui/Feedback';

export default function ProvidersLoading() {
  return (
    <div aria-busy="true" aria-label="Loading providers">
      <SkeletonBlock className="mb-2 h-8 w-64" />
      <SkeletonBlock className="mb-8 h-4 w-80" />
      <SkeletonBlock className="mb-8 h-36 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}
