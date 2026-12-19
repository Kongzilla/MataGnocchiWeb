import { describe, expect, it } from 'vitest';
import { distFile, offlineFiles, tryWorker } from '../../scripts/sw-files.mjs';

// What the offline copy holds (spec 9.7), from the files of a build.

describe('offlineFiles', () => {
  it('the page as "/", and what the game needs, as served paths', () => {
    const dist = [
      'index.html',
      'gallery.html',
      'og-image.png',
      'sw.js',
      'assets\\main-a.js',
      'favicon.svg',
      'manifest.webmanifest',
    ];
    expect(offlineFiles(dist)).toEqual(['/', '/assets/main-a.js', '/favicon.svg', '/manifest.webmanifest']);
  });

  it("leaves out the gallery's own script (its page comes from the internet)", () => {
    expect(offlineFiles(['index.html', 'assets/gallery-b.js', 'assets/panel-c.js'])).toEqual([
      '/',
      '/assets/panel-c.js',
    ]);
  });

  it('distFile: the file of a served path', () => {
    expect(distFile('/')).toBe('index.html');
    expect(distFile('/assets/main-a.js')).toBe('assets/main-a.js');
  });
});

describe('tryWorker: what a built worker does when it installs', () => {
  it('lists the files it downloads', async () => {
    const code = `self.addEventListener('install', (e) => e.waitUntil(Promise.all(['/', '/a.js'].map((f) => fetch(f)))));`;
    expect(await tryWorker(code)).toEqual({ files: ['/', '/a.js'], takesOver: false });
  });

  it('tells the off switch, which downloads nothing and takes over at once', async () => {
    const code = `self.addEventListener('install', () => self.skipWaiting());`;
    expect(await tryWorker(code)).toEqual({ files: [], takesOver: true });
  });
});
