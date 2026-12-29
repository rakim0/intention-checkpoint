import { useState } from 'preact/hooks';
import { saveTheme, themeColors, themeNames, useTheme } from './theme';
import './picker.css';

const pageSize = 30;

export function ThemePicker() {
  const [preview, setPreview] = useState<string>();
  const theme = useTheme(preview);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matching = ['', ...themeNames].filter(name => (name || 'System default').toLowerCase().includes(query));

  async function choose(name: string) {
    setError(false);
    try { await saveTheme(name); }
    catch { setError(true); }
  }

  return <section class="panel appearance" onKeyDown={event => {
    if (event.key === 'Escape') setPreview(undefined);
  }}>
    <h2>Appearance</h2>
    <p class="hint">Hover or focus to preview. Select to save.</p>
    <label for="theme-search">Find a theme</label>
    <input id="theme-search" type="search" value={search} onInput={event => {
      setSearch(event.currentTarget.value);
      setLimit(pageSize);
      setPreview(undefined);
    }} />
    <ul class="theme-results" aria-label="Themes" onMouseLeave={() => setPreview(undefined)}>
      {matching.slice(0, limit).map(name => {
        const palette = themeColors(name);
        return <li key={name}>
          <button type="button" class="secondary theme-option" aria-pressed={name === theme}
            onMouseEnter={() => setPreview(name)} onFocus={() => setPreview(name)}
            onBlur={() => setPreview(undefined)} onClick={() => void choose(name)}>
            <span class="theme-swatches" aria-hidden="true">
              {(palette ? Object.values(palette).map(hex => '#' + hex) : ['var(--surface)', 'currentColor', 'var(--accent)'])
                .map((color, index) => <span key={index} style={{ background: color }} />)}
            </span>
            <span>{name || 'System default'}</span>
            {name === theme && <span aria-hidden="true" class="theme-selected">✓</span>}
          </button>
        </li>;
      })}
    </ul>
    {!matching.length && <p class="hint">No matching themes.</p>}
    {matching.length > limit && <button class="secondary" onClick={() => setLimit(limit + pageSize)}>Show more themes</button>}
    {error && <p class="error" role="alert">Could not save the theme.</p>}
  </section>;
}
