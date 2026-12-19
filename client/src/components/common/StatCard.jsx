/** Dashboard statistic card with an icon, label and big value. */
const StatCard = ({ label, value, icon, accent = 'bg-navy-700' }) => (
  <div className="card flex items-center gap-4 p-5">
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl text-white ${accent}`}>
      {icon}
    </div>
    <div className="min-w-0">
      <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-2xl font-extrabold text-navy-900">{value}</p>
    </div>
  </div>
);

export default StatCard;
