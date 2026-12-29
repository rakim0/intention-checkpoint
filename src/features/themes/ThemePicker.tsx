import { useState } from 'preact/hooks';
import { saveTheme, themeNames, useTheme } from './theme';

export function ThemePicker() {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matching = themeNames.filter(name => name === theme || name.toLowerCase().includes(query));

  return <section class="panel appearance">
    <h2>Appearance</h2>
    <div class="field-grid">
      <div>
        <label for="theme-search">Find a theme</label>
        <input id="theme-search" type="search" value={search}
          onInput={event => setSearch(event.currentTarget.value)} />
      </div>
      <div>
        <label for="extension-theme">Theme</label>
        <select id="extension-theme" value={theme} onChange={event => {
          setError(false);
          void saveTheme(event.currentTarget.value).catch(() => setError(true));
        }}>
          <option value="">System default</option>
          {matching.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
    </div>
    {error && <p class="error" role="alert">Could not save the theme.</p>}
  </section>;
}
