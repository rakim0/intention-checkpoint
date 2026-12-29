import type { Log } from './logs';
import './history.css';

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function IntentionHistory({ logs }: { logs: Log[] }) {
  const proceeded = logs.filter(log => log.outcome === 'continued');
  const wentBack = logs.length - proceeded.length;

  return <>
    <dl class="intention-metrics">
      <div><dt>Went back</dt><dd>{wentBack}</dd></div>
      <div><dt>Proceeded</dt><dd>{proceeded.length}</dd></div>
    </dl>
    {proceeded.length ? <ul class="intention-history" aria-label="Recorded intentions">
      {proceeded.reverse().map(log => {
        const date = new Date(log.timestamp);
        return <li key={log.id}>
          <div class="intention-metadata">
            <strong>{log.domain}</strong>
            <time dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
          </div>
          <p class="intention-text">{log.intention.trim() ? log.intention : <span class="muted">No intention entered</span>}</p>
        </li>;
      })}
    </ul> : <p class="muted intention-history">No submitted intentions in this date range.</p>}
  </>;
}
