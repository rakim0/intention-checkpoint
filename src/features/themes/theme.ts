import { useEffect, useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import palettes from './palettes.json';

const key = 'appearance-theme';
const colors = new Map(palettes.map(([name, background, foreground, accent]) =>
  [name, { background, foreground, accent }] as const));
export const themeNames = [...colors.keys()];
export function themeShade(name: string) {
  const palette = colors.get(name);
  if (!palette) return undefined;

  const channels = [0, 2, 4].map(offset => {
    const value = parseInt(palette.background.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red, green, blue] = channels;
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? 'light' : 'dark';
}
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
