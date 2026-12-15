import { SkeletonBlock } from '@/components/ui/Feedback';

export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <SkeletonBlock className="mb-6 h-8 w-56" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-24" />
        ))}
      </div>
      <SkeletonBlock className="h-64" />
    </div>
  );
}
