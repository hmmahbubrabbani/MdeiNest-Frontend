const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  PENDING_PAYMENT: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  CONFIRMED: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
  IN_PROGRESS: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
  COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  CANCELLED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  PAID: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  UNPAID: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  FAILED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  REFUNDED: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30",
  OPEN: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  RESOLVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
};

export function StatusBadge({ value }: { value: string }) {
  const label = value === "PENDING_PAYMENT" ? "Pending" : value.replace("_", " ");
  const style = STATUS_STYLES[value] ?? "bg-muted text-foreground border-border";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}