'use client';

export function PageLoader() {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-background"
      role="status"
      aria-label="Loading"
    >
      <div className="flex flex-col items-center gap-4">
        {/* ASC monogram placeholder — replaced by actual logo asset */}
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
          <span className="text-xl font-bold text-primary-foreground">ASC</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
        </div>
        <p className="text-sm text-muted-foreground">Loading Arjuna Sports Club</p>
      </div>
    </div>
  );
}
