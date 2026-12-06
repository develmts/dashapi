import { capFirst, NetworkInfo, NetworkLoad } from '../lib/common/index.js';
import { exec as cexec } from 'child_process';
import fs from 'fs';
import * as si from 'systeminformation';
import { promisify } from 'util';
import { CONFIG } from '../config.js';
import { NET_INTERFACE_PATH } from '../setup.js';
import { PLATFORM_IS_WINDOWS } from '../utils.js';
import { run as runSpeedTest } from './speedTest.js'

const exec = promisify(cexec);

const commandExists = async (command: string): Promise<boolean> => {
  try {
    const { stdout, stderr } = await exec(
      `${PLATFORM_IS_WINDOWS ? 'where' : 'which'} ${command}`
    );
    return stderr === '' && stdout.trim() !== '';
  } catch (e) {
    return false;
  }
};

let [lastRx, lastTx, lastTs] = [0, 0, 0];

export default {
  dynamic: async (): Promise<NetworkLoad> => {
    if (NET_INTERFACE_PATH) {
      const { stdout } = await exec(
        `cat ${NET_INTERFACE_PATH}/statistics/rx_bytes;` +
          `cat ${NET_INTERFACE_PATH}/statistics/tx_bytes;`
      );
      const [rx, tx] = stdout.trim().split(/\s+/).map(Number);
      if (!Number.isFinite(rx) || !Number.isFinite(tx)) {
        throw new Error('Could not read network counters');
      }
      const thisTs = performance.now();
      const dividend = (thisTs - lastTs) / 1000;

      const result =
        lastTs === 0
          ? {
              up: 0,
              down: 0,
            }
          : {
              up: (tx - lastTx) / dividend,
              down: (rx - lastRx) / dividend,
            };

      lastRx = rx;
      lastTx = tx;
      lastTs = thisTs;

      return result;
    } else {
      const networkStats = (await si.networkStats(CONFIG.use_network_interface))[0];
      if (!networkStats) throw new Error('Could not get network stats');

      return {
        up: networkStats.tx_sec ?? 0,
        down: networkStats.rx_sec ?? 0,
      };
    }
  },
  static: async (): Promise<Partial<NetworkInfo>> => {
    if (NET_INTERFACE_PATH) {
      const isWireless = fs.existsSync(`${NET_INTERFACE_PATH}/wireless`);
      const isBridge = fs.existsSync(`${NET_INTERFACE_PATH}/bridge`);
      const isBond = fs.existsSync(`${NET_INTERFACE_PATH}/bonding`);
      const isTap = fs.existsSync(`${NET_INTERFACE_PATH}/tun_flags`);

      const net: Partial<NetworkInfo> = {
        type: isWireless
          ? 'Wireless'
          : isBridge
          ? 'Bridge'
          : isBond
          ? 'Bond'
          : isTap
          ? 'TAP'
          : 'Wired',
      };

      // Wireless networks have no fixed Interface speed
      if (!isWireless) {
        try {
          const { stdout } = await exec(`cat ${NET_INTERFACE_PATH}/speed`);
          const numValue = Number(stdout.trim());

          net.interfaceSpeed =
            isNaN(numValue) || numValue === -1 ? 0 : numValue;
        } catch (e) {
          console.warn(e);

          net.interfaceSpeed = 0;
        }
      }

      return net;
    } else {
      const networkInfo = await si.networkInterfaces();
      const defaultNet = CONFIG.use_network_interface
        ? networkInfo.find(net => net.iface === CONFIG.use_network_interface || net.ifaceName === CONFIG.use_network_interface)
        : networkInfo.find(net => net.default);
      if (!defaultNet) return {};

      return {
        type: defaultNet.type ? capFirst(defaultNet.type) : undefined,
        interfaceSpeed: defaultNet.speed ?? undefined,
      };
    }
  },
  speedTest: async (printResult = false): Promise<Partial<NetworkInfo>> => {
    let usedRunner: string;
    const startMsSinceEpoch = Date.now().valueOf();
    let result :  Partial<NetworkInfo> = {
      speedDown: -1,
      speedUp: -1,
      publicIp:  undefined,
    };
    if (CONFIG.speed_test_from_path) {
      usedRunner = 'file';
      const json = JSON.parse(
        fs.readFileSync(CONFIG.speed_test_from_path, 'utf-8')
      );

      const unit = json.unit ?? 'bit';

      if (unit !== 'bit' && unit !== 'byte')
        throw new Error(
          "You can only use 'bit' or 'byte' as a unit for your speed-test results"
        );

      result = {
        speedDown: json.speedDown * (unit === 'bit' ? 1 : 8),
        speedUp: json.speedUp * (unit === 'bit' ? 1 : 8),
        publicIp: CONFIG.include_public_ip
          ? json.publicIp
          : undefined,
      };
    } else{
      let speedTest = await runSpeedTest()
      result = {
        speedDown: speedTest.downloadResult.speed * 1024 * 1024, 
        speedUp: speedTest.uploadResult.speed * 1024 * 1024,
        publicIp:  speedTest.client.ip,
      }
    }
    // } else if (CONFIG.accept_ookla_eula && (await commandExists('speedtest'))) {
    //   usedRunner = 'ookla';
    //   const { stdout } = await exec(
    //     'speedtest --accept-license --accept-gdpr -f json'
    //   );
    //   const json = JSON.parse(stdout);

    //   result = {
    //     speedDown: json.download.bandwidth * 8,
    //     speedUp: json.upload.bandwidth * 8,
    //     publicIp: CONFIG.include_public_ip
    //       ? json.interface.externalIp
    //       : undefined,
    //   };
    // } else if (await commandExists('speedtest-cli')) {
    //   usedRunner = 'speedtest-cli';
    //   const { stdout } = await exec('speedtest-cli --json --secure');
    //   const json = JSON.parse(stdout);

    //   result = {
    //     speedDown: json.download,
    //     speedUp: json.upload,
    //     publicIp: CONFIG.include_public_ip
    //       ? json.client.ip
    //       : undefined,
    //   };
    // } else {
    //   throw new Error(dedent`
    //     There is no speedtest module installed - please use one of the following:
    //     - speedtest: https://www.speedtest.net/apps/cli
    //     - speedtest-cli: https://github.com/sivel/speedtest-cli

    //     Or alternatively, provide a local file with speedtest results,
    //     using DASHDOT_SPEEDTEST_FROM_PATH.
  
    //     For more help on how to setup dashdot, look here:
    //     https://getdashdot.com/docs/installation/from-source
    //   `);
    // }

    // if (printResult) {
    //   console.log(`Speed-test completed successfully [${usedRunner}]`, result);
    // }

    result.lastSpeedTest = startMsSinceEpoch;

    return result;
  },
};
