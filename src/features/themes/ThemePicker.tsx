import { useRef, useState } from 'preact/hooks';
import { saveTheme, themeColors, themeNames, useTheme } from './theme';
import './picker.css';

const pageSize = 30;

export function ThemePicker() {
  const searchInput = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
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

  function navigate(event: KeyboardEvent) {
    if (event.key === 'Escape' && preview !== undefined) {
      event.preventDefault();
      setPreview(undefined);
      searchInput.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const options = Array.from(results.current?.querySelectorAll('button') ?? []);
    const current = options.findIndex(option => option === event.target);
    if (!options.length || (current < 0 && event.target !== searchInput.current)) return;

    event.preventDefault();
    const next = event.key === 'ArrowDown'
      ? Math.min(current + 1, options.length - 1)
      : current < 0 ? options.length - 1 : current - 1;
    if (next < 0) searchInput.current?.focus();
    else options[next]?.focus();
  }

  return <section class="panel appearance" onKeyDown={navigate}>
    <h2>Appearance</h2>
    <p class="hint">Hover or use ↑ and ↓ to preview. Click or press Enter to save.</p>
    <label for="theme-search">Find a theme</label>
    <input ref={searchInput} id="theme-search" type="search" value={search} onInput={event => {
      setSearch(event.currentTarget.value);
      setLimit(pageSize);
      setPreview(undefined);
    }} />
    <ul ref={results} class="theme-results" aria-label="Themes" onMouseLeave={() => setPreview(undefined)}>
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
