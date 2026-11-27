// "2026-11-30" or a full timestamp -> "Nov 30, 2026"
export function formatDate(value) {
  if (!value) return '';
  const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = plain
    ? new Date(Number(plain[1]), Number(plain[2]) - 1, Number(plain[3]))
    : new Date(value);
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

// A timestamp -> "Nov 30, 2026, 2:15 PM"
export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// plural(3, 'day') -> "3 days"
export function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function money(n) {
  return Number(n).toFixed(2);
}
