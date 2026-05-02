import { motion } from 'framer-motion';

export function MetricCard({ icon: Icon, label, value, detail, tone = 'slate' }) {
  const toneMap = {
    slate: 'bg-slate-950 text-white',
    teal: 'bg-teal-600 text-white',
    amber: 'bg-amber-500 text-slate-950',
    rose: 'bg-rose-600 text-white'
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
          <p className="mt-1 text-sm text-slate-500">{detail}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${toneMap[tone]}`}>
          <Icon size={21} />
        </div>
      </div>
    </motion.div>
  );
}
