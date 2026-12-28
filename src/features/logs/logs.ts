export interface Log {
  id: string;
  domain: string;
  timestamp: number;
  outcome: 'continued' | 'abandoned';
  intention: string;
  durationMinutes?: number;
}

export function filterLogs(logs: Log[], start?: string, end?: string): Log[] {
  const from = start ? new Date(start + 'T00:00:00').getTime() : -Infinity;
  const to = end ? new Date(end + 'T00:00:00') : undefined;
  if (to) to.setDate(to.getDate() + 1);
  return logs.filter(log => log.timestamp >= from && log.timestamp < (to?.getTime() ?? Infinity));
}
