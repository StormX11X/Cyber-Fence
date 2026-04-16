import { normalizeMac } from '@/utils/id';

import type { FingerprintQuality, NetworkFingerprint } from '@/types/access';

export interface FingerprintInput {
  networkName?: string;
  ssid?: string;
  bssid?: string | null;
  gatewayIp?: string;
  subnet?: string;
  localIp?: string;
  connectionType?: string;
}

const PRIVATE_IP_PATTERN = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/;

const normalizeText = (value?: string | null) => value?.trim().toLowerCase() || undefined;

const normalizeNetworkName = (value?: string) => {
  if (!value) return undefined;
  return value.trim().replace(/\s+/g, ' ');
};

const guessSubnetFromLocalIp = (localIp?: string) => {
  if (!localIp || !PRIVATE_IP_PATTERN.test(localIp)) return undefined;
  const octets = localIp.split('.');
  if (octets.length !== 4) return undefined;
  return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
};

const fnv1aHash = (value: string) => {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
};

const qualityFromFields = (fieldsUsed: string[]): FingerprintQuality => {
  const hasBssid = fieldsUsed.includes('bssid');
  const hasGateway = fieldsUsed.includes('gateway');
  const hasSubnet = fieldsUsed.includes('subnet');
  const hasSsid = fieldsUsed.includes('ssid');

  if (hasBssid && (hasGateway || hasSubnet)) return 'high';
  if ((hasGateway && hasSubnet) || (hasSsid && hasGateway)) return 'medium';
  return 'low';
};

export const isLikelyPrivateNetwork = (input: Partial<NetworkFingerprint>) => {
  const type = input.connectionType?.toLowerCase();
  const hasPrivateGateway = input.gatewayIp ? PRIVATE_IP_PATTERN.test(input.gatewayIp) : false;
  const hasPrivateLocalIp = input.localIp ? PRIVATE_IP_PATTERN.test(input.localIp) : false;
  const hasPrivateSubnet = input.subnet ? PRIVATE_IP_PATTERN.test(input.subnet) : false;

  if (type && type !== 'wifi') return false;
  return hasPrivateGateway || hasPrivateLocalIp || hasPrivateSubnet;
};

export const buildNetworkFingerprint = (input: FingerprintInput): NetworkFingerprint => {
  const normalizedBssid = normalizeMac(input.bssid);
  const normalizedSsid = normalizeNetworkName(input.ssid) ?? normalizeNetworkName(input.networkName);
  const normalizedGateway = normalizeText(input.gatewayIp);
  const normalizedLocalIp = normalizeText(input.localIp);
  const normalizedSubnet = normalizeText(input.subnet) ?? guessSubnetFromLocalIp(normalizedLocalIp);
  const normalizedType = normalizeText(input.connectionType);

  const fieldsUsed: string[] = [];
  const hashParts: string[] = [];

  if (normalizedSsid) {
    fieldsUsed.push('ssid');
    hashParts.push(`ssid:${normalizedSsid}`);
  }
  if (normalizedBssid) {
    fieldsUsed.push('bssid');
    hashParts.push(`bssid:${normalizedBssid.toLowerCase()}`);
  }
  if (normalizedGateway) {
    fieldsUsed.push('gateway');
    hashParts.push(`gateway:${normalizedGateway}`);
  }
  if (normalizedSubnet) {
    fieldsUsed.push('subnet');
    hashParts.push(`subnet:${normalizedSubnet}`);
  }
  if (normalizedType) {
    fieldsUsed.push('type');
    hashParts.push(`type:${normalizedType}`);
  }

  if (!hashParts.length && normalizedLocalIp) {
    const prefix = normalizedLocalIp.split('.').slice(0, 3).join('.');
    fieldsUsed.push('localPrefix');
    hashParts.push(`localPrefix:${prefix}`);
  }

  if (!hashParts.length) {
    fieldsUsed.push('fallback');
    hashParts.push('fallback:unknown-network');
  }

  const fingerprintHash = fnv1aHash(hashParts.join('|'));

  return {
    networkName: normalizeNetworkName(input.networkName) ?? normalizedSsid ?? 'Current Network',
    ssid: normalizedSsid,
    bssid: normalizedBssid,
    gatewayIp: normalizedGateway,
    subnet: normalizedSubnet,
    localIp: normalizedLocalIp,
    connectionType: normalizedType,
    fingerprintHash,
    quality: qualityFromFields(fieldsUsed),
    fieldsUsed,
  };
};
