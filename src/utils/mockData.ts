import type { ScannerResponse } from '@/types/network';
import { inferDeviceType } from '@/utils/classification';

const MOCK_BASE = [
  { ip: '192.168.1.1', hostname: 'Main-Router', vendor: 'TP-Link', mac: 'D8:5D:4C:11:22:33', isReachable: true },
  { ip: '192.168.1.12', hostname: 'Charles-iPhone', vendor: 'Apple', mac: 'C8:2A:14:44:55:66', isReachable: true },
  { ip: '192.168.1.18', hostname: 'Living-Room-TV', vendor: 'Samsung', mac: '64:89:9A:77:88:99', isReachable: true },
  { ip: '192.168.1.23', hostname: 'Home-MacBook', vendor: 'Apple', mac: 'F0:18:98:AA:BB:CC', isReachable: true },
  { ip: '192.168.1.41', hostname: 'Hallway-Cam', vendor: 'Google Nest', mac: '3C:84:6A:01:02:03', isReachable: true },
  { ip: '192.168.1.50', hostname: null, vendor: null, mac: '9C:2E:7A:10:20:30', isReachable: false },
];

export const createMockScan = (): ScannerResponse => ({
  networkName: 'Home Wi-Fi (Simulated)',
  scannedAt: new Date().toISOString(),
  networkInfo: {
    subnet: '192.168.1.0/24',
    gatewayIp: '192.168.1.1',
    localIp: '192.168.1.22',
    interfaceName: 'Wi-Fi',
  },
  devices: MOCK_BASE.map((item) => ({
    id: item.mac ?? item.ip,
    ip: item.ip,
    mac: item.mac,
    hostname: item.hostname,
    vendor: item.vendor,
    isReachable: item.isReachable,
    deviceType: inferDeviceType(item.hostname, item.vendor),
  })),
  partial: false,
});
