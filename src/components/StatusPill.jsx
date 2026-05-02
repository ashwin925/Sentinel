import clsx from 'clsx';

const tones = {
  Healthy: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Operational: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Reorder: 'bg-amber-50 text-amber-700 ring-amber-200',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  Delayed: 'bg-rose-50 text-rose-700 ring-rose-200',
  Critical: 'bg-rose-50 text-rose-700 ring-rose-200',
  'At Risk': 'bg-rose-50 text-rose-700 ring-rose-200',
  Partial: 'bg-amber-50 text-amber-700 ring-amber-200',
  Allocated: 'bg-sky-50 text-sky-700 ring-sky-200',
  Delivered: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'In Transit': 'bg-sky-50 text-sky-700 ring-sky-200',
  Scheduled: 'bg-slate-100 text-slate-700 ring-slate-200',
  Watch: 'bg-sky-50 text-sky-700 ring-sky-200',
  Paused: 'bg-slate-100 text-slate-700 ring-slate-200',
  Low: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  High: 'bg-orange-50 text-orange-700 ring-orange-200'
};

export function StatusPill({ value }) {
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset', tones[value] || 'bg-slate-100 text-slate-700 ring-slate-200')}>
      {value}
    </span>
  );
}
