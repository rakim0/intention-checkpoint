import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { checkpointTarget, countWords } from '../../features/checkpoint/intention';
import { request } from '../../shared/protocol';
import type { Checkpoint } from '../../shared/protocol';
import '../../shared/style.css';

function App() {
  const [info, setInfo] = useState<Checkpoint>();
  const [intention, setIntention] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const target = checkpointTarget(location.href);
  const abandoning = useRef(false);

  useEffect(() => {
    if (!target) { setError('No valid destination was provided.'); return; }
    let disposed = false;
    const refresh = () => {
      void request<Checkpoint>({ type: 'checkpoint:get', target }).then(value => {
        if (disposed || abandoning.current) return;
        if ('allowed' in value) location.replace(value.target);
        else setInfo(value);
      }).catch(error => { if (!disposed) setError(error.message); });
    };
    refresh();
    browser.storage.onChanged.addListener(refresh);
    return () => { disposed = true; browser.storage.onChanged.removeListener(refresh); };
  }, [target]);

  const act = async (abandon: boolean) => {
    if (!target || busy) return;
    abandoning.current = abandon;
    setBusy(true);
    setError('');
    try {
      const result = await request<{ target: string }>({ type: abandon ? 'checkpoint:abandon' : 'checkpoint:continue', target, intention });
      if (abandon) {
        // A browser Back action after an expiry redirect could immediately
        // re-open the blocked site. An ordinary checkpoint can go back safely
        // when there is history; otherwise leave for a fresh tab page.
        const tab = await browser.tabs.getCurrent();
        if (!location.hash.startsWith('#expiry:') && history.length > 1) history.back();
        else if (tab?.id != null) await browser.tabs.update(tab.id, { url: 'chrome://newtab/' });
        else window.close();
      } else location.replace(result.target);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      abandoning.current = false;
      setBusy(false);
    }
  };

  const rule = info && 'rule' in info ? info.rule : undefined;
  const domain = info && 'domain' in info ? info.domain : undefined;
  const count = countWords(intention);
  return <main class="checkpoint">
    <header class="brand"><span class="brand-mark" aria-hidden="true">II</span> <span>Intention Checkpoint</span></header>
    <section class="checkpoint-content">
      {rule ? <>
        <div class="site-label">{domain}</div>
        <h1>Why are you here?</h1>
        <p class="muted">You have {rule.durationMinutes} minute{rule.durationMinutes === 1 ? '' : 's'} once you continue.</p>
        <form onSubmit={event => { event.preventDefault(); void act(false); }}>
          <label for="intention">Your intention</label>
          <textarea id="intention" autoFocus rows={4} placeholder="I'm opening this because…" value={intention}
            onInput={event => setIntention(event.currentTarget.value)} disabled={busy} />
          <div class="word-count" aria-live="polite">{count} / {rule.minWords} words</div>
          {error && <p class="error" role="alert">{error}</p>}
          <div class="actions"><button type="button" class="secondary" disabled={busy} onClick={() => void act(true)}>Go back</button>
            <button type="submit" disabled={busy || count < rule.minWords}>Continue</button></div>
        </form>
      </> : <><h1>{error ? 'Something went wrong' : 'Take a moment'}</h1>
        <p class={error ? 'error' : 'muted'}>{error || 'Loading your checkpoint…'}</p>
        {error && <button onClick={() => location.reload()}>Try again</button>}</>}
    </section>
  </main>;
}
render(<App />, document.getElementById('app')!);
