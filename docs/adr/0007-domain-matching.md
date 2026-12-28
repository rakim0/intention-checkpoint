# ADR 0007: Match domains and their subdomains

- Status: Accepted
- Date: 2026-12-28

## Context

Users should be able to configure a domain once without listing its common variants or wildcard patterns.

## Decision

Match the configured hostname exactly or as a DNS-label suffix of the visited hostname. Match all URL paths on those hosts. All matched subdomains share the configured domain's access session.

For example, reddit.com matches reddit.com, www.reddit.com and old.reddit.com, but not notreddit.com.

## Alternatives considered

- Exact hostnames only: requires users to enumerate variants.
- Explicit wildcards and URL path patterns: adds configuration complexity beyond the MVP.

## Consequences

- Configuring a typical website requires a single domain entry.
- Domain matching must respect label boundaries.
- URL-specific exceptions are deferred.
- Overlapping parent and child domain entries are rejected with a validation error (approved before implementation).
