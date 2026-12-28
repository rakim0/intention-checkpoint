# ADR 0005: Target Google Chrome

- Status: Accepted
- Date: 2026-12-28
- Supersedes: [ADR 0001](0001-browser-extension.md)

## Context

The original platform decision assumed Zen Browser. The user clarified that the intended target is Google Chrome.

## Decision

Build the MVP as a Chrome extension and validate its navigation interception, configuration, local storage and session enforcement in Google Chrome.

## Alternatives considered

- Firefox/Zen-first extension: no longer matches the requested target.
- Cross-browser support from day one: adds compatibility testing beyond the MVP.

## Consequences

- Design and implementation must use Chrome-supported extension APIs and permissions.
- All existing product requirements remain in effect.
- Firefox, Zen and other browser compatibility may be considered later, but are not required for this MVP.
