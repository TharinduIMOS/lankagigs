export function lkr(amount: number) {
  return "Rs. " + amount.toLocaleString("en-LK");
}

export function timeAgo(date: Date) {
  const s = Math.floor((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return date.toLocaleDateString("en-LK");
}

export function mediaUrl(key: string | null | undefined) {
  return key ? `/api/files/${key}` : null;
}
