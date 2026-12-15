'use client';

import { ErrorState } from '@/components/ui/Feedback';

export default function ProvidersError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorState title="We couldn't load providers" message={error.message || 'Please try again in a moment.'} onRetry={reset} />;
}
