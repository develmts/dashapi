import cron from 'node-cron';
import { catchError, defer, EMPTY, exhaustMap, map, Observable, ReplaySubject, share, timer } from 'rxjs';
import { CONFIG } from './config.js';
import getCpuInfo from './data/cpu.js';
import getGpuInfo from './data/gpu.js';
import getNetworkInfo from './data/network.js';
import getRamInfo from './data/ram.js';
import getStorageInfo from './data/storage/index.js';
import { loadInfo } from './static-info.js';

const sample = <T>(name: string, factory: () => Promise<T>) =>
  defer(factory).pipe(catchError(error => {
    console.warn(`Could not collect ${name}:`, error);
    return EMPTY;
  }));

const createBufferedInterval = <T>(
  name: string,
  enabled: boolean,
  bufferSize: number,
  intervalMs: number,
  factory: () => Promise<T>,
): Observable<T> => {
  if (!enabled) return EMPTY;

  const values = timer(0, intervalMs).pipe(
    exhaustMap(() => sample(name, factory)),
    share({ connector: () => new ReplaySubject<T>(bufferSize) }),
  );
  if (!CONFIG.disable_background_stats_collection) values.subscribe();
  return values;
};

const getSpeedTestSchedule = (): Observable<void> => {
  const expression = CONFIG.speed_test_interval_cron;
  if (expression && cron.validate(expression)) {
    return new Observable<void>(subscriber => {
      const job = cron.schedule(expression, () => subscriber.next());
      return () => { void job.destroy(); };
    });
  }
  if (expression) console.warn('Invalid speed test cron expression, using the configured interval');
  const intervalMs = CONFIG.speed_test_interval * 60 * 1000;
  return timer(intervalMs, intervalMs).pipe(map(() => undefined));
};

export const getDynamicServerInfo = () => {
  const enabled = (name: typeof CONFIG.widget_list[number]) => CONFIG.widget_list.includes(name);

  const speedTest: Observable<void> = enabled('network') ? getSpeedTestSchedule().pipe(
    exhaustMap(() => sample('speed test', () => loadInfo('network', getNetworkInfo.speedTest, true))),
  ) : EMPTY;

  return {
    cpu: createBufferedInterval(
      'CPU', enabled('cpu'), CONFIG.cpu_shown_datapoints, CONFIG.cpu_poll_interval, getCpuInfo.dynamic,
    ),
    ram: createBufferedInterval(
      'RAM', enabled('ram'), CONFIG.ram_shown_datapoints, CONFIG.ram_poll_interval, getRamInfo.dynamic,
    ),
    storage: createBufferedInterval(
      'storage', enabled('storage'), 1, CONFIG.storage_poll_interval, getStorageInfo.dynamic,
    ),
    network: createBufferedInterval(
      'network', enabled('network'), CONFIG.network_shown_datapoints, CONFIG.network_poll_interval, getNetworkInfo.dynamic,
    ),
    gpu: createBufferedInterval(
      'GPU', enabled('gpu'), CONFIG.gpu_shown_datapoints, CONFIG.gpu_poll_interval, getGpuInfo.dynamic,
    ),
    speedTest,
  };
};
