import type { Log } from '../features/logs/logs';
import { validateRules, type Rule } from '../features/rules/rules';
import type { Session } from '../features/sessions/sessions';

export const stateStorageKey = 'intention-checkpoint-state';

export interface State {
  rules: Rule[];
  sessions: Session[];
  logs: Log[];
}

export const emptyState = (): State => ({ rules: [], sessions: [], logs: [] });

export function withRules(state: State, rules: Rule[]): State {
  const clean = validateRules(rules);
  const domains = new Set(clean.flatMap(rule => rule.domains));
  return { ...state, rules: clean, sessions: state.sessions.filter(session => domains.has(session.domain)) };
}
