import type { State } from '../../shared/state';
import { activeSession } from '../sessions/sessions';

// Dynamic redirects survive service worker/browser restarts. Session rules
// temporarily allow a domain and are automatically cleared on browser restart.
export function networkRules(state: State, checkpointUrl: string, now: number) {
  const domains = state.rules.flatMap(rule => rule.domains);
  const redirects = domains.length ? [{
    id: 1,
    priority: 1,
    action: { type: 'redirect' as const, redirect: { regexSubstitution: checkpointUrl + '#\\1' } },
    condition: { requestDomains: domains, regexFilter: '^(https?://.*)$', resourceTypes: ['main_frame' as const] },
  }] : [];
  const allowed = domains.filter(domain => activeSession(state, domain, now));
  const allows = allowed.length ? [{
    id: 1, priority: 2,
    action: { type: 'allow' as const },
    condition: { requestDomains: allowed, resourceTypes: ['main_frame' as const] },
  }] : [];
  return { redirects, allows };
}
