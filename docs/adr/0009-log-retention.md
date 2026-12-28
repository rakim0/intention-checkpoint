# ADR 0009: Retain logs until explicitly cleared

- Status: Accepted
- Date: 2026-12-28

## Context

Long-term intention records may support future behavioral reflection, while the user should retain control over their personal data.

## Decision

Retain locally stored logs indefinitely by default, without automatic deletion. Support JSON export of all logs or a selected date range. Provide an explicit clear-all action that requires confirmation.

## Alternatives considered

- Automatically delete logs after a fixed retention period.
- Require manual archival to retain older logs.

## Consequences

- Historical data remains available for future reflection.
- Storage usage grows over time and remains subject to browser storage limits.
- Users may explicitly export and clear records; the MVP does not automatically archive or delete them.
