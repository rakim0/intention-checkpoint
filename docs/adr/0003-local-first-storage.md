# ADR 0003: Keep settings, sessions and logs local

- Status: Accepted
- Date: 2026-12-28

## Context

Browsing intentions are personal data. The MVP should remain useful without accounts, a backend or cloud infrastructure.

## Decision

Use persistent extension-local storage for rule configuration, session expiry timestamps and activity logs. Expose an explicit JSON log export. Defer automated weekly analysis; users can manually provide exported logs to ChatGPT.

## Alternatives considered

- Server-backed storage: offers centralized access and potential sync but adds infrastructure, privacy and account-management concerns.
- Automatically sending logs to an LLM: unnecessary for the initial validation of the core product.

## Consequences

- Works without network services for configuration, sessions and logs.
- Data is scoped to the browser profile and may be lost if extension data is cleared or the extension is removed; exports provide a portable copy of logs.
- Cross-device sync and automated insights are deferred.
