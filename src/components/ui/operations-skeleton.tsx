export function OperationsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      aria-busy="true"
      className="space-y-5 py-6 motion-safe:animate-pulse"
    >
      <div className="h-8 w-48 rounded-md bg-muted" />
      <div className="h-11 rounded-md bg-muted" />
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="h-16 border-b border-border bg-muted/40" />
      ))}
    </div>
  );
}
