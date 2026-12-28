# ADR 0010: Allow friction-free configuration changes

- Status: Accepted
- Date: 2026-12-28

## Context

Users may want to adjust or remove restrictive intention rules at any time. The extension is intended to encourage conscious choices rather than enforce tamper-resistant restrictions.

## Decision

Allow users to create, modify and remove rules freely, without an additional intention prompt, waiting period or access control.

## Alternatives considered

- Require an intention when relaxing a rule.
- Delay changes that relax restrictions.

## Consequences

- Configuration remains simple and entirely under user control.
- Restrictions can be bypassed through configuration changes; this is an intentional MVP limitation.
- Additional friction may be considered after real-world use.
