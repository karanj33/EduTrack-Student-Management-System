/** Full-width loading indicator used while data is being fetched. */
const Spinner = ({ message = 'Loading…' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-navy-100 border-t-navy-700" />
    <p className="text-sm font-medium text-slate-500">{message}</p>
  </div>
);

export default Spinner;
