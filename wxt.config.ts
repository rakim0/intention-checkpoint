import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';

export default defineConfig({
  srcDir: 'src',
  vite: () => ({ plugins: [preact()] }),
  manifest: {
    name: 'Intention Checkpoint',
    description: 'Pause before opening a website and decide why you are there.',
    permissions: ['storage', 'unlimitedStorage', 'alarms', 'tabs', 'webNavigation', 'declarativeNetRequest'],
    host_permissions: ['http://*/*', 'https://*/*'],
    web_accessible_resources: [{ resources: ['checkpoint.html'], matches: ['http://*/*', 'https://*/*'] }],
    action: { default_title: 'Intention Checkpoint settings' },
  },
});
