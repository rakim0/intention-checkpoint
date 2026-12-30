# ADR 0015: Review rules in a compact list and save one group at a time

- Status: Accepted
- Date: 2026-12-30
- Supersedes the folder-style navigation in [ADR 0014](0014-settings-navigation-and-themes.md)

## Context

Showing every form at once makes it difficult to compare limits or find the rule for a particular domain. Changing a single number also required scrolling to a shared save bar.

## Decision

Place Rules, History, and Appearance in the settings header. List each group's domains, word count, duration, and expiry behavior together. Share the numeric and Edit columns across groups so different label lengths keep the same alignment.

Allow search by domain or group name. Open an inline editor for a single number or the entire group. Each save validates the full set of rules and offers undo. The background worker checks that the rules still match the version the editor started with before writing.

## Alternatives considered

A split editor uses permanent space for the selected group. A fully editable table gives long domain lists and expiry options little room on narrow screens.

## Consequences

A user can compare groups without opening an editor. A stale edit or undo must be retried against the current rules. Session changes follow [ADR 0008](0008-configuration-changes.md), so restoring a removed domain restores its rule and requires a new checkpoint.
