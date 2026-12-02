const STYLES: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  IN_PROGRESS: "bg-blue-50 text-blue-700",
  DELIVERED: "bg-violet-50 text-violet-700",
  COMPLETED: "bg-brand-50 text-brand-700",
  CANCELLED: "bg-stone-100 text-stone-600",
  DISPUTED: "bg-red-50 text-red-700",
  ACTIVE: "bg-brand-50 text-brand-700",
  PAUSED: "bg-stone-100 text-stone-600",
  REJECTED: "bg-red-50 text-red-700",
  UNPAID: "bg-amber-50 text-amber-700",
  PENDING_VERIFICATION: "bg-amber-50 text-amber-700",
  PAID: "bg-brand-50 text-brand-700",
  REFUNDED: "bg-stone-100 text-stone-600",
  REQUESTED: "bg-amber-50 text-amber-700",
  VERIFIED: "bg-brand-50 text-brand-700",
  NONE: "bg-stone-100 text-stone-600",
  SUSPENDED: "bg-amber-50 text-amber-700",
  BANNED: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${STYLES[status] ?? "bg-stone-100 text-stone-700"}`}>{status.replace(/_/g, " ").toLowerCase()}</span>;
}
