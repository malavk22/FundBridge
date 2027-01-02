const words = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

// "2 hours ago", from an ISO date
export function timeAgo(date: string, now = Date.now()) {
  const minutes = Math.floor((now - new Date(date).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return words.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return words.format(-hours, 'hour');
  return words.format(-Math.floor(hours / 24), 'day');
}
