'use client';

import { ErrorState } from '@/components/ui/Feedback';

export default function ProviderDetailError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="We couldn't load this provider" message={error.message || 'Please try again.'} onRetry={reset} />;
}
