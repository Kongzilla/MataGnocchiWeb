// The part of a service worker's global scope in use. TypeScript's own types for it (the WebWorker
// library) clash with the page's (DOM), which the rest of the project needs.

interface ExtendableEvent {
  waitUntil(work: Promise<unknown>): void;
}

interface FetchEvent extends ExtendableEvent {
  request: Request;
  respondWith(response: Promise<Response>): void;
}

export interface WorkerScope {
  addEventListener(type: 'install' | 'activate', run: (e: ExtendableEvent) => void): void;
  addEventListener(type: 'fetch', run: (e: FetchEvent) => void): void;
  addEventListener(type: 'message', run: (e: { data: unknown }) => void): void;
  location: { origin: string };
  registration: { unregister(): Promise<boolean> };
  skipWaiting(): Promise<void>;
}

export const scope = globalThis as unknown as WorkerScope;
