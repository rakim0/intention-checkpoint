# Intention Checkpoint — MVP specification

## Goal

Help the user make a conscious choice before visiting selected websites, without judging their intentions or imposing a universal website ban.

## Platform

- A Chrome extension, targeting Google Chrome first.
- Operates locally without a backend, account, or cloud service.

## 1. Rule configuration

The extension's own options page must support creating, editing, and deleting rule groups. Rule changes require no additional intention prompt, waiting period, or access control. A rule contains:

- A group name and one or more domains.
- A minimum intention word count, entered using a numeric input.
- An access duration in minutes.
- An option to interrupt open tabs at session expiry or require an intention on the next visit instead.

Different groups can use different values. A single website can have its own group. Prevent duplicate and overlapping parent/child domains across all rules, with a clear validation error. A configured domain matches its exact hostname and subdomains at a DNS label boundary (e.g. reddit.com matches old.reddit.com but not notreddit.com). All paths on a matching host are monitored. Changes must persist across browser restarts. When saving changes to a rule, show a visible confirmation that existing sessions are not affected and the new settings apply to the next session.

## 2. Intention checkpoint

- Intercept top-level navigation to a monitored domain without a valid session.
- Show a full-page extension checkpoint before the destination's content is displayed.
- Ask why the user is opening the website; accept any intention meeting the configured word count, including recreational use.
- Offer Continue and Go back actions.
- Disable Continue until the minimum word count is met.
- Preserve the complete requested destination URL and navigate to it on Continue.
- Do not automatically redirect to the destination when the user cancels.

## 3. Access sessions

- Start the timer immediately after a valid intention is submitted.
- Grant access for the group's configured duration using an absolute expiry timestamp.
- Maintain independent sessions per configured domain, shared across its matching subdomains and all their tabs; membership in a group does not share access between different domains.
- Closing all tabs does not terminate the session before expiry.
- Persist session expiry timestamps across browser restarts; an expired session must never permit a new visit.
- When interrupt-on-expiry is enabled, show the checkpoint in open tabs of the expired domain without requiring a refresh.
- When disabled, do not interrupt open pages at expiry; require a fresh intention on the next monitored navigation or reload.
- A new valid intention renews access for that domain.
- Existing sessions retain their original expiry and expiry behavior when a rule changes. New settings apply to the next session. Removing a domain from monitoring lifts restrictions immediately.

## 4. Local records and export

Record checkpoint outcomes locally with enough information to support future reflection:

- Domain.
- Timestamp.
- Outcome: continued or explicitly abandoned.
- Intention text submitted for continued visits, or any partially typed intention captured when explicitly abandoning a checkpoint.
- Do not record individual keystrokes or text while it is being typed.
- Granted duration (for continued visits).

Retain logs indefinitely by default, with no automatic deletion. Support exporting all logs or a selected date range as JSON through the extension UI. Allow clearing all logs with explicit confirmation. No automatic data transmission or AI processing in the MVP.

## 5. Deferred work

Weekly reflection is explicitly out of scope for the MVP, including automated reports, intent classification, recurring motivations, usage patterns by time of day, reconsideration rates, and AI-generated insights. The initial workflow, when the user wants to reflect, is to export logs and provide them to ChatGPT manually.

Additional features such as active-time accounting, countdown delays, scheduling, URL path exceptions, and end-of-session reflection are not required for the MVP.

## Acceptance criteria

- [ ] A user can create two rules with different access durations and word counts entirely from the extension UI.
- [ ] Duplicate domains cannot be saved in multiple groups.
- [ ] Exact hostnames and their subdomains match the same rule and share a session; unrelated suffix lookalikes do not match.
- [ ] Visiting a monitored domain without access displays the full-page checkpoint and retains the destination.
- [ ] A valid intention unlocks the destination; an insufficient intention cannot do so.
- [ ] Two tabs on the same domain use the same access expiry.
- [ ] Different domains have independent access sessions, including within one group.
- [ ] Closing the last tab and reopening the domain before expiry does not require another intention.
- [ ] A session cannot be extended merely by refreshing or opening a new tab.
- [ ] With interruption enabled, expiry causes a new checkpoint without user refresh.
- [ ] With interruption disabled, expiry is enforced on the next visit or reload.
- [ ] Configuration, unexpired sessions and logs survive a browser restart.
- [ ] Continued and explicitly abandoned visits appear in exported JSON, including any text typed before explicit abandonment.
- [ ] Logs remain available until explicitly cleared, can be exported by date range, and can only be cleared after confirmation.
- [ ] Editing a rule preserves existing sessions, displays a clear explanatory confirmation, and applies new settings to subsequent sessions.
- [ ] Removing a monitored domain lifts restrictions immediately.
- [ ] Unmonitored domains are unaffected.
- [ ] The extension works in Google Chrome.

## Architectural decisions

See [the ADR index](docs/adr/README.md) for the rationale behind the MVP architecture.
