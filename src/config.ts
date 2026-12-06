/* eslint-disable @typescript-eslint/no-explicit-any */
import { Config } from './lib/common';
const numNull = (val: string | undefined): number | undefined => {
  if (val === undefined || val === '') {
    return undefined;
  }
  return +val;
};

const penv = (key: string): string | undefined => process.env[`DASHDOT_${key}`];
const lst = (item: string): string[] => (item === '' ? [] : item.split(','));
const numlst = (item: string): number[] => lst(item).map(numNull);
const kv = <T extends boolean>(
  inp: string[],
  toNum: T
): Record<string, T extends true ? number : string> =>
  Object.fromEntries(
    inp.map(p => {
      const [key, value] = p.split('=');
      if (toNum) {
        return [key, +value];
      } else {
        return [key, value];
      }
    })
  );

export const CONFIG: Config = {
  port: numNull(penv('PORT')) ?? 3001,
  running_in_docker: penv('RUNNING_IN_DOCKER') === 'true',
  accept_ookla_eula: penv('ACCEPT_OOKLA_EULA') === 'true',
  use_network_interface: penv('USE_NETWORK_INTERFACE'),
  speed_test_from_path: penv('SPEED_TEST_FROM_PATH'),
  fs_device_filter: lst(penv('FS_DEVICE_FILTER') ?? ''),
  fs_type_filter: lst(
    penv('FS_TYPE_FILTER') ??
      'cifs,9p,fuse.rclone,fuse.mergerfs,nfs4,iso9660,fuse.shfs,autofs'
  ),
  fs_virtual_mounts: lst(penv('FS_VIRTUAL_MOUNTS') ?? ''),
  disable_integrations: penv('DISABLE_INTEGRATIONS') === 'true',

  disable_background_stats_collection: penv('DISABLE_BACKGROUND_STATS_COLLECTION') === 'true',
  gpu_brand_filter: lst(penv('GPU_BRAND_FILTER') ?? ''),
  gpu_model_filter: lst(penv('GPU_MODEL_FILTER') ?? ''),
  enable_cpu_temps: penv('ENABLE_CPU_TEMPS') === 'true',
  cpu_temps_mode: (penv('CPU_TEMPS_MODE') as any) ?? 'avg',

  widget_list: lst(
    penv('WIDGET_LIST') ?? 'os,cpu,gpu,storage,ram,network'
  ) as any[],
  include_public_ip:
    (penv('INCLUDE_PUBLIC_IP') ?? String(lst(penv('NETWORK_LABEL_LIST') ?? '').includes('public_ip'))) === 'true',

  cpu_shown_datapoints: numNull(penv('CPU_SHOWN_DATAPOINTS')) ?? 20,
  cpu_poll_interval: numNull(penv('CPU_POLL_INTERVAL')) ?? 1000,

  storage_poll_interval: numNull(penv('STORAGE_POLL_INTERVAL')) ?? 60000,

  ram_shown_datapoints: numNull(penv('RAM_SHOWN_DATAPOINTS')) ?? 20,
  ram_poll_interval: numNull(penv('RAM_POLL_INTERVAL')) ?? 1000,

  speed_test_interval: numNull(penv('SPEED_TEST_INTERVAL')) ?? 60 * 4,
  speed_test_interval_cron: penv('SPEED_TEST_INTERVAL_CRON'),
  network_shown_datapoints: numNull(penv('NETWORK_SHOWN_DATAPOINTS')) ?? 20,
  network_poll_interval: numNull(penv('NETWORK_POLL_INTERVAL')) ?? 1000,

  gpu_shown_datapoints: numNull(penv('GPU_SHOWN_DATAPOINTS')) ?? 20,
  gpu_poll_interval: numNull(penv('GPU_POLL_INTERVAL')) ?? 1000,

  override: {
    os: penv('OVERRIDE_OS'),
    arch: penv('OVERRIDE_ARCH'),
    cpu_brand: penv('OVERRIDE_CPU_BRAND'),
    cpu_model: penv('OVERRIDE_CPU_MODEL'),
    cpu_cores: numNull(penv('OVERRIDE_CPU_CORES')),
    cpu_threads: numNull(penv('OVERRIDE_CPU_THREADS')),
    cpu_frequency: numNull(penv('OVERRIDE_CPU_FREQUENCY')),
    ram_brand: penv('OVERRIDE_RAM_BRAND'),
    ram_size: numNull(penv('OVERRIDE_RAM_SIZE')),
    ram_type: penv('OVERRIDE_RAM_TYPE'),
    ram_frequency: numNull(penv('OVERRIDE_RAM_FREQUENCY')),
    network_type: penv('OVERRIDE_NETWORK_TYPE'),
    network_speed_up: numNull(penv('OVERRIDE_NETWORK_SPEED_UP')),
    network_speed_down: numNull(penv('OVERRIDE_NETWORK_SPEED_DOWN')),
    network_interface_speed: numNull(penv('OVERRIDE_NETWORK_INTERFACE_SPEED')),
    network_public_ip: penv('OVERRIDE_NETWORK_PUBLIC_IP'),
    storage_brands: kv(lst(penv('OVERRIDE_STORAGE_BRANDS') ?? ''), false),
    storage_sizes: kv(lst(penv('OVERRIDE_STORAGE_SIZES') ?? ''), true),
    storage_types: kv(lst(penv('OVERRIDE_STORAGE_TYPES') ?? ''), false),
    gpu_brands: lst(penv('OVERRIDE_GPU_BRANDS') ?? ''),
    gpu_models: lst(penv('OVERRIDE_GPU_MODELS') ?? ''),
    gpu_memories: numlst(penv('OVERRIDE_GPU_MEMORIES') ?? ''),
  },
};
