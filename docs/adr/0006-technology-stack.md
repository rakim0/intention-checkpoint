# ADR 0006: Use WXT, TypeScript and Preact

- Status: Accepted
- Date: 2026-12-28

## Context

The Chrome extension needs a small checkpoint UI, a settings page and testable application logic. Neither page warrants a heavyweight UI framework or an external state management library.

## Decision

Use WXT for extension tooling, TypeScript for application logic, Preact for UI components, plain CSS for styling and Vitest for unit testing.

Do not introduce a component library or external state management library for the MVP.

## Alternatives considered

- Vanilla TypeScript: minimal dependencies, but more manual DOM management.
- React: familiar ecosystem, but unnecessary for the current UI complexity.
- Svelte: lightweight and reactive, but introduces a different component model.

## Consequences

- Reusable lightweight UI components with a familiar JSX programming model.
- Application logic can be tested independently of the UI.
- WXT handles extension entry points and build tooling.
