export function Stars({ value, count }: { value: number; count?: number }) {
  if (count === 0) return <span className="text-xs text-stone-500">New</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <span className="text-accent-500">★</span>
      <span className="font-semibold">{value.toFixed(1)}</span>
      {count !== undefined && <span className="text-stone-500">({count})</span>}
    </span>
  );
}
