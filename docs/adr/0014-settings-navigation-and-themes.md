# ADR 0014: Use tabbed settings and a theme command palette

- Status: Accepted. [ADR 0015](0015-compact-rules.md) supersedes the folder-style navigation decision.
- Date: 2026-12-29

## Context

Settings combines rule editing, intention history, and appearance. Stacking them makes each harder to find. The theme catalog has more than 1,300 entries, and keyboard navigation through the inline picker scrolled the settings page.

## Decision

- Give Browsing rules, Intention logs, and Appearance separate folder-style tabs. Keep the panels mounted so switching tabs preserves unsaved edits and filters.
- Open the theme picker in a native modal with a searchable list that scrolls independently. Keep keyboard focus in search while arrow keys move through results. Hover and keyboard navigation preview the theme locally. Enter or a click saves it and closes the picker. Escape closes it and restores the saved theme.
- Use sun and moon controls for Light and Dark. Open on the saved palette's brightness, or the system preference when using System default. Keep System default available in both views.
- Bundle the palette color values for offline use and store the selection in browser-local storage. Apply the saved theme to settings and checkpoints. Respect the system's reduced-motion preference when switching colors.

## Alternatives considered

- Inline sections and a dropdown kept the initial implementation small but made it harder to find settings and compare themes.
- A paint-chip grid made colors easy to scan, but a single-column command palette gives the arrow keys a clear order and leaves more room for search.

## Consequences

- Rule editing and theme browsing have independent navigation and scroll behavior.
- Theme previews stay in settings until a selection is saved.
- The bundled catalog increases the extension build size and can be updated independently of the picker.
