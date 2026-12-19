const COLORS = {
  Published: 'bg-emerald-100 text-emerald-700',
  Draft: 'bg-amber-100 text-amber-700',
  Present: 'bg-emerald-100 text-emerald-700',
  Absent: 'bg-red-100 text-red-700',
  Late: 'bg-amber-100 text-amber-700',
  Leave: 'bg-sky-100 text-sky-700',
  Normal: 'bg-slate-100 text-slate-600',
  Important: 'bg-amber-100 text-amber-700',
  Urgent: 'bg-red-100 text-red-700',
  Active: 'bg-emerald-100 text-emerald-700',
  Archived: 'bg-slate-200 text-slate-600',
};

/** Small colored pill for statuses, priorities and attendance states. */
const Badge = ({ value }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
      COLORS[value] || 'bg-navy-50 text-navy-700'
    }`}
  >
    {value}
  </span>
);

export default Badge;
