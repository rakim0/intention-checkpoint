import { render } from 'preact';
import { useTheme } from '../../features/themes/theme';
import { settingsTabs } from '../../shared/settings-tabs';
import '../../shared/style.css';
import './popup.css';

function App() {
  useTheme();

  return <main class="toolbar-popup">
    <header class="brand">
      <span class="brand-mark" aria-hidden="true">II</span> Intention Checkpoint
    </header>
    <nav aria-label="Settings">
      {settingsTabs.map(([id, label]) => (
        <a key={id} href={'/options.html#' + id} target="_blank" rel="noopener">
          {label}<span aria-hidden="true">↗</span>
        </a>
      ))}
    </nav>
  </main>;
}

render(<App />, document.getElementById('app')!);
