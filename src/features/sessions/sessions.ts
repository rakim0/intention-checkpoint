import type { Rule } from '../rules/rules';

export interface Session {
  domain: string;
  startedAt: number;
  expiresAt: number;
  interruptOnExpiry: boolean;
}

export function activeSession(state: { sessions: Session[] }, domain: string, now = Date.now()) {
  return state.sessions.find(s => s.domain === domain && s.expiresAt > now);
}

export function startSession(rule: Rule, domain: string, now: number): Session {
  return { domain, startedAt: now, expiresAt: now + rule.durationMinutes * 60_000, interruptOnExpiry: rule.interruptOnExpiry };
}
