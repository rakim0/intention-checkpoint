import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { countWords } from '../features/checkpoint/intention';
import type { Log } from '../features/logs/logs';
import { matchRule } from '../features/rules/rules';
import { activeSession, startSession } from '../features/sessions/sessions';
import { emptyState, withRules, stateStorageKey as KEY, type State } from '../shared/state';
import type { Request, Checkpoint } from '../shared/protocol';
import { networkRules } from '../features/navigation/network';

const ALARM = 'session-expiry';

export default defineBackground(() => {
  const checkpointUrl = browser.runtime.getURL('/checkpoint.html');
  const settingsUrl = browser.runtime.getURL('/options.html');
  let state: State = emptyState();
  let ready = false;
  let queue: Promise<unknown> = Promise.resolve();
  // Only used to recover fragments on intercepted network navigations.
  const pending = new Map<number, string>();

  const serialize = <T,>(work: () => Promise<T>): Promise<T> => {
    const result = queue.then(work, work);
    queue = result.catch(error => console.error('Intention Checkpoint:', error));
    return result;
  };

  const persist = async () => { await browser.storage.local.set({ [KEY]: state }); };

  async function syncNetwork() {
    const { redirects, allows } = networkRules(state, checkpointUrl, Date.now());
    const dnr = browser.declarativeNetRequest;
    const oldAllows = await dnr.getSessionRules();
    const oldRedirects = await dnr.getDynamicRules();
    // Revoke expired grants before changing redirects, then restore current grants.
    await dnr.updateSessionRules({ removeRuleIds: oldAllows.map(r => r.id), addRules: allows });
    await dnr.updateDynamicRules({ removeRuleIds: oldRedirects.map(r => r.id), addRules: redirects });
    await browser.alarms.clear(ALARM);
    const next = Math.min(...state.sessions.map(session => session.expiresAt));
    if (Number.isFinite(next)) await browser.alarms.create(ALARM, { when: Math.max(Date.now() + 1, next) });
  }

  const setCheckpoint = async (tabId: number, url: string, expiry = false) => {
    try { await browser.tabs.update(tabId, { url: checkpointUrl + '#' + (expiry ? 'expiry:' : '') + url }); }
    catch { /* tab may have closed */ }
  };

  async function reconcile(force = false) {
    const now = Date.now();
    const expired = state.sessions.filter(session => session.expiresAt <= now);
    if (!expired.length && !force) return;
    const previous = state;
    state = { ...state, sessions: state.sessions.filter(session => session.expiresAt > now) };
    try {
      await syncNetwork();
      if (expired.length || force) await persist();
    } catch (error) {
      state = previous;
      throw error;
    }
    if (expired.some(session => session.interruptOnExpiry)) {
      const domains = new Set(expired.filter(session => session.interruptOnExpiry).map(session => session.domain));
      for (const tab of await browser.tabs.query({})) {
        const url = tab.pendingUrl || tab.url;
        const match = url && matchRule(state.rules, url);
        if (tab.id != null && url && match && domains.has(match.domain) && !activeSession(state, match.domain)) {
          await setCheckpoint(tab.id, url, true);
        }
      }
    }
  }

  async function initialize() {
    if (ready) return;
    const saved = (await browser.storage.local.get(KEY))[KEY] as State | undefined;
    state = saved ?? emptyState();
    await reconcile(true);
    ready = true;
  }

  function safeTarget(raw: string, tabId?: number): string {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid destination.');
    const original = tabId != null ? pending.get(tabId) : undefined;
    if (original) {
      const candidate = new URL(original);
      const base = (url: URL) => { const copy = new URL(url.href); copy.hash = ''; return copy.href; };
      if (!parsed.hash && base(parsed) === base(candidate)) return candidate.href;
    }
    return parsed.href;
  }

  async function leaveCheckpoint(tabId: number, url: string) {
    if (new URL(url).hash.startsWith('#expiry:')) {
      await browser.tabs.update(tabId, { url: 'about:blank' });
      return;
    }

    try {
      await browser.tabs.goBack(tabId);
    } catch {
      // Chrome can reject Back when the checkpoint replaced a new tab.
      await browser.tabs.update(tabId, { url: 'about:blank' });
      return;
    }

    // Keep the fallback in the worker so it survives a Back navigation
    // that redirects straight back to this checkpoint.
    setTimeout(() => {
      void browser.tabs.get(tabId).then(tab => {
        if (tab.url === url && (!tab.pendingUrl || tab.pendingUrl === url)) {
          return browser.tabs.update(tabId, { url: 'about:blank' });
        }
      }).catch(() => { /* tab may have closed */ });
    }, 750);
  }

  async function dispatch(message: Request, sender: { url?: string; tab?: { id?: number } }) {
    await initialize();
    await reconcile();
    if (message.type === 'settings:get' || message.type === 'settings:save' || message.type === 'logs:clear') {
      if (!sender.url?.startsWith(settingsUrl)) throw new Error('Settings page required.');
      if (message.type === 'settings:save') {
        // A second Settings tab may have saved while this editor was open.
        if (JSON.stringify(message.expectedRules) !== JSON.stringify(state.rules)) {
          throw new Error('Rules changed in another tab. Reopen the editor to use the latest settings.');
        }
        const previous = state;
        state = withRules(state, message.rules);
        try { await syncNetwork(); await persist(); }
        catch (error) {
          state = previous;
          await syncNetwork().catch(console.error);
          throw error;
        }
      }
      if (message.type === 'logs:clear') {
        const previous = state;
        state = { ...state, logs: [] };
        try { await persist(); } catch (error) { state = previous; throw error; }
      }
      return state;
    }
    if (!sender.url?.startsWith(checkpointUrl)) throw new Error('Checkpoint page required.');
    const target = safeTarget(message.target, sender.tab?.id);
    const match = matchRule(state.rules, target);
    const allowed = !match || Boolean(activeSession(state, match.domain));
    if (message.type === 'checkpoint:get') {
      return (allowed ? { target, allowed: true } : { target, ...match! }) satisfies Checkpoint;
    }
    if (message.type === 'checkpoint:abandon') {
      if (match) {
        const log: Log = { id: crypto.randomUUID(), timestamp: Date.now(), domain: match.domain, outcome: 'abandoned', intention: message.intention };
        const previous = state;
        state = { ...state, logs: [...state.logs, log] };
        try { await persist(); } catch (error) { state = previous; throw error; }
      }
      if (sender.tab?.id == null) throw new Error('Checkpoint tab unavailable.');
      await leaveCheckpoint(sender.tab.id, sender.url);
      return { target };
    }
    if (allowed) return { target };
    if (!match || message.type !== 'checkpoint:continue') throw new Error('Invalid action.');
    if (countWords(message.intention) < match.rule.minWords) throw new Error('Please enter at least ' + match.rule.minWords + ' words.');
    const now = Date.now();
    const session = startSession(match.rule, match.domain, now);
    const log: Log = { id: crypto.randomUUID(), timestamp: now, domain: match.domain, outcome: 'continued', intention: message.intention.trim(), durationMinutes: match.rule.durationMinutes };
    const previous = state;
    state = { ...state, sessions: [...state.sessions.filter(s => s.domain !== session.domain), session], logs: [...state.logs, log] };
    try { await syncNetwork(); await persist(); }
    catch (error) {
      state = previous;
      await syncNetwork().catch(console.error);
      throw error;
    }
    return { target };
  }

  browser.runtime.onMessage.addListener((message, sender, respond) => {
    if (!message || typeof message.type !== 'string') return false;
    void serialize(() => dispatch(message as Request, sender)).then(
      value => respond({ ok: true, value }),
      error => respond({ ok: false, error: error instanceof Error ? error.message : String(error) }),
    );
    return true;
  });

  browser.runtime.onInstalled.addListener(() => { void serialize(initialize); });
  browser.runtime.onStartup.addListener(() => { void serialize(initialize); });
  browser.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === ALARM) void serialize(async () => { await initialize(); await reconcile(); });
  });
  browser.tabs.onRemoved.addListener(id => { pending.delete(id); });
  browser.tabs.onActivated.addListener(() => { void serialize(async () => { await initialize(); await reconcile(); }); });

  browser.webNavigation.onBeforeNavigate.addListener(details => {
    if (details.frameId !== 0 || !/^https?:/.test(details.url)) return;
    // In-memory only, and never part of the exported activity logs.
    if (ready && matchRule(state.rules, details.url)) pending.set(details.tabId, details.url);
    else pending.delete(details.tabId);
    void serialize(async () => {
      await initialize();
      if (matchRule(state.rules, details.url)) pending.set(details.tabId, details.url);
      await reconcile();
    });
  });

  // Back/forward cache restores, SPA navigation and delayed alarms can skip a
  // fresh network request. Recheck actual committed navigation as a fallback.
  const checkCommitted = (details: { frameId: number; tabId: number; url: string }) => {
    if (details.frameId !== 0 || !/^https?:/.test(details.url)) return;
    void serialize(async () => {
      await initialize();
      await reconcile();
      const match = matchRule(state.rules, details.url);
      if (!match || activeSession(state, match.domain)) return;
      const tab = await browser.tabs.get(details.tabId).catch(() => undefined);
      if (tab?.url === details.url && !tab.pendingUrl) await setCheckpoint(details.tabId, details.url);
    });
  };
  browser.webNavigation.onCommitted.addListener(checkCommitted);
  browser.webNavigation.onHistoryStateUpdated.addListener(checkCommitted);
  browser.webNavigation.onReferenceFragmentUpdated.addListener(checkCommitted);

  void serialize(initialize);
});
