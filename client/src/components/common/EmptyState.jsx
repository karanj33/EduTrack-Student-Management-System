/** Friendly empty state shown when a list has no data. */
const EmptyState = ({ title = 'Nothing here yet', message = 'There is no data to display.', action }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-xl text-navy-700">◎</div>
    <h3 className="text-base font-semibold text-slate-800">{title}</h3>
    <p className="max-w-sm text-sm text-slate-500">{message}</p>
    {action}
  </div>
);

export default EmptyState;
