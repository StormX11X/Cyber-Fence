import { getScannerBaseUrlCandidates } from '@/services/scannerApi';
import type { SpeedTestResult } from '@/types/network';

export interface SpeedTestStageUpdate {
  label: string;
  progress: number;
}

export interface SpeedTestRunResponse {
  result: SpeedTestResult;
  warning?: string;
}

interface RunSpeedTestOptions {
  scannerBaseUrl?: string;
}

const REQUEST_TIMEOUT = 15000;
const SCANNER_TIMEOUT = 25000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = async <T>(promise: Promise<T>, timeoutMs = REQUEST_TIMEOUT): Promise<T> =>
  new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => reject(new Error('Request timed out.')), timeoutMs);
    promise
      .then((value) => {
        clearTimeout(timeoutId);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });

const asMbps = (bytes: number, elapsedMs: number) => {
  if (elapsedMs <= 0) return 0;
  return Number((((bytes * 8) / 1_000_000) / (elapsedMs / 1000)).toFixed(1));
};

const toRounded = (value: number) => Number(Math.max(0, value).toFixed(1));

const buildInterpretation = (downloadMbps: number, uploadMbps: number, pingMs: number) => {
  if (downloadMbps >= 100 && uploadMbps >= 20 && pingMs < 40) {
    return 'Your internet looks fast and stable for streaming, calls, and smart devices.';
  }

  if (uploadMbps < 8) {
    return 'Upload speed may affect cloud backups and video calls during busy hours.';
  }

  if (pingMs >= 80) {
    return 'Latency looks elevated, which can impact live calls and gaming responsiveness.';
  }

  if (downloadMbps < 25) {
    return 'Speeds are usable, but heavy streaming on multiple devices may feel slower.';
  }

  return 'Your internet looks stable for everyday use.';
};

const isSpeedTestResult = (value: unknown): value is SpeedTestResult => {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as SpeedTestResult;
  return (
    typeof candidate.pingMs === 'number' &&
    typeof candidate.downloadMbps === 'number' &&
    typeof candidate.uploadMbps === 'number' &&
    typeof candidate.interpretation === 'string' &&
    typeof candidate.testedAt === 'string'
  );
};

const runScannerBackedSpeedTest = async (baseUrlInput?: string) => {
  const attemptedUrls = getScannerBaseUrlCandidates(baseUrlInput);
  let lastError: unknown;

  for (const baseUrl of attemptedUrls) {
    try {
      const response = await withTimeout(
        fetch(`${baseUrl}/speed-test`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        }),
        SCANNER_TIMEOUT
      );

      if (!response.ok) {
        throw new Error(`Scanner speed test returned ${response.status}`);
      }

      const json = await withTimeout(response.json(), REQUEST_TIMEOUT);
      if (!isSpeedTestResult(json)) {
        throw new Error('Unexpected speed test payload format.');
      }

      return {
        ...json,
        source: 'real' as const,
      };
    } catch (error) {
      lastError = error;
    }
  }

  const details = attemptedUrls.length > 1 ? ` Tried ${attemptedUrls.join(' then ')}.` : '';
  const base = lastError instanceof Error ? lastError.message : 'Scanner speed test failed';
  throw new Error(`${base}${details}`);
};

const runPingTest = async () => {
  const start = Date.now();
  await withTimeout(fetch(`https://www.google.com/generate_204?ts=${Date.now()}`));
  return Date.now() - start;
};

const runDownloadTest = async () => {
  const start = Date.now();
  const response = await withTimeout(fetch(`https://speed.cloudflare.com/__down?bytes=5000000&ts=${Date.now()}`));
  const buffer = await withTimeout(response.arrayBuffer());
  const elapsed = Date.now() - start;
  return asMbps(buffer.byteLength || 5_000_000, elapsed);
};

const runUploadTest = async () => {
  const size = 750_000;
  const payload = '0'.repeat(size);
  const start = Date.now();

  await withTimeout(
    fetch(`https://httpbin.org/post?ts=${Date.now()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: payload,
    })
  );

  const elapsed = Date.now() - start;
  return asMbps(size, elapsed);
};

const runDirectSpeedTest = async (): Promise<SpeedTestResult> => {
  const pingMs = await runPingTest();

  await wait(250);

  const downloadMbps = await runDownloadTest();

  await wait(250);

  const uploadMbps = await runUploadTest();

  return {
    pingMs: Math.round(pingMs),
    downloadMbps: toRounded(downloadMbps),
    uploadMbps: toRounded(uploadMbps),
    interpretation: buildInterpretation(downloadMbps, uploadMbps, pingMs),
    testedAt: new Date().toISOString(),
    source: 'real',
  };
};

const simulatedResult = (): SpeedTestResult => {
  const pingMs = Math.floor(24 + Math.random() * 24);
  const downloadMbps = toRounded(48 + Math.random() * 90);
  const uploadMbps = toRounded(12 + Math.random() * 24);

  return {
    pingMs,
    downloadMbps,
    uploadMbps,
    interpretation: buildInterpretation(downloadMbps, uploadMbps, pingMs),
    testedAt: new Date().toISOString(),
    source: 'simulated',
  };
};

export const runNetworkSpeedTest = async (
  onStage?: (stage: SpeedTestStageUpdate) => void,
  options?: RunSpeedTestOptions
): Promise<SpeedTestRunResponse> => {
  let scannerError: unknown;

  try {
    onStage?.({ label: 'Contacting local speed test service...', progress: 0.2 });
    const result = await runScannerBackedSpeedTest(options?.scannerBaseUrl);
    onStage?.({ label: 'Finalizing results...', progress: 1 });
    return { result };
  } catch (error) {
    scannerError = error;
  }

  try {
    onStage?.({ label: 'Checking latency...', progress: 0.36 });
    const result = await runDirectSpeedTest();

    onStage?.({ label: 'Finalizing results...', progress: 1 });
    return {
      result,
      warning:
        scannerError instanceof Error
          ? `${scannerError.message} Falling back to direct device speed test.`
          : 'Local speed test service unavailable. Falling back to direct device speed test.',
    };
  } catch (directError) {
    const fallback = simulatedResult();
    return {
      result: fallback,
      warning:
        directError instanceof Error
          ? `${directError.message} Showing an estimated result so you can continue testing the experience.`
          : 'Speed test unavailable right now. Showing an estimated result so you can continue testing the experience.',
    };
  }
};
