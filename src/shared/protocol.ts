import { browser } from 'wxt/browser';

import type { Rule } from '../features/rules/rules';
import type { Log } from '../features/logs/logs';
import type { Session } from '../features/sessions/sessions';

export type Request =
  | { type: 'settings:get' }
  | { type: 'settings:save'; rules: Rule[]; expectedRules: Rule[] }
  | { type: 'logs:clear' }
  | { type: 'checkpoint:get'; target: string }
  | { type: 'checkpoint:continue'; target: string; intention: string }
  | { type: 'checkpoint:abandon'; target: string; intention: string };

export type Settings = { rules: Rule[]; sessions: Session[]; logs: Log[] };
export type Checkpoint = { target: string; domain: string; rule: Rule } | { target: string; allowed: true };

export async function request<T>(message: Request): Promise<T> {
  const result = await browser.runtime.sendMessage(message);
  if (!result?.ok) throw new Error(result?.error ?? 'Extension did not respond.');
  return result.value as T;
}
