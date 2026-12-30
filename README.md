# Intention Checkpoint

A local-first Chrome extension that asks you why you're opening a site you choose to monitor before letting you proceed. The first project in Living Intentionally.

## Screenshots

**Checkpoint** · Enter a short intention before opening a monitored site.

<img src="docs/screenshots/checkpoint.png" width="736" alt="The checkpoint asking why you're opening a site, with a word count and Go back and Continue buttons">

**Toolbar popup** · Open Rules, History, or Appearance directly from the extension icon.

<img src="docs/screenshots/popup.png" width="224" alt="Compact toolbar menu with links to Rules, History, and Appearance">

**Rules** · Search by site or group. Select a word count or duration to change it, or use **Edit** for the full rule.

<img src="docs/screenshots/rule.png" width="736" alt="Rules with aligned word counts and access durations, plus expiry behavior for each group">

<details>
<summary>See how to change a duration inline</summary>

Select the duration, enter the new limit, and press **Enter** to save or **Escape** to cancel.

<img src="docs/screenshots/quick-edit.png" width="736" alt="Changing the Videos limit from 30 to 45 minutes without leaving the rules list">

</details>

**History** · Read past intentions, filter by date, and export them as JSON.

<img src="docs/screenshots/history.png" width="736" alt="Intention logs showing date filters, Went back and Proceeded counts, and two saved intentions">

**Appearance** · See a sample checkpoint in your current theme. Select the preview card to choose a theme.

<img src="docs/screenshots/appearance.png" width="736" alt="Appearance tab showing the Dracula theme and a clickable checkpoint preview">

**Theme picker** · Start typing anywhere in the picker to search. Switch between light and dark themes and preview with the arrow keys.

<img src="docs/screenshots/theme-picker.png" width="736" alt="Theme picker showing a search for Catppuccin, the sun and moon filter, and a highlighted preview">

## Install locally

1. Clone this repository, then run `npm ci` and `npm run build` from its root.
2. Open `chrome://extensions`, then enable **Developer mode**.
3. Choose **Load unpacked** and select this project's `.output/chrome-mv3` directory.
4. Click the extension's toolbar icon and choose **Rules** from the popup.
5. Select **Add group**, enter the sites and limits, then select **Create group**.

No monitored domains are configured by default. No accounts or backend are required. To update the extension after rebuilding, click its Reload button on the Extensions page.

## How it works

- Configure groups of monitored domains. A domain automatically includes all its subdomains.
- When you visit a monitored site, enter your intention in a full-page checkpoint.
- A successful checkpoint grants each configured domain shared access across all open tabs for the configured duration.
- On expiry, the extension either interrupts tabs or waits until the next navigation, based on the settings at the beginning of the session.
- Read saved intentions in the settings page. The date range filters both the history and JSON export. You can also clear all logs.

The extension requests access to HTTP and HTTPS sites to intercept user-configured domains, and storage, alarms, tabs and navigation permissions to manage sessions. It does not transmit intentions or browsing logs to a server.

Chrome's alarm scheduling may be delayed when the browser or computer is suspended; expiry is rechecked when the browser resumes activity. The extension is a conscious-choice aid, not a tamper-proof blocker. Clearing browser extension data or removing the extension may delete records.

## Development

```sh
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

WXT outputs the unpacked extension in `.output/chrome-mv3`. The package lock pins dependency versions.

Browser entry points live in `src/entrypoints`, feature logic in `src/features`, and shared state, messaging, and styles in `src/shared`. Test sources live in `src/tests`.

### Tests

Only two testing layers are maintained: pure unit tests for core functions, and real-browser end-to-end tests. No mocked integration/background-worker tests.

- `npm test` runs the Vitest unit suite for rule validation, domain matching, word counting, URL handling, session calculations, navigation-rule generation and log filtering.
- `npm run test:e2e` builds the extension and runs end-to-end user workflows using Chromium. The expiry cases use the real one-minute minimum duration, so this suite takes longer than the unit tests.

The E2E suite uses an isolated temporary Chromium profile and a local HTTP server. Install a Playwright-compatible Chromium with `npx playwright-core install chromium`, then run `npm run test:e2e`. Set `HEADED=1` to see the browser. Alternatively, provide the executable path for Chrome for Testing via `CHROMIUM_PATH`. It does not modify the user's usual Chrome profile.

## Docs

- [Product specification](SPEC.md)
- [Architectural decision records](docs/adr/README.md)

Weekly reflection and AI analysis are deferred; export the logs manually when you want to analyze them.

## Themes

Open **Appearance** in the extension settings and select the checkpoint preview to search 1,328 palettes or use **System default**. The selected theme applies to settings and checkpoints and is stored in your browser.

Palette names and color values come from [iTerm2 Color Schemes](https://github.com/mbadolato/iTerm2-Color-Schemes/tree/76947939522a9f595f907b032e9afc0f9ccdd3d1/schemes). See the [upstream license notice](src/features/themes/UPSTREAM-LICENSE.txt) and [individual theme credits and terms](https://github.com/mbadolato/iTerm2-Color-Schemes/blob/76947939522a9f595f907b032e9afc0f9ccdd3d1/licenses.yml).
