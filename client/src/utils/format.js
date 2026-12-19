/** Formats an ISO date as "19 Dec 2026". */
export const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

/** Returns today's date as YYYY-MM-DD (for date inputs). */
export const todayInputValue = () => new Date().toISOString().slice(0, 10);

/** Initials for avatar circles, e.g. "Aarav Sharma" -> "AS". */
export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';
