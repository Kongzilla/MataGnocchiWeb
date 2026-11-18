import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// The sprite gallery (gallery.html) is development only. `npm run dev` always serves it.
// Builds leave it out, unless VITE_GALLERY=1 (set for Netlify branch deploys and deploy previews
// in netlify.toml, never for the production site).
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
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
