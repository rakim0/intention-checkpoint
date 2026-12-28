# ADR 0011: Record partial text on explicit abandonment

- Status: Accepted
- Date: 2026-12-28

## Context

An abandoned checkpoint can be valuable evidence of a reconsidered browsing decision. Any intention already typed may help explain that decision in a future reflection.

## Decision

When a user explicitly abandons a checkpoint, log the domain, timestamp, abandoned outcome and any intention text entered so far. Do not require a minimum word count for abandonment. Do not capture individual keystrokes or persist the text during typing.

## Alternatives considered

- Record abandonment without the partially typed intention.
- Discard abandoned checkpoints entirely.

## Consequences

- Future reflection can incorporate intentions that did not result in a visit.
- Partial text is preserved only on explicit abandonment, not continuously.
