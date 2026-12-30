import { useEffect, useRef, useState } from 'preact/hooks';
import { saveTheme, themeColors, themeNames, themeShade, useTheme } from './theme';
import './picker.css';

export function ThemePicker() {
  const dialog = useRef<HTMLDialogElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string>();
  const theme = useTheme(preview);
  const [shade, setShade] = useState<'light' | 'dark'>('light');
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);
  const query = search.trim().toLowerCase();
  const matching = ['', ...themeNames].filter(name =>
    (name || 'System default').toLowerCase().includes(query) &&
    (!name || themeShade(name) === shade));
  const active = preview === undefined ? -1 : matching.indexOf(preview);

  useEffect(() => {
    if (!open) return;
    function focusSearch(event: KeyboardEvent) {
      const input = searchInput.current;
      if (!dialog.current?.open || !input || event.target === input || event.defaultPrevented ||
          event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
          event.key.length !== 1 || event.key === ' ') return;
      // Let the browser insert the original keystroke, including Shift and accents.
      input.focus();
    }
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, [open]);

  async function choose(name: string) {
    setError(false);
    try {
      await saveTheme(name);
      dialog.current?.close();
    } catch {
      setError(true);
    }
  }

  function navigate(event: KeyboardEvent) {
    if (event.isComposing || !matching.length) return;
    if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      void choose(matching[active]);
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = active < 0 ? (step === 1 ? 0 : matching.length - 1)
      : (active + step + matching.length) % matching.length;
    setPreview(matching[next]);
    results.current?.children[next]?.scrollIntoView({ block: 'nearest' });
  }

  return <section class="panel appearance">
    <button type="button" class="quiet theme-preview-button" aria-label="Choose theme"
      aria-haspopup="dialog" aria-describedby="current-theme-name" onClick={() => {
        setSearch('');
        setShade(themeShade(theme) ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
        setError(false);
        dialog.current?.showModal();
        setOpen(true);
        searchInput.current?.focus();
      }}>
      <span class="theme-preview-header">
        <strong id="current-theme-name">{theme || 'System default'}</strong>
        <span>Choose theme</span>
      </span>
      <span class="theme-checkpoint-preview" aria-hidden="true">
        <span class="site-label">reddit.com</span>
        <strong>Why are you here?</strong>
        <span class="theme-preview-intention">I’m looking for a specific thread.</span>
        <span class="theme-preview-actions">
          <span>Go back</span>
          <span>Continue</span>
        </span>
      </span>
    </button>
    <dialog ref={dialog} class="theme-dialog" aria-label="Choose theme" onClick={event => {
      const modal = event.currentTarget;
      if (event.target !== modal) return;
      const { left, right, top, bottom } = modal.getBoundingClientRect();
      if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) {
        modal.close();
      }
    }} onKeyDown={event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dialog.current?.close();
      }
    }} onClose={() => {
      setOpen(false);
      setPreview(undefined);
    }}>
      <div class="theme-command-bar">
        <input ref={searchInput} type="search" role="combobox" aria-label="Find a theme"
          aria-expanded={open} aria-controls="theme-results" aria-autocomplete="list"
          aria-activedescendant={active < 0 ? undefined : 'theme-option-' + active}
          placeholder="Search themes…" value={search} onKeyDown={navigate} onInput={event => {
            setSearch(event.currentTarget.value);
            setPreview(undefined);
            results.current?.scrollTo(0, 0);
          }} />
        <div class="theme-shade-toggle" data-shade={shade} role="group" aria-label="Light or dark">
          {([['light', 'Light themes'], ['dark', 'Dark themes']] as const)
            .map(([value, label]) => <button key={value} type="button" class="quiet" aria-label={label}
              aria-pressed={shade === value} title={label} onClick={() => {
                setShade(value);
                setPreview(undefined);
                results.current?.scrollTo(0, 0);
              }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  {value === 'light' ? <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5" />
                  </> : <path d="M20.5 14A8.7 8.7 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z" />}
                </svg>
              </button>)}
        </div>
        <button class="quiet" onClick={() => dialog.current?.close()} aria-label="Close theme picker">Esc</button>
      </div>
      <ul ref={results} id="theme-results" class="theme-results" role="listbox" aria-label="Themes">
        {open && matching.map((name, index) => {
          const palette = themeColors(name);
          return <li key={name} id={'theme-option-' + index} class="theme-option" role="option"
            aria-selected={index === active} aria-label={name || 'System default'}
            onMouseMove={() => { if (name !== preview) setPreview(name); }}
            onMouseDown={event => event.preventDefault()} onClick={() => void choose(name)}>
            <span>{name || 'System default'}</span>
            <span class="theme-option-end" aria-hidden="true">
              {name === theme && '✓'}
              {palette && <span class="theme-swatches">
                {[...new Set(Object.values(palette))].map(color =>
                  <span key={color} style={{ backgroundColor: '#' + color }} />)}
              </span>}
            </span>
          </li>;
        })}
      </ul>
      {!matching.length && <p class="theme-command-status">No matching themes.</p>}
      {error && <p class="error" role="alert">Could not save the theme.</p>}
      <div class="theme-command-status"><kbd>↑</kbd> <kbd>↓</kbd> Preview <kbd>Enter</kbd> Apply <kbd>Esc</kbd> Close</div>
    </dialog>
  </section>;
}
