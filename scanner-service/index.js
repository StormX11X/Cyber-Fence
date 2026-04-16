const cors = require('cors');
const dns = require('dns').promises;
const express = require('express');
const os = require('os');
const { execFile } = require('child_process');
const { promisify } = require('util');

const vendorMap = require('./data/oui-map.json');

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT || 4111);
const CONCURRENCY = Number(process.env.SCAN_CONCURRENCY || 70);
const PING_TIMEOUT_MS = Number(process.env.PING_TIMEOUT_MS || 900);
const SPEED_TEST_TIMEOUT_MS = Number(process.env.SPEED_TEST_TIMEOUT_MS || 15000);
const SPEED_TEST_DOWNLOAD_BYTES = Number(process.env.SPEED_TEST_DOWNLOAD_BYTES || 5000000);
const SPEED_TEST_UPLOAD_BYTES = Number(process.env.SPEED_TEST_UPLOAD_BYTES || 750000);

const app = express();
app.use(cors());
app.use(express.json());

const isPrivateIpv4 = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(ip);

const ipToInt = (ip) =>
  ip
    .split('.')
    .map((octet) => Number(octet))
    .reduce((acc, octet) => ((acc << 8) + octet) >>> 0, 0);

const intToIp = (int) => [24, 16, 8, 0].map((shift) => (int >>> shift) & 255).join('.');

const networkAddressFor = (ip, prefix) => {
  const mask = prefix === 0 ? 0 : ((~0 << (32 - prefix)) >>> 0);
  const network = ipToInt(ip) & mask;
  return intToIp(network >>> 0);
};

const dottedNetmaskToPrefix = (netmask) =>
  netmask
    .split('.')
    .map((octet) => Number(octet).toString(2))
    .map((binary) => binary.padStart(8, '0'))
    .join('')
    .split('')
    .filter((bit) => bit === '1').length;

const normalizeMac = (value) => {
  if (!value) return null;
  const parts = value
    .toUpperCase()
    .replace(/-/g, ':')
    .split(':')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length !== 6) return null;

  const normalized = parts.map((part) => part.padStart(2, '0'));
  if (normalized.some((part) => !/^[0-9A-F]{2}$/.test(part))) return null;

  return normalized.join(':');
};

const runCommand = async (command, args, timeout = 3000) => {
  try {
    const { stdout } = await execFileAsync(command, args, { timeout });
    return stdout?.toString() || '';
  } catch {
    return '';
  }
};

