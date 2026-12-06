export type CpuInfo = {
  brand: string;
  model: string;
  cores: number;
  ecores: number;
  pcores: number;
  threads: number;
  frequency: number;
};
export type CpuLoad = {
  core: number;
  load: number;
  temp: number;
}[];

export type RamInfo = {
  size: number;
  layout: {
    brand?: string;
    type?: string;
    frequency?: number;
  }[];
};
export type RamLoad = number;

export enum RaidType {
  ZERO = 0,
  ONE = 1,
}
export type StorageInfo = {
  raidType?: RaidType;
  raidLabel?: string;
  raidName?: string;
  size: number;
  virtual?: boolean;

  disks: {
    device: string;
    brand: string;
    type: string;
  }[];
}[];
export type StorageLoad = number[];

export type NetworkInfo = {
  interfaceSpeed: number;
  speedDown: number;
  speedUp: number;
  lastSpeedTest: number;
  type: string;
  publicIp: string;
};
export type NetworkLoad = {
  up: number;
  down: number;
};

export type GpuInfo = {
  layout: {
    brand: string;
    model: string;
    memory: number;
  }[];
};
export type GpuLoad = {
  layout: {
    load: number;
    memory: number;
  }[];
};

export type OsInfo = {
  platform: string;
  distro: string;
  release: string;
  kernel: string;
  arch: string;
  uptime: number;
  dash_version: string;
  dash_buildhash: string;
};

export type HardwareInfo = {
  os: OsInfo;
  cpu: CpuInfo;
  ram: RamInfo;
  storage: StorageInfo;
  network: NetworkInfo;
  gpu: GpuInfo;
};

export type Config = {
  // General
  port: number;
  running_in_docker: boolean;
  use_network_interface?: string;
  speed_test_from_path?: string;
  accept_ookla_eula: boolean;
  fs_device_filter: string[];
  fs_type_filter: string[];
  fs_virtual_mounts: string[];
  disable_integrations: boolean;

  disable_background_stats_collection: boolean;
  gpu_brand_filter: string[];
  gpu_model_filter: string[];
  enable_cpu_temps: boolean;
  cpu_temps_mode: 'max' | 'avg';

  // Data collectors and sampling
  widget_list: ('os' | 'cpu' | 'storage' | 'ram' | 'network' | 'gpu')[];
  include_public_ip: boolean;

  cpu_shown_datapoints: number;
  cpu_poll_interval: number;

  storage_poll_interval: number;

  ram_shown_datapoints: number;
  ram_poll_interval: number;

  speed_test_interval: number;
  speed_test_interval_cron?: string;
  network_shown_datapoints: number;
  network_poll_interval: number;

  gpu_shown_datapoints: number;
  gpu_poll_interval: number;

  // Overrides
  override: {
    os?: string;
    arch?: string;
    cpu_brand?: string;
    cpu_model?: string;
    cpu_cores?: number;
    cpu_threads?: number;
    cpu_frequency?: number;
    ram_brand?: string;
    ram_size?: number;
    ram_type?: string;
    ram_frequency?: number;
    network_type?: string;
    network_speed_up?: number;
    network_speed_down?: number;
    network_interface_speed?: number;
    network_public_ip?: string;
    storage_brands: Record<string, string>;
    storage_types: Record<string, string>;
    storage_sizes: Record<string, number>;
    gpu_brands: string[];
    gpu_models: string[];
    gpu_memories: number[];
  };
};

export type ServerInfo = HardwareInfo & {
  config: Config;
};
