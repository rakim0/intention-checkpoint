# ADR 0008: Preserve active sessions when rules change

- Status: Accepted
- Date: 2026-12-28

## Context

Editing a rule while access is already granted should not cause an unexpected interruption or silently change the terms of that session.

## Decision

Preserve the active session's original expiry and expiry behavior after a configuration edit. New settings apply to the next session. Display a visible confirmation when saving: "Existing sessions won't be affected. Changes apply to your next session."

If a domain is removed from monitoring, lift its restrictions immediately.

## Alternatives considered

- Recalculate expiry using the new configuration.
- Revoke the current session and require a new intention.

## Consequences

- Predictable browsing behavior when editing settings.
- Active sessions must retain the relevant original rule parameters independently of subsequent edits.
- The confirmation does not need to be a modal; inline feedback is sufficient.
