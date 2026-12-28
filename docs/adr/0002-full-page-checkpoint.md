# ADR 0002: Use a full-page navigation checkpoint

- Status: Accepted
- Date: 2026-12-28

## Context

The intention prompt should create deliberate friction before distracting website content captures the user's attention.

## Decision

Intercept protected navigation and display an extension-owned full-page checkpoint before showing the requested destination. Retain the original URL and restore navigation after a valid intention.

## Alternatives considered

- Inject an overlay into the destination page: simpler presentation in some cases, but the destination may load distracting content first and can interfere with the UI.
- Permanently block monitored sites: incompatible with the goal of enabling conscious choice.

## Consequences

- Provides a consistent checkpoint across monitored sites.
- Requires careful URL retention, redirects, cancellation behavior and session validation.
- The interception mechanism must be verified on the target browser.
