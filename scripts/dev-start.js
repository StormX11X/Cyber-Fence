const http = require('http');
const os = require('os');
const { spawn } = require('child_process');

const expoArgs = process.argv.slice(2);

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const scannerPort = process.env.SCANNER_PORT || process.env.PORT || '4111';
const scannerHealthUrl = `http://127.0.0.1:${scannerPort}/health`;

const children = [];
let shuttingDown = false;

const log = (label, message) => {
  process.stdout.write(`[${label}] ${message}\n`);
};

const killAll = (signal = 'SIGTERM') => {
  if (shuttingDown) return;
  shuttingDown = true;

  children.forEach((child) => {
    if (!child.killed) {
      child.kill(signal);
    }
  });
};

const run = (label, command, args, env = process.env) => {
  const child = spawn(command, args, {
    stdio: 'inherit',
    env,
  });

  children.push(child);

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;

    if (signal) {
      log(label, `exited via signal ${signal}`);
      killAll();
      return;
    }

    if (code && code !== 0) {
      log(label, `exited with code ${code}`);
      killAll();
      process.exitCode = code;
      return;
    }

    log(label, 'exited');
    killAll();
  });

  child.on('error', (error) => {
    log(label, `failed to start: ${error.message}`);
    killAll();
    process.exitCode = 1;
  });
};

const isPrivateIpv4 = (address) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(address);

const pickLanAddress = () => {
  const interfaces = os.networkInterfaces();
  const preferred = ['en0', 'en1', 'eth0', 'wlan0', 'Wi-Fi', 'Ethernet'];
  const candidates = [];

  Object.entries(interfaces).forEach(([name, entries]) => {
    if (!entries) return;
    entries.forEach((entry) => {
      if (entry.family !== 'IPv4' || entry.internal) return;
      if (!isPrivateIpv4(entry.address)) return;
      candidates.push({ name, address: entry.address });
    });
  });

  if (!candidates.length) return undefined;

  const preferredCandidate = preferred
    .map((name) => candidates.find((candidate) => candidate.name === name))
    .find(Boolean);

  return (preferredCandidate || candidates[0]).address;
};

const waitForScanner = (timeoutMs = 12000) =>
  new Promise((resolve) => {
    const start = Date.now();

    const probe = () => {
      if (shuttingDown) {
        resolve(false);
        return;
      }

      const request = http.get(scannerHealthUrl, (response) => {
        response.resume();
        resolve(response.statusCode && response.statusCode >= 200 && response.statusCode < 300);
      });

      request.on('error', () => {
        if (Date.now() - start >= timeoutMs) {
          resolve(false);
          return;
        }
        setTimeout(probe, 400);
      });

      request.setTimeout(1500, () => {
        request.destroy();
      });
    };

    probe();
  });

process.on('SIGINT', () => {
  killAll('SIGINT');
});

process.on('SIGTERM', () => {
  killAll('SIGTERM');
});

const lanAddress = pickLanAddress();
const scannerUrl = process.env.EXPO_PUBLIC_SCANNER_URL || (lanAddress ? `http://${lanAddress}:${scannerPort}` : undefined);
const sharedEnv = {
  ...process.env,
  PORT: String(scannerPort),
};

if (scannerUrl) {
  sharedEnv.EXPO_PUBLIC_SCANNER_URL = scannerUrl;
  log('start', `Auto scanner URL: ${scannerUrl}`);
} else {
  log('start', 'No private LAN IPv4 detected. Falling back to Expo defaults.');
}

run('scanner', npmCmd, ['run', 'start', '--prefix', 'scanner-service'], sharedEnv);

waitForScanner().then((ready) => {
  if (shuttingDown) return;

  if (ready) {
    log('scanner', `Health check passed at ${scannerHealthUrl}`);
  } else {
    log('scanner', `Health check timed out at ${scannerHealthUrl}. Starting Expo anyway.`);
  }

  run('expo', npxCmd, ['expo', 'start', ...expoArgs], sharedEnv);
});
