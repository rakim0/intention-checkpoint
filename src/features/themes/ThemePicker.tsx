import { useRef, useState } from 'preact/hooks';
import { saveTheme, themeColors, themeNames, themeShade, useTheme } from './theme';
import './picker.css';

const pageSize = 12;

export function ThemePicker() {
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const [preview, setPreview] = useState<string>();
  const theme = useTheme(preview);
  const [shade, setShade] = useState('all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matching = ['', ...themeNames].filter(name =>
    (name || 'System default').toLowerCase().includes(query) &&
    (shade === 'all' || themeShade(name) === shade));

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

  return <section class="panel appearance">
    <div class="heading">
      <div><h2>Appearance</h2><p class="muted">{theme || 'System default'}</p></div>
      <button class="secondary" onClick={() => {
        dialog.current?.showModal();
        searchInput.current?.focus();
      }}>Choose theme</button>
    </div>
    <dialog ref={dialog} class="panel theme-dialog" aria-labelledby="theme-dialog-title"
      onKeyDown={navigate} onClose={() => setPreview(undefined)}>
      <div class="heading">
        <h2 id="theme-dialog-title">Choose theme</h2>
        <button class="quiet" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <p class="hint">Hover or use ↑ and ↓ to preview. Click or press Enter to save.</p>
      <div class="field-grid">
        <div>
          <label for="theme-search">Find a theme</label>
          <input ref={searchInput} id="theme-search" type="search" value={search} onInput={event => {
            setSearch(event.currentTarget.value);
            setLimit(pageSize);
            setPreview(undefined);
          }} />
        </div>
        <div>
          <label for="theme-shade">Light or dark</label>
          <select id="theme-shade" value={shade} onChange={event => {
            setShade(event.currentTarget.value);
            setLimit(pageSize);
            setPreview(undefined);
          }}>
            <option value="all">All themes</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </div>
      <div class="theme-dialog-results">
        <ul ref={results} class="theme-results" aria-label="Themes" onMouseLeave={() => setPreview(undefined)}>
          {matching.slice(0, limit).map(name => {
            const palette = themeColors(name);
            const chipColors = palette && {
              '--chip-background': '#' + palette.background,
              '--chip-foreground': '#' + palette.foreground,
              '--chip-accent': '#' + palette.accent,
            };
            return <li key={name}>
              <button type="button" class="theme-option" style={chipColors} aria-pressed={name === theme}
                onMouseEnter={() => setPreview(name)} onFocus={() => setPreview(name)}
                onBlur={() => setPreview(undefined)} onClick={() => void choose(name)}>
                <span>{name || 'System default'}</span>
                {name === theme && <span aria-hidden="true" class="theme-selected">✓</span>}
              </button>
            </li>;
          })}
        </ul>
        {!matching.length && <p class="hint">No matching themes.</p>}
        {matching.length > limit && <button class="secondary" onClick={() => setLimit(limit + pageSize)}>Show more themes</button>}
      </div>
      {error && <p class="error" role="alert">Could not save the theme.</p>}
    </dialog>
  </section>;
}
