type AccountTableSkeletonProps = {
  columns?: number;
  rows?: number;
};

export function AccountTableSkeleton({ columns = 5, rows = 6 }: AccountTableSkeletonProps) {
  return (
    <div className="w-full animate-pulse overflow-hidden rounded-xl border bg-card">
      <div className="grid gap-4 border-b bg-muted/40 px-5 py-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }, (_, index) => <div key={index} className="h-3 rounded bg-muted-foreground/15" />)}
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }, (_, rowIndex) => (
          <div key={rowIndex} className="grid gap-4 px-5 py-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }, (_, columnIndex) => <div key={columnIndex} className={`h-4 rounded bg-muted-foreground/10 ${columnIndex === 0 ? "w-4/5" : "w-3/5"}`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
