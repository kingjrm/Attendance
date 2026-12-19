import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'PRESENT'
  | 'LATE'
  | 'ABSENT'
  | 'APPROVED'
  | 'PENDING'
  | 'REJECTED'
  | 'QR'
  | 'MANUAL'
  | 'SYSTEM';

const styles: Record<BadgeVariant, string> = {
  PRESENT: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  LATE: 'bg-amber-50 text-amber-700 ring-amber-200',
  ABSENT: 'bg-rose-50 text-rose-700 ring-rose-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  REJECTED: 'bg-rose-50 text-rose-700 ring-rose-200',
  QR: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  MANUAL: 'bg-slate-100 text-slate-700 ring-slate-200',
  SYSTEM: 'bg-purple-50 text-purple-700 ring-purple-200',
};

const dotColors: Partial<Record<BadgeVariant, string>> = {
  PRESENT: 'bg-emerald-500',
  LATE: 'bg-amber-500',
  ABSENT: 'bg-rose-500',
  APPROVED: 'bg-emerald-500',
  PENDING: 'bg-amber-500',
  REJECTED: 'bg-rose-500',
};

const labels: Record<BadgeVariant, string> = {
  PRESENT: 'Present',
  LATE: 'Late',
  ABSENT: 'Absent',
  APPROVED: 'Approved',
  PENDING: 'Pending',
  REJECTED: 'Rejected',
  QR: 'QR Scan',
  MANUAL: 'Manual',
  SYSTEM: 'Auto',
};

export function StatusBadge({ value }: { value: string }) {
  const key = (value?.toUpperCase() as BadgeVariant) || 'MANUAL';
  const style = styles[key] ?? 'bg-slate-100 text-slate-700 ring-slate-200';
  const dot = dotColors[key];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        style
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dot)} />}
      {labels[key] ?? value}
    </span>
  );
}
