import { chromium } from 'playwright-core';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';

const extension = resolve('.output/chrome-mv3');
const profile = await mkdtemp(join(tmpdir(), 'intention-test-'));
const requested = [];
const server = createServer((req, res) => {
  requested.push({ host: req.headers.host, url: req.url });
  res.setHeader('Content-Type', 'text/html');
  res.end('<!doctype html><title>Test website</title><h1>Destination loaded</h1>');
});
let context;
try {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const port = server.address().port;
  context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH || undefined,
    channel: process.env.CHROMIUM_PATH ? undefined : 'chromium',
    headless: process.env.HEADED !== '1',
    args: [
      '--disable-extensions-except=' + extension,
      '--load-extension=' + extension,
      '--host-resolver-rules=MAP alpha.test 127.0.0.1, MAP sub.alpha.test 127.0.0.1, MAP beta.test 127.0.0.1, MAP gamma.test 127.0.0.1, MAP free.test 127.0.0.1',
      '--no-proxy-server',
    ],
  });
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', { timeout: 10000 });
  const id = new URL(worker.url()).hostname;
  const settings = await context.newPage();
  const base = 'chrome-extension://' + id;
  const popupPath = await worker.evaluate(() => chrome.action.getPopup({}));
  assert.match(popupPath, /(?:^|\/)popup\.html$/);
  const launcher = await context.newPage();
  await launcher.goto(new URL(popupPath, base + '/').href);
  for (const label of ['Browsing rules', 'Intention logs', 'Appearance']) {
    const [destination] = await Promise.all([
      context.waitForEvent('page'),
      launcher.getByRole('link', { name: label }).click(),
    ]);
    await destination.getByRole('tabpanel', { name: label }).waitFor();
    assert.equal(await destination.getByRole('tab', { name: label }).getAttribute('aria-selected'), 'true');
    await destination.close();
  }
  await launcher.close();
  await settings.goto(base + '/options.html');
  await settings.getByText('Add your first group').click();
  await settings.getByLabel('Group name').fill('Test group');
  await settings.getByLabel('Domains').fill('alpha.test\nbeta.test');
  await settings.getByLabel('Minimum words').fill('2');
  await settings.getByLabel('Access duration (minutes)').fill('1');
  await settings.getByRole('button', { name: 'Save changes' }).click();
  await settings.getByText('Settings saved.', { exact: false }).waitFor();
  // A second group uses a different expiry mode.
  await settings.getByRole('button', { name: 'Add group' }).click();
  const second = settings.locator('.rule').last();
  await second.getByLabel('Group name').fill('Next visit');
  await second.getByLabel('Domains').fill('gamma.test');
  await second.getByLabel('Minimum words').fill('2');
  await second.getByLabel('Access duration (minutes)').fill('1');
  await second.getByLabel('Prompt on the next visit').check();
  await settings.getByRole('button', { name: 'Save changes' }).click();
  await settings.getByText('Settings saved.', { exact: false }).waitFor();
  const page = await context.newPage();
  const target = 'http://alpha.test:' + port + '/path?query=a%20b&other=x#fragment';
  await page.goto(target).catch(() => {});
  await page.getByRole('heading', { name: 'Why are you here?' }).waitFor({ timeout: 8000 });
  assert.equal(requested.some(r => r.host?.startsWith('alpha.test:')), false, 'destination must not receive a request before the checkpoint');
  const appearanceTab = settings.getByRole('tab', { name: 'Appearance' });
  await settings.getByRole('tab', { name: 'Browsing rules' }).press('End');
  assert.equal(await appearanceTab.getAttribute('aria-selected'), 'true');
  await settings.getByRole('button', { name: 'Choose theme' }).click();
  const picker = settings.getByRole('dialog', { name: 'Choose theme' });
  await picker.waitFor();
  const dracula = picker.getByRole('option', { name: 'Dracula', exact: true });
  const settingsTheme = settings.locator('html[data-terminal-theme]');
  const checkpointTheme = page.locator('html[data-terminal-theme]');
  const themeSearch = picker.getByRole('combobox', { name: 'Find a theme' });
  await themeSearch.fill('Dracula');
  await picker.getByRole('button', { name: 'Light themes' }).click();
  await dracula.waitFor({ state: 'hidden' });
  await picker.getByRole('button', { name: 'Dark themes' }).click();
  await dracula.hover();
  await settingsTheme.waitFor({ state: 'attached' });
  assert.equal(await checkpointTheme.count(), 0);
  await settings.mouse.click(8, 8);
  await picker.waitFor({ state: 'hidden' });
  await settingsTheme.waitFor({ state: 'detached' });
  await settings.getByRole('button', { name: 'Choose theme' }).click();
  await themeSearch.press('Escape');
  await picker.waitFor({ state: 'hidden' });
  await settings.getByRole('button', { name: 'Choose theme' }).click();
  await picker.getByRole('button', { name: 'Dark themes' }).click();
  await themeSearch.fill('Dracula');
  await themeSearch.press('ArrowDown');
  assert.equal(await dracula.getAttribute('aria-selected'), 'true');
  assert.equal(await themeSearch.evaluate(input => input === document.activeElement), true);
  await settings.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await settings.locator('html').evaluate(root => getComputedStyle(root).transitionDuration), '0.16s, 0.16s, 0.16s');
  await settings.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await settings.locator('html').evaluate(root => getComputedStyle(root).transitionDuration), '0s');
  await themeSearch.press('Enter');
  await picker.waitFor({ state: 'hidden' });
  await checkpointTheme.waitFor({ state: 'attached' });
  await settings.reload();
  await appearanceTab.click();
  await settingsTheme.waitFor({ state: 'attached' });
  await settings.getByRole('button', { name: 'Choose theme' }).click();
  await picker.getByRole('option', { name: 'System default', exact: true }).click();
  await checkpointTheme.waitFor({ state: 'detached' });
  await picker.waitFor({ state: 'hidden' });

  await page.getByLabel('Your intention').fill('one');
  assert.equal(await page.getByRole('button', { name: 'Continue' }).isEnabled(), false);
  await page.getByLabel('Your intention').fill('two words');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByText('Destination loaded').waitFor({ timeout: 8000 });
  assert.equal(page.url(), target);
  const another = await context.newPage();
  await another.goto('http://sub.alpha.test:' + port + '/another');
  await another.getByText('Destination loaded').waitFor();
  await another.close();
  const beta = await context.newPage();
  await beta.goto('http://beta.test:' + port + '/').catch(() => {});
  await beta.getByRole('heading', { name: 'Why are you here?' }).waitFor();
  await beta.getByLabel('Your intention').fill('changed mind');
  await beta.getByRole('button', { name: 'Go back' }).click();
  await beta.waitForURL('about:blank');
  await settings.getByRole('tab', { name: 'Intention logs' }).click();
  const metrics = settings.locator('.intention-metrics');
  await metrics.getByText('Went back').locator('..').getByText('1', { exact: true }).waitFor();
  await metrics.getByText('Proceeded').locator('..').getByText('1', { exact: true }).waitFor();
  const history = settings.getByRole('list', { name: 'Recorded intentions' });
  await history.getByText('two words').waitFor();
  assert.equal(await history.getByRole('listitem').count(), 1);
  const free = await context.newPage();
  await free.goto('http://free.test:' + port + '/');
  await free.getByText('Destination loaded').waitFor();
  // The user's JSON export is the observable output; no mocked browser APIs.
  const [download] = await Promise.all([
    settings.waitForEvent('download'),
    settings.getByRole('button', { name: 'Export JSON' }).click(),
  ]);
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(exported.logs.length, 2);
  assert.equal(exported.logs[1].outcome, 'abandoned');
  assert.equal(exported.logs[1].intention, 'changed mind');

  const gamma = await context.newPage();
  await gamma.goto('http://gamma.test:' + port + '/').catch(() => {});
  await gamma.getByRole('heading', { name: 'Why are you here?' }).waitFor();
  await gamma.getByLabel('Your intention').fill('read something');
  await gamma.getByRole('button', { name: 'Continue' }).click();
  await gamma.getByText('Destination loaded').waitFor();
  const gammaGrantedAt = Date.now();

  // Editing the first group's one-minute grant must not extend its current session.
  await settings.getByRole('tab', { name: 'Browsing rules' }).click();
  await settings.locator('.rule').first().getByLabel('Access duration (minutes)').fill('5');
  await settings.getByRole('button', { name: 'Save changes' }).click();
  await settings.getByText('Existing sessions', { exact: false }).waitFor();
  assert.equal(await page.getByText('Destination loaded').isVisible(), true);

  // The real browser alarm must interrupt the open alpha tab without a reload.
  await page.getByRole('heading', { name: 'Why are you here?' }).waitFor({ timeout: 90_000 });

  // A non-interrupting rule must preserve the page after its one-minute grant.
  // Allow the gamma grant's wall-clock expiration to pass before navigating.
  await new Promise(resolve => setTimeout(resolve, Math.max(0, gammaGrantedAt + 65_000 - Date.now())));
  await gamma.getByText('Destination loaded').waitFor();
  await gamma.reload().catch(() => {});
  await gamma.getByRole('heading', { name: 'Why are you here?' }).waitFor({ timeout: 10_000 });

  // Back from a monitored site also restores a real previous page.
  const previousUrl = 'http://free.test:' + port + '/previous';
  await free.goto(previousUrl);
  await free.goto('http://beta.test:' + port + '/').catch(() => {});
  await free.getByRole('button', { name: 'Go back' }).click();
  await free.waitForURL(previousUrl);


  console.log('PASS: rule editor, before-load redirect, full URL, word validation, shared subdomain access, independent domains, abandonment, JSON export, unmonitored navigation, rule edits, and both expiry modes');
} finally {
  try { await context?.close(); } finally {
    server.close();
    await rm(profile, { recursive: true, force: true });
  }
}
