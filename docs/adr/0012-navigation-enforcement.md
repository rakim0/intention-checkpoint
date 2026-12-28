# ADR 0012: Enforce navigation with declarative rules and session grants

- Status: Proposed (implementation built; pending browser verification and review)
- Date: 2026-12-28

## Context

Manifest V3 service workers can be suspended. The extension needs to prevent monitored main-frame requests before site content appears and expire grants without requiring a refresh.

## Decision

Use a dynamic declarativeNetRequest redirect rule for all configured domains and a higher-priority session allow rule for domains with valid persisted sessions. Reconstruct grants on service worker startup, schedule expiry through browser alarms, and reconcile on navigation and tab activation. Use webNavigation commit events as a fallback for navigations that do not issue fresh network requests.

Use extension-local storage as the source of truth for the absolute expiry timestamp and original expiry behavior. Serialize background operations so concurrent checkpoints cannot extend the same session or overwrite logs.

## Alternatives considered

- Rely entirely on webNavigation and tabs.update: can briefly expose or load destination content.
- Content-script overlay: violates the approved full-page interception behavior.

## Consequences

- Durable network rules can intercept requests even when the worker is asleep.
- Temporary grants can be restored after a browser restart using persisted timestamps.
- Browser alarm delivery may be delayed by suspension; navigation reconciliation is a fallback.
- Broad HTTP/HTTPS host permissions are needed to support arbitrary user-configured sites.
- Actual Chrome redirect behavior, including fragments and browser suspension scenarios, requires real-browser validation.
