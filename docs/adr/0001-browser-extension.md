# ADR 0001: Use a Firefox-compatible browser extension

- Status: Superseded by [ADR 0005](0005-target-chrome.md)
- Date: 2026-12-28

## Context

The product must intervene when the user navigates to selected websites and allow configuration from within the browser. The initial target is the user's Zen Browser.

## Decision

Build a Firefox-compatible WebExtension targeting Zen Browser first. The extension will own its settings UI, navigation interception, session enforcement and logging.

## Alternatives considered

- Standalone website: cannot reliably intercept ordinary browser navigation.
- Desktop proxy or system-wide blocker: broader reach, but greater setup and operational complexity.

## Consequences

- Browser integration and per-profile local configuration are straightforward.
- The extension needs relevant browser permissions and must respect extension API limits.
- Compatibility outside Zen/Firefox is not an MVP requirement.
