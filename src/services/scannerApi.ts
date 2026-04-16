import Constants from 'expo-constants';

import type { ScannerResponse } from '@/types/network';
import { createMockScan } from '@/utils/mockData';

const SCANNER_PORT = 4111;
const REQUEST_TIMEOUT_MS = 12000;
const LOCAL_ONLY_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1']);

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const normalize = (value: string) => stripTrailingSlash(value.trim());
const hostOf = (value: string) => {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return undefined;
  }
};

const safeHostFromExpo = () => {
  const configHost = Constants.expoConfig?.hostUri;
  if (configHost) return configHost.split(':')[0];

  const manifestHost = (Constants as Record<string, any>)?.manifest2?.extra?.expoGo?.debuggerHost as string | undefined;
  if (manifestHost) return manifestHost.split(':')[0];

  return undefined;
};

export const getDefaultScannerBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_SCANNER_URL;
  if (envUrl) return normalize(envUrl);

  const host = safeHostFromExpo();
  if (host) return `http://${host}:${SCANNER_PORT}`;

  return `http://localhost:${SCANNER_PORT}`;
};

export const resolveScannerBaseUrl = (baseUrlInput?: string) => {
  const fallback = getDefaultScannerBaseUrl();
  const candidate = baseUrlInput?.trim();

  if (!candidate) return fallback;

  const normalizedCandidate = normalize(candidate);
  const candidateHost = hostOf(normalizedCandidate);
  const fallbackHost = hostOf(fallback);

  if (candidateHost && LOCAL_ONLY_HOSTS.has(candidateHost) && fallbackHost && !LOCAL_ONLY_HOSTS.has(fallbackHost)) {
    return fallback;
  }

  return normalizedCandidate;
};

export const getScannerBaseUrlCandidates = (baseUrlInput?: string) => {
  const primary = resolveScannerBaseUrl(baseUrlInput);
  const fallback = getDefaultScannerBaseUrl();

  if (primary === fallback) return [primary];
  return [primary, fallback];
};

export interface ScanFetchResult {
  payload: ScannerResponse;
  source: 'scanner' | 'mock';
  warning?: string;
  baseUrl: string;
}

interface FetchScanOptions {
  allowMockFallback?: boolean;
}

const isScannerPayload = (value: unknown): value is ScannerResponse => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as ScannerResponse;
  return typeof candidate.networkName === 'string' && typeof candidate.scannedAt === 'string' && Array.isArray(candidate.devices);
};

const fetchScannerPayload = async (baseUrl: string) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${baseUrl}/scan`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Scanner service returned ${response.status}`);
    }

    const json = await response.json();

    if (!isScannerPayload(json)) {
      throw new Error('Unexpected scanner payload format.');
    }

    return json;
  } finally {
    clearTimeout(timeout);
  }
};

const buildErrorMessage = (error: unknown, attemptedUrls: string[]) => {
  const details = attemptedUrls.length > 1 ? ` Tried ${attemptedUrls.join(' then ')}.` : '';
  const base = error instanceof Error ? error.message : 'Scanner request failed';
  return `${base}${details}`;
};

export const fetchScan = async (baseUrlInput?: string, options?: FetchScanOptions): Promise<ScanFetchResult> => {
  const attemptedUrls = getScannerBaseUrlCandidates(baseUrlInput);
  const allowMockFallback = options?.allowMockFallback ?? false;
  let lastError: unknown;

  for (const baseUrl of attemptedUrls) {
    try {
      const payload = await fetchScannerPayload(baseUrl);
      return {
        payload,
        source: 'scanner',
        baseUrl,
      };
    } catch (error) {
      lastError = error;
    }
  }

  const message = buildErrorMessage(lastError, attemptedUrls);
  const activeBaseUrl = attemptedUrls[attemptedUrls.length - 1] || resolveScannerBaseUrl(baseUrlInput);
  if (!allowMockFallback) {
    throw new Error(`${message}. Live scan failed. Check scanner service and scanner URL in Settings.`);
  }

  return {
    payload: createMockScan(),
    source: 'mock',
    baseUrl: activeBaseUrl,
    warning: `${message}. Showing simulated local network data.`,
  };
};
