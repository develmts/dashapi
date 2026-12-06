import { lstat, readFile, readlink } from 'node:fs/promises';
import os from 'node:os';
import { posix } from 'node:path';
import { CONFIG } from './config.js';

const HOST_ROOT = '/mnt/host';

export const fromHost = (path: string): string => {
  if (!CONFIG.running_in_docker || path === HOST_ROOT || path.startsWith(HOST_ROOT + '/')) {
    return path;
  }
  return path === '/' ? HOST_ROOT : posix.join(HOST_ROOT, path);
};

export const PLATFORM_IS_WINDOWS = os.platform() === 'win32';

// Resolve absolute links inside the mounted host root, including directory links.
export const readHostOsRelease = async (root = HOST_ROOT): Promise<string | undefined> => {
  for (const candidate of ['/etc/os-release', '/usr/lib/os-release']) {
    try {
      let pending = candidate.split('/').filter(Boolean);
      let resolved = '/';

      for (let links = 0; pending.length > 0;) {
        const next = posix.join(resolved, pending.shift()!);
        const mounted = posix.join(root, next);
        if (!(await lstat(mounted)).isSymbolicLink()) {
          resolved = next;
          continue;
        }
        if (++links > 32) throw new Error('Host os-release symlink chain is too long');
        const target = await readlink(mounted);
        pending = posix.resolve(resolved, target).split('/').filter(Boolean).concat(pending);
        resolved = '/';
      }

      return await readFile(posix.join(root, resolved), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.warn('Could not read host os-release:', error);
      }
    }
  }
};
