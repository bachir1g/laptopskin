"use client";

export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-semibold">Une erreur est survenue</p>
      <p className="text-sm text-muted">حدث خطأ غير متوقع. يمكنك إعادة المحاولة.</p>
      <button type="button" onClick={reset} className="mt-1 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
        Réessayer / إعادة المحاولة
      </button>
    </div>
  );
}
