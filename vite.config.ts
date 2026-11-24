import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The sprite gallery (gallery.html) and the debug tools are development only. `npm run dev`
// always serves them. Builds leave them out, unless VITE_GALLERY=1 (set for Netlify branch
// deploys and deploy previews in netlify.toml, never for the production site). The debug tools
// are switched in src/main.ts; scripts/check-build.mjs checks the result after each build.
const withGallery = process.env.VITE_GALLERY === '1';
const page = (file: string) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  build: {
    rolldownOptions: {
      input: {
        main: page('./index.html'),
        ...(withGallery ? { gallery: page('./gallery.html') } : {}),
      },
    },
  },
  test: {
    // On Windows the working directory can carry a lower-case drive letter (VS Code opens the
    // folder as `e:\...`). Vitest's default root is the native real path (`E:\...`), so the test
    // files imported `vitest` from a second path, got a second copy of it without the runner's
    // state, and every file failed at its first `describe`. The config's own path matches the
    // runner's.
    root: page('.'),
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
