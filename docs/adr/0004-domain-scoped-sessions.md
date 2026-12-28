# ADR 0004: Use domain-scoped, wall-clock access sessions

- Status: Accepted
- Date: 2026-12-28

## Context

Different websites need different access durations, but opening multiple tabs must not grant extra browsing time. The user wants expiry to begin at intention submission and remain valid even if all tabs are closed temporarily.

## Decision

Use one persistent access session per monitored domain, with an absolute expiry timestamp calculated when a valid intention is submitted. All tabs on that domain share the session. Rule groups share configuration, not access. Prevent duplicate domains across rule groups.

Provide a per-rule expiry behavior: automatically interrupt open tabs, or enforce the expired state at the next monitored navigation.

## Alternatives considered

- Per-tab sessions: allow additional tabs to bypass the intended time limit.
- Group-wide sessions: would allow an intention for one site to unlock unrelated sites.
- Active-browsing timers or ending sessions on last-tab close: add complexity and conflict with the agreed wall-clock behavior.
- Overlapping rule groups with precedence: introduce ambiguity; rejecting duplicate domains is simpler.

## Consequences

- Session expiry is deterministic and independent of tab count.
- Time continues to elapse when the site is in the background or all tabs are closed.
- The implementation must restore and reconcile expiry state on startup and use browser scheduling plus navigation-time checks to enforce expiry.
- Browser scheduling may be delayed by suspension; expiry must still be enforced when the browser resumes.
