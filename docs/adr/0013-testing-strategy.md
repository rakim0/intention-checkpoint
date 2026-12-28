# ADR 0013: Use core unit tests and real-browser end-to-end tests

- Status: Accepted
- Date: 2026-12-28

## Context

The extension has a small amount of pure business logic and browser-specific behavior. Maintaining mocked integration tests would add a third test layer without exercising the actual Chrome APIs.

## Decision

Maintain Vitest unit tests for core pure functions and Playwright end-to-end tests against the built extension in an isolated Chromium profile using local test websites. Do not maintain mocked background-worker or browser API integration tests.

## Consequences

- Pure logic tests remain quick and deterministic.
- Browser-specific behavior is verified by end-to-end tests, including normal navigation and session expiration.
- E2E tests require a locally available compatible browser and can take longer when testing real expiry timers.
