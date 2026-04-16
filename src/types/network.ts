export type DeviceType = 'phone' | 'tablet' | 'laptop' | 'tv' | 'router' | 'printer' | 'iot' | 'unknown';

export type DeviceStatus = 'known' | 'unknown' | 'new';

export type RecommendationSeverity = 'info' | 'warning' | 'danger';

export type DataSourceLabel = 'scanner' | 'mock';

export interface NetworkInfo {
  subnet?: string;
  gatewayIp?: string;
  localIp?: string;
  interfaceName?: string;
}

export interface DiscoveredDevice {
  id: string;
  ip: string;
  mac?: string | null;
  hostname?: string | null;
  vendor?: string | null;
  deviceType: DeviceType;
  isReachable: boolean;
}

export interface DeviceProfile {
  key: string;
  trusted: boolean;
  nickname?: string;
  notes?: string;
  firstSeen: string;
  lastSeen: string;
}

export interface EnrichedDevice extends DiscoveredDevice {
  profileKey: string;
  status: DeviceStatus;
  nickname?: string;
  notes?: string;
  trusted: boolean;
  firstSeen: string;
  lastSeen: string;
  displayName: string;
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  severity: RecommendationSeverity;
}

export interface ScanSummary {
  totalDevices: number;
  knownDevices: number;
  unknownDevices: number;
  potentialIssues: number;
}

export interface ScanSnapshot {
  id: string;
  networkName: string;
  scannedAt: string;
  devices: EnrichedDevice[];
  partial?: boolean;
  networkInfo?: NetworkInfo;
  healthScore: number;
  diagnosis: string;
  summary: ScanSummary;
  recommendations: Recommendation[];
  source: DataSourceLabel;
}

export interface ScannerResponse {
  networkName: string;
  scannedAt: string;
  devices: DiscoveredDevice[];
  networkInfo?: NetworkInfo;
  partial?: boolean;
}

export type SpeedTestSource = 'real' | 'simulated';

export interface SpeedTestResult {
  pingMs: number;
  downloadMbps: number;
  uploadMbps: number;
  interpretation: string;
  testedAt: string;
  source: SpeedTestSource;
}

export interface SpeedTestState {
  status: 'idle' | 'running' | 'complete' | 'failed';
  stageLabel?: string;
  progress: number;
  result?: SpeedTestResult;
  error?: string;
  warning?: string;
}
