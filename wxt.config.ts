import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'CleanTok',
    description:
      'Open-source, 100% local 3-in-1 tool to safely clean TikTok Likes, Favorites (All Posts & Per Collection), and Reposts.',
    permissions: ['sidePanel', 'storage', 'activeTab'],
    host_permissions: ['https://www.tiktok.com/*'],
    action: {
      default_title: 'Open CleanTok Side Panel',
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
});
