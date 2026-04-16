import * as Network from 'expo-network';

import type { NetworkFingerprint } from '@/types/access';
import type { ScanSnapshot } from '@/types/network';
import { buildNetworkFingerprint, isLikelyPrivateNetwork } from '@/utils/networkFingerprint';

export interface DetectCurrentNetworkResult {
  fingerprint?: NetworkFingerprint;
  isLikelyPrivateNetwork: boolean;
  warning?: string;
}

const toConnectionType = (value?: string) => {
  if (!value) return undefined;
  const normalized = value.toLowerCase();
  if (normalized.includes('wifi')) return 'wifi';
  if (normalized.includes('cellular')) return 'cellular';
  if (normalized.includes('ethernet')) return 'ethernet';
  return normalized;
};

export const detectCurrentNetwork = async (scan?: ScanSnapshot): Promise<DetectCurrentNetworkResult> => {
  try {
    const networkState = await Network.getNetworkStateAsync();
    const connectionType = toConnectionType(networkState.type);

    if (!networkState.isConnected) {
      return {
        isLikelyPrivateNetwork: false,
        warning: 'No active network connection detected.',
      };
    }

    let localIp: string | undefined;
    try {
      localIp = await Network.getIpAddressAsync();
    } catch {
      localIp = undefined;
    }

    const fingerprint = buildNetworkFingerprint({
      networkName: scan?.networkName,
      ssid: scan?.networkName,
      gatewayIp: scan?.networkInfo?.gatewayIp,
      subnet: scan?.networkInfo?.subnet,
      localIp: scan?.networkInfo?.localIp ?? localIp,
      connectionType,
    });

    const likelyPrivate = isLikelyPrivateNetwork(fingerprint);
    const warning =
      fingerprint.quality === 'low'
        ? 'We could not fully identify this network yet. You can still continue with limited detection.'
        : undefined;

    return {
      fingerprint,
      isLikelyPrivateNetwork: likelyPrivate,
      warning,
    };
  } catch (error) {
    return {
      isLikelyPrivateNetwork: false,
      warning: error instanceof Error ? error.message : 'Unable to detect network details.',
    };
  }
};
