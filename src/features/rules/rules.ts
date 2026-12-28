export interface Rule {
  id: string;
  name: string;
  domains: string[];
  minWords: number;
  durationMinutes: number;
  interruptOnExpiry: boolean;
}

export function normalizeDomain(input: string): string {
  const value = input.trim().toLowerCase().replace(/\.$/, '');
  if (!value || /[/:?#@*\s]/.test(value)) throw new Error('Enter a domain without a protocol, path, port or wildcard.');
  let host: string;
  try { host = new URL('https://' + value).hostname; } catch { throw new Error('Invalid domain: ' + input); }
  if (!host.includes('.') || host.length > 253 || !host.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
    throw new Error('Invalid domain: ' + input);
  }
  return host;
}

export const matchesDomain = (host: string, domain: string) => host === domain || host.endsWith('.' + domain);

export function validateRules(rules: Rule[]): Rule[] {
  const seen: { domain: string; name: string }[] = [];
  const ids = new Set<string>();
  return rules.map(rule => {
    if (!rule.id || ids.has(rule.id)) throw new Error('Each rule needs a unique ID.');
    ids.add(rule.id);
    const name = rule.name.trim();
    if (!name) throw new Error('Enter a group name.');
    if (!Number.isSafeInteger(rule.minWords) || rule.minWords < 1) throw new Error('Minimum words must be a positive whole number.');
    if (!Number.isSafeInteger(rule.durationMinutes) || rule.durationMinutes < 1 || rule.durationMinutes > 525600) throw new Error('Access duration must be between 1 and 525,600 minutes.');
    if (!rule.domains.length) throw new Error('Enter at least one domain.');
    const domains = rule.domains.map(normalizeDomain);
    for (const domain of domains) {
      const conflict = seen.find(other => matchesDomain(domain, other.domain) || matchesDomain(other.domain, domain));
      if (conflict) throw new Error(domain + ' overlaps with ' + conflict.domain + ' in "' + conflict.name + '".');
      seen.push({ domain, name });
    }
    return { ...rule, name, domains, interruptOnExpiry: Boolean(rule.interruptOnExpiry) };
  });
}

export function matchRule(rules: Rule[], url: string) {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return undefined;
    const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    for (const rule of rules) {
      const domain = rule.domains.find(domain => matchesDomain(host, domain));
      if (domain) return { rule, domain };
    }
  } catch { /* invalid or non-web URL */ }
  return undefined;
}
