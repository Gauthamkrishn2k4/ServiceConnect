import { SkeletonBlock } from '@/components/ui/Feedback';

export default function ProviderDetailLoading() {
  return (
    <div aria-busy="true" aria-label="Loading provider" className="grid gap-8 lg:grid-cols-[1fr_420px]">
      <div className="space-y-6">
        <SkeletonBlock className="h-40" />
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
      </div>
      <SkeletonBlock className="h-[480px]" />
    </div>
  );
}
