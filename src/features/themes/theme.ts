import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import palettes from './palettes.json';

const key = 'appearance-theme';
const colors = new Map(palettes.map(([name, background, foreground, accent]) =>
  [name, { background, foreground, accent }] as const));
export const themeNames = [...colors.keys()];
export const themeColors = (name: string) => colors.get(name);

export function useTheme(preview?: string) {
  const [theme, setTheme] = useState('');
  useEffect(() => {
    let active = true;
    const changed = (changes: Record<string, { newValue?: unknown }>) => {
      if (key in changes) {
        const value = changes[key].newValue;
        setTheme(typeof value === 'string' ? value : '');
      }
    };
    browser.storage.local.onChanged.addListener(changed);
    void browser.storage.local.get(key).then(values => {
      if (active && typeof values[key] === 'string') setTheme(values[key]);
    }).catch(console.error);
    return () => {
      active = false;
      browser.storage.local.onChanged.removeListener(changed);
    };
  }, []);
  const displayedTheme = preview ?? theme;
  useEffect(() => {
    const root = document.documentElement;
    const palette = colors.get(displayedTheme);
    root.toggleAttribute('data-terminal-theme', Boolean(palette));
    for (const name of ['background', 'foreground', 'accent'] as const) {
      if (palette) root.style.setProperty('--theme-' + name, '#' + palette[name]);
      else root.style.removeProperty('--theme-' + name);
    }
  }, [displayedTheme]);
  return theme;
}

export async function saveTheme(theme: string) {
  await browser.storage.local.set({ [key]: theme });
}
