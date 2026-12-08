// Starts Vitest (`npm test`, `npm run test:watch`) from the project's real path, passing its
// arguments on.
//
// On Windows the working directory can carry a lower-case drive letter (VS Code opens the folder as
// `e:\...`). Vitest upper-cases the one in its root, whatever the config says, so the test files
// imported `vitest` from a second path, got a second copy of it without the runner's state, and
// every file failed at its first `describe` ("reading 'config'"). The native real path has the drive
// letter in upper case, so loading Vitest from it gives both the same path.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = realpathSync.native(fileURLToPath(new URL('..', import.meta.url)));
process.chdir(root);
await import(pathToFileURL(join(root, 'node_modules/vitest/vitest.mjs')).href);
