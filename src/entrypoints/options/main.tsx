import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { IntentionHistory } from '../../features/logs/IntentionHistory';
import { ThemePicker } from '../../features/themes/ThemePicker';
import { filterLogs } from '../../features/logs/logs';
import { validateRules, type Rule } from '../../features/rules/rules';
import { request } from '../../shared/protocol';
import type { Settings } from '../../shared/protocol';
import { settingsTabs } from '../../shared/settings-tabs';
import { stateStorageKey } from '../../shared/state';
import '../../shared/style.css';

type Draft = Omit<Rule, 'domains' | 'minWords' | 'durationMinutes'> & { domains: string; minWords: string; durationMinutes: string };
const toDraft = (rule: Rule): Draft => ({ ...rule, domains: rule.domains.join('\n'), minWords: String(rule.minWords), durationMinutes: String(rule.durationMinutes) });
const newDraft = (): Draft => ({ id: crypto.randomUUID(), name: '', domains: '', minWords: '5', durationMinutes: '5', interruptOnExpiry: true });
const toRule = (draft: Draft): Rule => ({ ...draft, domains: draft.domains.split(/\n/).map(v => v.trim()).filter(Boolean), minWords: Number(draft.minWords), durationMinutes: Number(draft.durationMinutes) });

function App() {
  const [activeTab, setActiveTab] = useState(() =>
    settingsTabs.find(([id]) => location.hash === '#' + id)?.[0] ?? 'rules');
  const [data, setData] = useState<Settings>();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const load = async () => {
    try {
      const result = await request<Settings>({ type: 'settings:get' });
      setData(result); setDrafts(result.rules.map(toDraft)); setDirty(false);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const refresh = () => { void request<Settings>({ type: 'settings:get' }).then(setData).catch(console.error); };
    const onStorageChange = (changes: Record<string, unknown>, area: string) => {
      if (area === 'local' && stateStorageKey in changes) refresh();
    };
    browser.storage.onChanged.addListener(onStorageChange);
    return () => browser.storage.onChanged.removeListener(onStorageChange);
  }, []);

  function change(id: string, patch: Partial<Draft>) {
    setDrafts(previous => previous.map(rule => rule.id === id ? { ...rule, ...patch } : rule));
    setDirty(true); setNotice(''); setError('');
  }
  function add() { setDrafts(previous => [...previous, newDraft()]); setDirty(true); setNotice(''); }
  function remove(id: string) { setDrafts(previous => previous.filter(rule => rule.id !== id)); setDirty(true); setNotice(''); setError(''); }

  async function save() {
    setError(''); setNotice(''); setBusy(true);
    try {
      const rules = validateRules(drafts.map(toRule));
      const result = await request<Settings>({ type: 'settings:save', rules });
      setDrafts(result.rules.map(toDraft)); setData(result); setDirty(false);
      setNotice("Settings saved. Existing sessions won't be affected. Changes apply to your next session. Removed domains are unrestricted immediately.");
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  async function exportLogs() {
    setError('');
    try {
      const result = await request<Settings>({ type: 'settings:get' });
      const logs = filterLogs(result.logs, start, end);
      const file = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), logs }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = 'intention-logs-' + new Date().toISOString().slice(0, 10) + '.json';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  async function clearLogs() {
    try { const result = await request<Settings>({ type: 'logs:clear' }); setData(result); setConfirmClear(false); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }

  const invalidDateRange = Boolean(start && end && start > end);

  return <main class="settings">
    <header class="brand"><span class="brand-mark" aria-hidden="true">II</span> Intention Checkpoint</header>
    <div class="settings-tabs" role="tablist" aria-label="Settings">
      {settingsTabs.map(([id, title], index) => <button key={id} type="button" class="quiet" role="tab"
        id={id + '-tab'} aria-controls={id + '-panel'} aria-selected={activeTab === id}
        tabIndex={activeTab === id ? 0 : -1} onClick={() => setActiveTab(id)}
        onKeyDown={event => {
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
        }}>{title}</button>)}
    </div>
    {error && <p class="error" role="alert">{error}</p>}
    <section id="rules-panel" role="tabpanel" aria-labelledby="rules-tab" hidden={activeTab !== 'rules'}>
      <div class="heading"><div><h1>Browsing rules</h1><p class="muted">Choose where you want to pause before browsing.</p></div>
        <button onClick={add} disabled={!data || busy}>+ Add group</button></div>
      {!data && <p class="muted">Loading settings…</p>}
      {data && drafts.length === 0 && <section class="panel empty"><h2>No rules yet</h2><p class="muted">Add a group to monitor websites like Reddit or YouTube.</p><button onClick={add}>Add your first group</button></section>}
      <div class="groups">
        {drafts.map((draft, index) => <section class="panel rule" key={draft.id}>
          <div class="heading"><h2>{draft.name.trim() || 'New group'}</h2><button class="quiet danger" disabled={busy} onClick={() => remove(draft.id)}>Remove</button></div>
          <label for={'name-' + index}>Group name</label>
          <input id={'name-' + index} value={draft.name} onInput={e => change(draft.id, { name: e.currentTarget.value })} placeholder="Social media" disabled={busy} />
          <label for={'domains-' + index}>Domains</label>
          <textarea id={'domains-' + index} value={draft.domains} rows={3} onInput={e => change(draft.id, { domains: e.currentTarget.value })} placeholder={'reddit.com\nx.com'} disabled={busy}/>
          <p class="hint">One domain per line. Subdomains are included automatically.</p>
          <div class="field-grid">
            <div><label for={'words-' + index}>Minimum words</label><input id={'words-' + index} type="number" min="1" step="1" value={draft.minWords} onInput={e => change(draft.id, { minWords: e.currentTarget.value })} disabled={busy}/></div>
            <div><label for={'duration-' + index}>Access duration (minutes)</label><input id={'duration-' + index} type="number" min="1" step="1" value={draft.durationMinutes} onInput={e => change(draft.id, { durationMinutes: e.currentTarget.value })} disabled={busy}/></div>
          </div>
          <fieldset><legend>When access expires</legend>
            <label class="radio"><input type="radio" name={'expiry-' + draft.id} checked={draft.interruptOnExpiry} onChange={() => change(draft.id, { interruptOnExpiry: true })} disabled={busy}/> Interrupt open tabs</label>
            <label class="radio"><input type="radio" name={'expiry-' + draft.id} checked={!draft.interruptOnExpiry} onChange={() => change(draft.id, { interruptOnExpiry: false })} disabled={busy}/> Prompt on the next visit</label>
          </fieldset>
        </section>)}
      </div>
      {notice && <div class="notice" role="status">{notice}</div>}
      {data && <div class="save-bar"><span class="hint">{dirty ? 'Unsaved changes' : 'All changes saved'}</span><button class="secondary" disabled={!dirty || busy} onClick={() => { setDrafts(data.rules.map(toDraft)); setDirty(false); setError(''); }}>Discard</button><button disabled={!dirty || busy} onClick={() => void save()}>Save changes</button></div>}
    </section>
    <section id="logs-panel" role="tabpanel" aria-labelledby="logs-tab" hidden={activeTab !== 'logs'} class="log-section">
      <h2>Intention logs</h2>
      <div class="panel">
        <div class="field-grid"><div><label for="start">From (optional)</label><input id="start" type="date" value={start} onInput={e => setStart(e.currentTarget.value)}/></div><div><label for="end">To (optional)</label><input id="end" type="date" value={end} onInput={e => setEnd(e.currentTarget.value)}/></div></div>
        {invalidDateRange && <p class="error">Start date must be before or on the end date.</p>}
        <div class="actions"><button class="secondary" disabled={!data || invalidDateRange} onClick={() => void exportLogs()}>Export JSON</button>
          <button class="quiet danger" disabled={!data?.logs.length} onClick={() => setConfirmClear(true)}>Clear all logs</button></div>
        {confirmClear && <div class="clear-confirm"><p><strong>Delete all intention logs?</strong> This cannot be undone.</p><div class="actions"><button class="secondary" onClick={() => setConfirmClear(false)}>Cancel</button><button class="danger-button" onClick={() => void clearLogs()}>Delete logs</button></div></div>}
        {data && !invalidDateRange && <IntentionHistory logs={filterLogs(data.logs, start, end)} />}
      </div>
    </section>
    <section id="appearance-panel" role="tabpanel" aria-labelledby="appearance-tab" hidden={activeTab !== 'appearance'}>
      <ThemePicker />
    </section>
  </main>;
}
render(<App />, document.getElementById('app')!);
