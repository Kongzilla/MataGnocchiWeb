import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The sprite gallery (gallery.html) and the debug tools are development only. `npm run dev`
// always serves them. Builds leave them out, unless VITE_GALLERY=1 (set for Netlify branch
// deploys and deploy previews in netlify.toml, never for the production site). The debug tools
// are switched in src/main.ts; scripts/check-build.mjs checks the result after each build.
const withGallery = process.env.VITE_GALLERY === '1';
// SW_OFF=1: the off switch of the offline copy (spec 9.7, docs/mobile-app.md). scripts/make-sw.mjs then
// writes the worker that removes itself, and the page doesn't register one.
const swOff = process.env.SW_OFF === '1';
const page = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  define: { __SW_OFF__: JSON.stringify(swOff) },
  build: {
    rolldownOptions: {
      input: {
        main: page('./index.html'),
        ...(withGallery ? { gallery: page('./gallery.html') } : {}),
      },
    },
  },
  test: {
    // Started through scripts/run-vitest.mjs (the drive letter's case on Windows).
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
