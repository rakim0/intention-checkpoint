import { describe, expect, it } from 'vitest';
import { checkpointTarget, countWords } from '../features/checkpoint/intention';
import { filterLogs, type Log } from '../features/logs/logs';
import { matchRule, normalizeDomain, validateRules, type Rule } from '../features/rules/rules';
import { activeSession, startSession } from '../features/sessions/sessions';
import { emptyState, withRules, type State } from '../shared/state';
import { networkRules } from '../features/navigation/network';

const rule: Rule = { id: '1', name: 'Social', domains: ['reddit.com', 'x.com'], minWords: 5, durationMinutes: 5, interruptOnExpiry: true };
const state = (): State => ({ ...emptyState(), rules: [rule] });
describe('configuration', () => {
  it('normalizes case and trailing dot', () => expect(normalizeDomain(' Reddit.COM. ')).toBe('reddit.com'));
  it('rejects URLs, wildcards and invalid hostnames', () => {
    for (const domain of ['https://reddit.com', '*.reddit.com', 'reddit.com/r/a', 'reddit.com:443', 'foo..com', '-foo.com']) expect(() => normalizeDomain(domain)).toThrow();
  });
  it('matches paths and subdomains, but not lookalikes or non-web URLs', () => {
    expect(matchRule([rule], 'https://old.reddit.com/r/test?q=1#foo')?.domain).toBe('reddit.com');
    expect(matchRule([rule], 'https://reddit.com')?.domain).toBe('reddit.com');
    expect(matchRule([rule], 'https://notreddit.com')).toBeUndefined();
    expect(matchRule([rule], 'https://reddit.com.evil.test')).toBeUndefined();
    expect(matchRule([rule], 'ftp://reddit.com')).toBeUndefined();
  });
  it('rejects overlapping, duplicate and invalid numeric rules', () => {
    for (const domain of ['old.reddit.com', 'REDDIT.COM', 'reddit.com.']) {
      expect(() => validateRules([rule, { ...rule, id: '2', domains: [domain] }])).toThrow(/overlaps/);
    }
    expect(() => validateRules([{ ...rule, domains: ['reddit.com', 'old.reddit.com'] }])).toThrow(/overlaps/);
    expect(() => validateRules([{ ...rule, minWords: 0 }])).toThrow();
    expect(() => validateRules([{ ...rule, durationMinutes: 1.5 }])).toThrow();
  });
});
describe('sessions', () => {
  it('starts a wall-clock timer and expires exactly at boundary', () => {
    const s = state(); s.sessions = [startSession(rule, 'reddit.com', 100)];
    expect(activeSession(s, 'reddit.com', 300099)).toBeDefined();
    expect(activeSession(s, 'reddit.com', 300100)).toBeUndefined();
    expect(activeSession(s, 'x.com', 100)).toBeUndefined();
  });
  it('keeps sessions when a rule changes and removes them when domain is removed', () => {
    const s = state(); s.sessions = [startSession(rule, 'reddit.com', 100)];
    const changed = withRules(s, [{ ...rule, durationMinutes: 30, interruptOnExpiry: false }]);
    expect(changed.sessions).toEqual(s.sessions);
    expect(withRules(changed, [{ ...rule, domains: ['x.com'] }]).sessions).toEqual([]);
  });
  it('creates durable redirect rules and temporary grants only for active domains', () => {
    const s = state(); s.sessions = [startSession(rule, 'reddit.com', 100)];
    const network = networkRules(s, 'chrome-extension://test/checkpoint.html', 200);
    expect(network.redirects[0].condition.requestDomains).toEqual(['reddit.com', 'x.com']);
    expect(network.redirects[0].action.redirect.regexSubstitution).toBe('chrome-extension://test/checkpoint.html#\\1');
    expect(network.allows[0].condition.requestDomains).toEqual(['reddit.com']);
    expect(networkRules(s, 'chrome-extension://test/checkpoint.html', 300100).allows).toEqual([]);
  });
});
describe('checkpoint and logging', () => {
  it('counts words across spaces, newlines and tabs', () => {
    expect(countWords('  ')).toBe(0);
    expect(countWords(' one\n two\tthree  ')).toBe(3);
  });
  it('preserves nested URL query and fragment in checkpoint targets', () => {
    const url = 'https://reddit.com/r/test?q=a%20b&next=%2F#comment';
    expect(checkpointTarget('chrome-extension://test/checkpoint.html#' + url)).toBe(url);
    expect(checkpointTarget('chrome-extension://test/checkpoint.html#expiry:' + url)).toBe(url);
    expect(checkpointTarget('chrome-extension://test/checkpoint.html#javascript:alert(1)')).toBeUndefined();
  });
  it('filters logs by inclusive local date range', () => {
    const log = (timestamp: number): Log => ({ id: String(timestamp), timestamp, domain: 'x.com', outcome: 'abandoned', intention: 'hi' });
    const logs = ['2026-12-26T23:59:59', '2026-12-27T00:00:00', '2026-12-27T23:59:59', '2026-12-28T00:00:00'].map(date => log(new Date(date).getTime()));
    expect(filterLogs(logs, '2026-12-27', '2026-12-27')).toEqual(logs.slice(1, 3));
    expect(filterLogs(logs)).toEqual(logs);
  });
});
