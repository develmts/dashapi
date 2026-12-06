import type { OsInfo } from '../lib/common/index.js';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseEnv, promisify } from 'node:util';
import * as si from 'systeminformation';
import { CONFIG } from '../config.js';
import { readHostOsRelease } from '../utils.js';

const exec = promisify(execFile);

export default {
  static: async (): Promise<OsInfo> => {
    const osInfo = await si.osInfo();
    const hostRelease = CONFIG.running_in_docker ? await readHostOsRelease() : undefined;
    const host = hostRelease ? parseEnv(hostRelease) : undefined;

    const versionFile = new URL('../../version.json', import.meta.url);
    const buildInfo = await readFile(versionFile, 'utf8')
      .then(data => JSON.parse(data))
      .catch(() => ({}));
    const buildhash = buildInfo.buildhash ?? await exec('git', ['rev-parse', 'HEAD'])
      .then(({ stdout }) => stdout.trim())
      .catch(() => undefined);

    return {
      arch: osInfo.arch,
      distro: host?.NAME || host?.PRETTY_NAME || osInfo.distro,
      kernel: osInfo.kernel,
      platform: osInfo.platform,
      release: host?.VERSION_ID || host?.VERSION ||
        (osInfo.release === 'unknown' ? osInfo.build || 'unknown' : osInfo.release),
      uptime: 0,
      dash_version: buildInfo.version ?? 'unknown',
      dash_buildhash: buildhash,
    };
  },
};