const withTimeout = async (promise, timeoutMs) => {
  let timeout;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const asMbps = (bytes, elapsedMs) => {
  if (elapsedMs <= 0) return 0;
  return Number((((bytes * 8) / 1_000_000) / (elapsedMs / 1000)).toFixed(1));
};

const toRounded = (value) => Number(Math.max(0, value).toFixed(1));

const buildInterpretation = (downloadMbps, uploadMbps, pingMs) => {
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

const fetchWithTimeout = async (url, options = {}, timeoutMs = SPEED_TEST_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
};

const runPingTest = async () => {
  const start = Date.now();
  const response = await fetchWithTimeout(`https://www.google.com/generate_204?ts=${Date.now()}`);
  if (!response.ok) throw new Error(`Ping endpoint returned ${response.status}`);
  return Date.now() - start;
};

const runDownloadTest = async () => {
  const start = Date.now();
  const response = await fetchWithTimeout(
    `https://speed.cloudflare.com/__down?bytes=${SPEED_TEST_DOWNLOAD_BYTES}&ts=${Date.now()}`
  );

  if (!response.ok) {
    throw new Error(`Download endpoint returned ${response.status}`);
  }

  const buffer = await response.arrayBuffer();
  const elapsed = Date.now() - start;
  return asMbps(buffer.byteLength || SPEED_TEST_DOWNLOAD_BYTES, elapsed);
};

const runUploadTest = async () => {
  const payload = '0'.repeat(SPEED_TEST_UPLOAD_BYTES);
  const start = Date.now();

  const response = await fetchWithTimeout(`https://httpbin.org/post?ts=${Date.now()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: payload,
  });

  if (!response.ok) {
    throw new Error(`Upload endpoint returned ${response.status}`);
  }

  const elapsed = Date.now() - start;
  return asMbps(SPEED_TEST_UPLOAD_BYTES, elapsed);
};

const runSpeedTest = async () => {
  const pingMs = await runPingTest();
  await wait(200);
  const downloadMbps = await runDownloadTest();
  await wait(200);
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

const detectDefaultInterface = async () => {
  if (process.platform === 'darwin') {
    const output = await runCommand('route', ['-n', 'get', 'default']);
    const match = output.match(/interface:\s+(\S+)/);
    return match?.[1] || null;
  }

  if (process.platform === 'linux') {
    const output = await runCommand('ip', ['route', 'show', 'default']);
    const match = output.match(/dev\s+(\S+)/);
    return match?.[1] || null;
  }

  return null;
};

const detectDefaultGateway = async () => {
  if (process.platform === 'darwin') {
    const output = await runCommand('route', ['-n', 'get', 'default']);
    const match = output.match(/gateway:\s+(\d+\.\d+\.\d+\.\d+)/);
    return match?.[1] || null;
  }

  if (process.platform === 'linux') {
    const output = await runCommand('ip', ['route', 'show', 'default']);
    const match = output.match(/default via (\d+\.\d+\.\d+\.\d+)/);
    return match?.[1] || null;
  }

  return null;
};

const getPrimaryNetwork = async () => {
  const interfaces = os.networkInterfaces();
  const preferredInterface = await detectDefaultInterface();

  const candidates = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;

    for (const entry of entries) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      if (!isPrivateIpv4(entry.address)) continue;

      candidates.push({
        name,
        address: entry.address,
        netmask: entry.netmask,
      });
    }
  }

  if (!candidates.length) {
    throw new Error('No private IPv4 interface found.');
  }

  const selected = candidates.find((candidate) => candidate.name === preferredInterface) || candidates[0];

  return {
    interface: selected.name,
    address: selected.address,
    prefix: dottedNetmaskToPrefix(selected.netmask),
  };
};

const buildIpRange = (address, prefix) => {
  const ipInt = ipToInt(address);
  const mask = prefix === 0 ? 0 : ((~0 << (32 - prefix)) >>> 0);
  const network = ipInt & mask;
  const broadcast = network | (~mask >>> 0);

  let start = network + 1;
  let end = broadcast - 1;

  if (end - start > 512) {
    const octets = address.split('.').map((part) => Number(part));
    const base = `${octets[0]}.${octets[1]}.${octets[2]}`;
    return Array.from({ length: 254 }, (_, index) => `${base}.${index + 1}`).filter((ip) => ip !== address);
  }

  if (start > end) {
    start = network;
    end = broadcast;
  }

  const ips = [];

  for (let value = start; value <= end; value += 1) {
    const ip = intToIp(value >>> 0);
    if (ip !== address) ips.push(ip);
  }

  return ips;
};

const pingArgsForPlatform = (ip) => {
  if (process.platform === 'win32') return ['-n', '1', '-w', '800', ip];
  if (process.platform === 'darwin') return ['-c', '1', '-t', '1', ip];
  return ['-c', '1', '-W', '1', ip];
};

const pingHost = async (ip) => {
  try {
    await execFileAsync('ping', pingArgsForPlatform(ip), { timeout: PING_TIMEOUT_MS });
    return true;
  } catch {
    return false;
  }
};

const asyncPool = async (limit, items, iterator) => {
  const results = [];
  const executing = new Set();

  for (const item of items) {
    const promise = Promise.resolve().then(() => iterator(item));
    results.push(promise);
    executing.add(promise);

    promise.finally(() => executing.delete(promise));

    if (executing.size >= limit) {
      await Promise.race(executing);
    }
  }

  return Promise.all(results);
};

const readArpTable = async () => {
  const output = await runCommand('arp', ['-an']);
  const map = {};

  output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const match = line.match(/\((\d+\.\d+\.\d+\.\d+)\) at ([0-9a-fA-F:\-]+|<incomplete>|incomplete)/);
      if (!match) return;

      const [, ip, macRaw] = match;
      if (!macRaw || macRaw.includes('incomplete')) return;

      const mac = normalizeMac(macRaw);
      if (!mac) return;

      map[ip] = mac;
    });

  return map;
};

const resolveHostname = async (ip) => {
  try {
    const names = await withTimeout(dns.reverse(ip), 500);
    if (Array.isArray(names) && names.length) return names[0];
  } catch {
    // noop
  }

  return null;
};

const vendorFromMac = (mac) => {
  if (!mac) return null;
  const normalized = normalizeMac(mac);
  if (!normalized) return null;
  const prefix = normalized.split(':').slice(0, 3).join(':');
  return vendorMap[prefix] || null;
};

const inferDeviceType = (hostname, vendor) => {
  const value = `${hostname || ''} ${vendor || ''}`.toLowerCase();

  if (/(iphone|pixel|android|mobile|galaxy)/.test(value)) return 'phone';
  if (/(ipad|tablet|kindle)/.test(value)) return 'tablet';
  if (/(tv|roku|chromecast|firetv|apple tv|lg|samsung)/.test(value)) return 'tv';
  if (/(printer|epson|brother|hp|canon)/.test(value)) return 'printer';
  if (/(router|gateway|tp-link|asus|netgear|ubiquiti|mikrotik)/.test(value)) return 'router';
  if (/(macbook|dell|lenovo|surface|pc|desktop|intel)/.test(value)) return 'laptop';
  if (/(nest|ring|camera|thermostat|light|switchbot|alexa|echo)/.test(value)) return 'iot';

  return 'unknown';
};

const detectNetworkName = async (iface) => {
  if (process.platform === 'darwin') {
    const output = await runCommand('networksetup', ['-getairportnetwork', iface]);
    const match = output.match(/Current Wi-Fi Network:\s*(.+)$/m);
    return match?.[1]?.trim() || null;
  }

  if (process.platform === 'linux') {
    const output = await runCommand('nmcli', ['-t', '-f', 'active,ssid', 'dev', 'wifi']);
    const line = output
      .split('\n')
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith('yes:'));
    return line?.replace('yes:', '') || null;
  }

  return null;
};

const numericIpSort = (a, b) => ipToInt(a) - ipToInt(b);

const scanNetwork = async () => {
  const network = await getPrimaryNetwork();
  const gatewayIp = await detectDefaultGateway();
  const ips = buildIpRange(network.address, network.prefix);
  const scanIpSet = new Set(ips);

  const activeFlags = await asyncPool(CONCURRENCY, ips, pingHost);
  const reachableIps = new Set();

  activeFlags.forEach((reachable, index) => {
    if (reachable) reachableIps.add(ips[index]);
  });

  const arpMap = await readArpTable();
  const candidateIps = new Set(
    [...reachableIps, ...Object.keys(arpMap)].filter((ip) => scanIpSet.has(ip) && isPrivateIpv4(ip))
  );
  const sortedIps = [...candidateIps].sort(numericIpSort);

  const hostnameEntries = await asyncPool(CONCURRENCY, sortedIps, async (ip) => {
    const hostname = await resolveHostname(ip);
    return { ip, hostname };
  });

  const hostnameMap = Object.fromEntries(hostnameEntries.map((entry) => [entry.ip, entry.hostname]));

  const devices = sortedIps.map((ip) => {
    const mac = arpMap[ip] || null;
    const vendor = vendorFromMac(mac);
    const hostname = hostnameMap[ip] || null;

    return {
      id: mac || ip,
      ip,
      mac,
      hostname,
      vendor,
      deviceType: inferDeviceType(hostname, vendor),
      isReachable: reachableIps.has(ip),
    };
  });

  const networkName =
    (await detectNetworkName(network.interface)) ||
    `${network.address.split('.').slice(0, 3).join('.')}.*`;

  return {
    networkName,
    scannedAt: new Date().toISOString(),
    networkInfo: {
      subnet: `${networkAddressFor(network.address, network.prefix)}/${network.prefix}`,
      gatewayIp,
      localIp: network.address,
      interfaceName: network.interface,
    },
    devices,
    partial: false,
  };
};

app.get('/', (_req, res) => {
  res.json({
    service: 'cyber-fence-scanner',
    status: 'ok',
    endpoints: ['GET /health', 'POST /scan', 'POST /speed-test'],
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', scannedAt: new Date().toISOString() });
});

app.post('/scan', async (_req, res) => {
  try {
    const payload = await scanNetwork();
    res.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown scan error';
    res.status(500).json({ message, scannedAt: new Date().toISOString() });
  }
});

app.post('/speed-test', async (_req, res) => {
  try {
    const payload = await runSpeedTest();
    res.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown speed test error';
    res.status(500).json({ message, testedAt: new Date().toISOString() });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Cyber Fence scanner running at http://0.0.0.0:${PORT}`);
});
