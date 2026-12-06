import { deepStrictEqual, equal } from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { CONFIG } from '../src/config.js';
import network from '../src/data/network.js';
import { readHostOsRelease } from '../src/utils.js';

test('speed test files report bits per second and honor the public IP setting', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dashapi-speedtest-'));
  const previous = { path: CONFIG.speed_test_from_path, includeIp: CONFIG.include_public_ip };
  try {
    CONFIG.speed_test_from_path = join(directory, 'speedtest.json');
    for (const [unit, includeIp, factor] of [['bit', false, 1], ['byte', true, 8]] as const) {
      CONFIG.include_public_ip = includeIp;
      await writeFile(CONFIG.speed_test_from_path, JSON.stringify({
        unit, speedDown: 150, speedUp: 50, publicIp: '192.0.2.1',
      }));
      const { speedDown, speedUp, publicIp } = await network.speedTest();
      deepStrictEqual(
        { speedDown, speedUp, publicIp },
        { speedDown: 150 * factor, speedUp: 50 * factor, publicIp: includeIp ? '192.0.2.1' : undefined },
      );
    }
  } finally {
    CONFIG.speed_test_from_path = previous.path;
    CONFIG.include_public_ip = previous.includeIp;
    await rm(directory, { recursive: true, force: true });
  }
});

test('host OS detection falls back to usr/lib/os-release and resolves host links', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'dashapi-host-'));
  try {
    equal(await readHostOsRelease(directory), undefined);
    await mkdir(join(directory, 'usr', 'lib'), { recursive: true });
    await writeFile(join(directory, 'usr', 'lib', 'os-release'), 'NAME="Host distribution"\n');
    equal(await readHostOsRelease(directory), 'NAME="Host distribution"\n');

    await mkdir(join(directory, 'etc'));
    await writeFile(join(directory, 'custom-release'), 'NAME="Host override"\n');
    if (process.platform !== 'win32') {
      await symlink('/custom-release', join(directory, 'etc', 'os-release'));
      equal(await readHostOsRelease(directory), 'NAME="Host override"\n');
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
