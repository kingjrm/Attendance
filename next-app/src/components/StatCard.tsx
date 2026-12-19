import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Accent = 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';

const accentStyles: Record<Accent, { bg: string; icon: string }> = {
  indigo: { bg: 'bg-indigo-50 ring-indigo-100', icon: 'text-indigo-600' },
  emerald: { bg: 'bg-emerald-50 ring-emerald-100', icon: 'text-emerald-600' },
  amber: { bg: 'bg-amber-50 ring-amber-100', icon: 'text-amber-600' },
  rose: { bg: 'bg-rose-50 ring-rose-100', icon: 'text-rose-600' },
  slate: { bg: 'bg-slate-100 ring-slate-200', icon: 'text-slate-600' },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'indigo',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  accent?: Accent;
}) {
  const style = accentStyles[accent];

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:border-slate-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-105',
            style.bg
          )}
        >
          <Icon className={cn('h-5 w-5', style.icon)} />
        </div>
      </div>
    </div>
  );
}
