import type { Log } from './logs';
import './history.css';

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function IntentionHistory({ logs }: { logs: Log[] }) {
  if (!logs.length) return <p class="muted intention-history">No intentions in this date range.</p>;

  return <ul class="intention-history" aria-label="Recorded intentions">
    {logs.slice().reverse().map(log => {
      const date = new Date(log.timestamp);
      return <li key={log.id}>
        <div class="intention-metadata">
          <strong>{log.domain}</strong>
          <span>{log.outcome === 'continued' ? 'Continued' : 'Abandoned'}</span>
          <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
        </div>
        <p class="intention-text">{log.intention.trim() ? log.intention : <span class="muted">No intention entered</span>}</p>
      </li>;
    })}
  </ul>;
}
