import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { IntentionHistory } from '../../features/logs/IntentionHistory';
import { ThemePicker } from '../../features/themes/ThemePicker';
import { filterLogs } from '../../features/logs/logs';
import { RulesSettings } from '../../features/rules/RulesSettings';
import { request } from '../../shared/protocol';
import type { Settings } from '../../shared/protocol';
import { settingsTabs } from '../../shared/settings-tabs';
import { stateStorageKey } from '../../shared/state';
import '../../shared/style.css';
import './options.css';

function App() {
  const [activeTab, setActiveTab] = useState(
    () => settingsTabs.find(([id]) => location.hash === '#' + id)?.[0] ?? 'rules',
  );
  const [data, setData] = useState<Settings>();
  const [error, setError] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    void request<Settings>({ type: 'settings:get' })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, []);
  useEffect(() => {
    const refresh = () => {
      void request<Settings>({ type: 'settings:get' }).then(setData).catch(console.error);
    };
    const onStorageChange = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local' && stateStorageKey in changes) refresh();
    };
    browser.storage.onChanged.addListener(onStorageChange);
    return () => browser.storage.onChanged.removeListener(onStorageChange);
  }, []);

  async function exportLogs() {
    setError('');
    try {
      const result = await request<Settings>({ type: 'settings:get' });
      const logs = filterLogs(result.logs, start, end);
      const file = new Blob(
        [JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), logs }, null, 2)],
        { type: 'application/json' },
      );
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'intention-logs-' + new Date().toISOString().slice(0, 10) + '.json';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function clearLogs() {
    try {
      const result = await request<Settings>({ type: 'logs:clear' });
      setData(result);
      setConfirmClear(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  const invalidDateRange = Boolean(start && end && start > end);
  return (
    <main class="settings">
      <header class="settings-header">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            Ⅱ
          </span>{' '}
          Intention Checkpoint
        </div>
        <nav class="settings-tabs" role="tablist" aria-label="Settings">
          {settingsTabs.map(([id, , title], index) => (
            <button
              key={id}
              type="button"
              class="quiet"
              role="tab"
              id={id + '-tab'}
              aria-controls={id + '-panel'}
              aria-selected={activeTab === id}
              tabIndex={activeTab === id ? 0 : -1}
              onClick={() => setActiveTab(id)}
              onKeyDown={(event) => {
                const last = settingsTabs.length - 1;
                const next = {
                  ArrowLeft: (index + last) % settingsTabs.length,
                  ArrowRight: (index + 1) % settingsTabs.length,
                  Home: 0,
                  End: last,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                const [nextId] = settingsTabs[next];
                setActiveTab(nextId);
                document.getElementById(nextId + '-tab')?.focus();
              }}
            >
              {title}
            </button>
          ))}
        </nav>
      </header>
      {error && (
        <p class="error" role="alert">
          {error}
        </p>
      )}
      <section
        id="rules-panel"
        class="settings-panel rules-panel"
        role="tabpanel"
        aria-labelledby="rules-tab"
        hidden={activeTab !== 'rules'}
      >
        {data ? (
          <RulesSettings rules={data.rules} onSaved={setData} />
        ) : (
          <p class="muted">Loading settings…</p>
        )}
      </section>
      <section
        id="logs-panel"
        role="tabpanel"
        aria-labelledby="logs-tab"
        hidden={activeTab !== 'logs'}
        class="settings-panel log-section"
      >
        <h2>Intention logs</h2>
        <div class="panel">
          <div class="field-grid">
            <div>
              <label for="start">From (optional)</label>
              <input id="start" type="date" value={start} onInput={(e) => setStart(e.currentTarget.value)} />
            </div>
            <div>
              <label for="end">To (optional)</label>
              <input id="end" type="date" value={end} onInput={(e) => setEnd(e.currentTarget.value)} />
            </div>
          </div>
          {invalidDateRange && <p class="error">Start date must be before or on the end date.</p>}
          <div class="actions">
            <button class="secondary" disabled={!data || invalidDateRange} onClick={() => void exportLogs()}>
              Export JSON
            </button>
            <button class="quiet danger" disabled={!data?.logs.length} onClick={() => setConfirmClear(true)}>
              Clear all logs
            </button>
          </div>
          {confirmClear && (
            <div class="clear-confirm">
              <p>
                <strong>Delete all intention logs?</strong> This cannot be undone.
              </p>
              <div class="actions">
                <button class="secondary" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
                <button class="danger-button" onClick={() => void clearLogs()}>
                  Delete logs
                </button>
              </div>
            </div>
          )}
          {data && !invalidDateRange && <IntentionHistory logs={filterLogs(data.logs, start, end)} />}
        </div>
      </section>
      <section
        id="appearance-panel"
        role="tabpanel"
        aria-labelledby="appearance-tab"
        hidden={activeTab !== 'appearance'}
        class="settings-panel"
      >
        <ThemePicker />
      </section>
    </main>
  );
}
render(<App />, document.getElementById('app')!);
