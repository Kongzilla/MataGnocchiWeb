// Types of sw-files.mjs, for its test.
export function offlineFiles(distFiles: string[]): string[];
export function distFile(path: string): string;
export function tryWorker(code: string): Promise<{ files: string[]; takesOver: boolean }>;
