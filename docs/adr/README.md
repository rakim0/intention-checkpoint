# Architectural Decision Records

This directory records significant architectural decisions for Intention Checkpoint, including the context, alternatives, rationale and consequences. Product requirements live in [SPEC.md](../../SPEC.md).

References: [Architectural Decision Records](https://adr.github.io/).

## Decision log

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-browser-extension.md) | Use a Firefox-compatible browser extension | Superseded by 0005 |
| [0002](0002-full-page-checkpoint.md) | Use a full-page navigation checkpoint | Accepted |
| [0003](0003-local-first-storage.md) | Keep settings, sessions and logs local | Accepted |
| [0004](0004-domain-scoped-sessions.md) | Use domain-scoped, wall-clock access sessions | Accepted |
| [0005](0005-target-chrome.md) | Target Google Chrome | Accepted |
| [0006](0006-technology-stack.md) | Use WXT, TypeScript and Preact | Accepted |
| [0007](0007-domain-matching.md) | Match domains and their subdomains | Accepted |
| [0008](0008-configuration-changes.md) | Preserve active sessions when rules change | Accepted |
| [0009](0009-log-retention.md) | Retain logs until explicitly cleared | Accepted |
| [0010](0010-unrestricted-configuration.md) | Allow friction-free configuration changes | Accepted |
| [0011](0011-abandoned-intentions.md) | Record partial text on explicit abandonment | Accepted |
| [0012](0012-navigation-enforcement.md) | Declarative redirects and session grants | Proposed |
| [0013](0013-testing-strategy.md) | Core unit tests and browser E2E only | Accepted |
| [0014](0014-settings-navigation-and-themes.md) | Use tabbed settings and a theme command palette | Partially superseded by 0015 |
| [0015](0015-compact-rules.md) | Review rules in a compact list and save one group at a time | Accepted |

## Maintenance

Create a numbered Markdown ADR when making a significant architectural decision. Start with Proposed status if the decision has not been agreed upon. Mark it Accepted when decided. If an accepted decision changes, create a new ADR and link the prior record as Superseded rather than silently rewriting its rationale. Update the index when adding records.

Use this lightweight format:

- Title
- Status
- Date
- Context
- Decision
- Alternatives considered
- Consequences
