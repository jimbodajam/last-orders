import { defineConfig } from 'vite';

// base './' so the build works on GitHub Pages under /<repo>/ without hard-coding the repo name.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0 },
});
