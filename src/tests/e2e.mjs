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
  await launcher.getByRole('link', { name: 'Rules' }).waitFor();
  const arrows = await launcher.locator('nav a span').evaluateAll(items =>
    items.map(item => item.getBoundingClientRect().x));
  assert.equal(arrows.length, 3);
  assert.equal(new Set(arrows).size, 1, 'popup arrows should line up');
  for (const tab of ['Rules', 'History', 'Appearance']) {
    const [destination] = await Promise.all([
      context.waitForEvent('page'),
      launcher.getByRole('link', { name: tab }).click(),
    ]);
    await destination.getByRole('tabpanel', { name: tab }).waitFor();
    assert.equal(await destination.getByRole('tab', { name: tab }).getAttribute('aria-selected'), 'true');
    await destination.close();
  }
  await launcher.close();
  await settings.goto(base + '/options.html');
  async function createGroup(name, domains, words, minutes, interrupt) {
    await settings.getByRole('button', { name: /Add group/ }).click();
    await settings.locator('#group-name').fill(name);
    await settings.locator('#group-domains').fill(domains);
    await settings.locator('#group-min-words').fill(String(words));
    await settings.locator('#group-minutes').fill(String(minutes));
    if (!interrupt) await settings.locator('#group-expiry').selectOption({ index: 1 });
    await settings.getByRole('button', { name: 'Create group' }).click();
    await settings.getByRole('button', { name: 'Edit ' + name, exact: true }).waitFor();
  }

  await createGroup('Social', 'alpha.test, beta.test', 2, 1, true);
  await createGroup('Videos', 'gamma.test', 2, 120, false);
  const search = settings.locator('#rule-search');
  await search.fill('beta.test');
  assert.equal(await settings.locator('.rule-row').count(), 1);
  await search.clear();

  // The approved layout aligns each control column across unequal durations.
  for (const width of [940, 390]) {
    await settings.setViewportSize({ width, height: 750 });
    for (const prefix of ['Edit minimum words for ', 'Edit access duration for ', 'Edit ']) {
      const bounds = [];
      for (const group of ['Social', 'Videos']) {
        const button = settings.getByRole('button', { name: prefix + group, exact: true });
        const { x, width } = await button.boundingBox();
        bounds.push([x, width]);
      }
      assert.deepEqual(bounds[0], bounds[1], prefix + 'columns must line up');
    }
    for (const [label, id] of [['minimum words', 'words'], ['access duration', 'minutes']]) {
      const button = settings.getByRole('button', { name: 'Edit ' + label + ' for Videos' });
      const before = await button.boundingBox();
      const rows = settings.locator('.rule-row');
      const positions = () => rows.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
      const initial = await positions();
      await button.click();
      const editor = settings.locator('#rule-' + id + '-editor');
      assert.deepEqual(await editor.boundingBox(), before);
      assert.ok(await editor.evaluate(input => input === document.activeElement));
      await settings.keyboard.type('42');
      assert.equal(await editor.inputValue(), '42');
      const save = await settings.locator('.value-actions button').first().boundingBox();
      assert.ok(Math.abs(save.y + save.height / 2 - before.y - before.height / 2) < 1);
      assert.deepEqual(await positions(), initial);
      await settings.getByRole('button', { name: 'Cancel', exact: true }).click();
    }
    assert.ok(await settings.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await settings.setViewportSize({ width: 940, height: 750 });

  const wordsButton = settings.getByRole('button', { name: 'Edit minimum words for Social' });
  await wordsButton.click();
  const wordsInput = settings.locator('#rule-words-editor');
  await wordsInput.fill('12');
  await wordsInput.press('Escape');
  assert.equal(await wordsButton.innerText(), '2 words');
  await wordsButton.click();
  await wordsInput.fill('0');
  await wordsInput.press('Enter');
  await settings.getByText(/positive whole number/).waitFor({ timeout: 3000 });
  await wordsInput.fill('12');
  await wordsInput.press('Enter');
  await wordsInput.waitFor({ state: 'hidden' });
  assert.equal(await wordsButton.innerText(), '12 words');
  await settings.getByRole('button', { name: 'Undo' }).click();
  await settings.getByText('Change undone.').waitFor();
  assert.equal(await wordsButton.innerText(), '2 words');

  const editVideos = settings.getByRole('button', { name: 'Edit Videos', exact: true });
  await editVideos.click();
  await settings.getByRole('button', { name: 'Remove group' }).click();
  await settings.getByText(/Group removed/).waitFor();
  assert.equal(await editVideos.count(), 0);
  await settings.getByRole('button', { name: 'Undo' }).click();
  await editVideos.waitFor();

  async function setMinutes(group, value) {
    const button = settings.getByRole('button', { name: 'Edit access duration for ' + group });
    await button.click();
    const minutes = settings.locator('#rule-minutes-editor');
    await minutes.fill(String(value));
    await minutes.press('Enter');
    await minutes.waitFor({ state: 'hidden' });
    assert.equal(await button.innerText(), value + ' min');
  }

  const other = await context.newPage();
  await other.goto(base + '/options.html#rules');
  await other.getByRole('button', { name: 'Edit Videos', exact: true }).click();
  await other.locator('#group-name').fill('Stale name');
  await setMinutes('Videos', 1);
  await other.getByRole('button', { name: 'Save group' }).click();
  await other.getByText(/rules changed in another tab/i).waitFor({ timeout: 5000 });
  await other.close();
  await settings.getByRole('button', { name: 'Undo' }).click();
  await settings.getByText('120 min', { exact: true }).waitFor();
  await setMinutes('Videos', 1);
  const page = await context.newPage();
  const target = 'http://alpha.test:' + port + '/path?query=a%20b&other=x#fragment';
  await page.goto(target).catch(() => {});
  await page.getByRole('heading', { name: 'Why are you here?' }).waitFor({ timeout: 8000 });
  assert.equal(requested.some(r => r.host?.startsWith('alpha.test:')), false, 'destination must not receive a request before the checkpoint');
  const appearanceTab = settings.getByRole('tab', { name: 'Appearance' });
  await settings.getByRole('tab', { name: 'Rules' }).press('End');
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
  await settings.keyboard.type('Dracula');
  assert.equal(await themeSearch.inputValue(), 'Dracula');
  assert.equal(await themeSearch.evaluate(input => input === document.activeElement), true);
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
  await settings.getByRole('tab', { name: 'History' }).click();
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
  await settings.getByRole('tab', { name: 'Rules' }).click();
  await setMinutes('Social', 5);
  await settings.getByText(/existing sessions/i).waitFor();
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
