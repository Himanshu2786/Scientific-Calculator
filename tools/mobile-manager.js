'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');
const net = require('net');
const { spawn, execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_DIR = path.join(ROOT_DIR, '.mobile-testing');
const PID_FILE = path.join(STATE_DIR, 'server.pid');
const STATE_FILE = path.join(STATE_DIR, 'state.json');
const LOG_FILE = path.join(STATE_DIR, 'server.log');
const SERVER_SCRIPT = path.join(__dirname, 'mobile-dev-server.js');
const DEFAULT_PORT = 5500;
const MAX_PORT_TRIES = 10;
const FW_RULE = `ULTRON Calc Mobile Dev (TCP ${DEFAULT_PORT})`;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function detectWifiIPv4() {
  const ifaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(ifaces)) {
    if (!addrs) continue;
    if (/vmware|virtualbox|vbox|vethernet|hyper-v|wsl|loopback|isatap|teredo/i.test(name)) continue;

    for (const addr of addrs) {
      if (addr.family !== 'IPv4' || addr.internal) continue;
      if (addr.address.startsWith('169.254.')) continue;

      let score = 20;
      if (/^wi-?fi$/i.test(name) || /^wlan$/i.test(name)) score = 100;
      else if (/wi-?fi|wlan|wireless/i.test(name)) score = 80;

      candidates.push({ name, address: addr.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0] || null;
}

function isPidAlive(pid) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return false;
  }
}

function isOurServerProcess(pid) {
  if (!isPidAlive(pid)) return false;
  if (process.platform !== 'win32') return true;
  try {
    const out = execSync(
      `powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' -ErrorAction SilentlyContinue).CommandLine"`,
      { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }
    );
    return out.includes('mobile-dev-server.js');
  } catch (e) {
    return false;
  }
}

function probeHealth(port, timeoutMs = 1000) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/__dev_health`, { timeout: timeoutMs }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (json && json.ok && json.app === 'ultron-calc-mobile-dev') resolve(json);
          else resolve(null);
        } catch (e) {
          resolve(null);
        }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

function requestGracefulShutdown(port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.request(
      `http://127.0.0.1:${port}/__dev_shutdown`,
      { method: 'POST', timeout: timeoutMs },
      (res) => { res.resume(); resolve(res.statusCode === 200); }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.end();
  });
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => { tester.close(() => resolve(true)); });
    tester.listen(port, '0.0.0.0');
  });
}

function checkFirewallRule(port) {
  if (process.platform !== 'win32') return 'N/A';
  try {
    execSync(`netsh advfirewall firewall show rule name="ULTRON Calc Mobile Dev (TCP ${port})"`, {
      stdio: 'ignore',
      timeout: 2500
    });
    return 'ALLOWED (LocalSubnet rule present)';
  } catch (e) {
    return 'NOT CONFIGURED';
  }
}

function readState() {
  let pid = null;
  let state = null;
  if (fs.existsSync(PID_FILE)) {
    const raw = fs.readFileSync(PID_FILE, 'utf8').trim();
    if (/^\d+$/.test(raw)) pid = Number(raw);
  }
  if (fs.existsSync(STATE_FILE)) {
    try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) { }
  }
  return { pid, state };
}

function cleanStateFiles() {
  try { if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE); } catch (e) { }
  try { if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE); } catch (e) { }
}

function printSummary(info, statusLabel) {
  const wifi = detectWifiIPv4();
  const fwStatus = checkFirewallRule(info.port);
  const mobileUrl = wifi ? `http://${wifi.address}:${info.port}` : 'Unavailable (no active Wi-Fi IPv4 detected)';

  console.log('');
  console.log('===================================================');
  console.log('  Scientific Calculator 3.0');
  console.log('===================================================');
  console.log(`  Status     : ${statusLabel}`);
  console.log(`  Local URL  : http://127.0.0.1:${info.port}`);
  console.log(`  Mobile URL : ${mobileUrl}`);
  console.log(`  Wi-Fi      : ${wifi ? `${wifi.name} (${wifi.address})` : 'Not connected to Wi-Fi/Hotspot'}`);
  console.log(`  Port       : ${info.port}`);
  console.log(`  Server PID : ${info.pid}`);
  console.log(`  Log File   : ${LOG_FILE}`);
  console.log(`  Firewall   : ${fwStatus}`);
  console.log('---------------------------------------------------');
  if (wifi) {
    console.log('  Phone Instructions:');
    console.log(`  1. Open Chrome on your phone and go to:`);
    console.log(`     ${mobileUrl}`);
    console.log('  2. Edits to HTML/CSS/JS auto-reload on your phone.');
  } else {
    console.log('  [Warning] Connect your laptop to your phone hotspot');
    console.log('  or Wi-Fi, then re-run start_mobile_testing.bat.');
  }
  if (fwStatus === 'NOT CONFIGURED') {
    console.log('');
    console.log('  [Firewall Note] If your phone cannot reach the URL,');
    console.log('  run this once in an Administrator terminal:');
    console.log(`  netsh advfirewall firewall add rule name="ULTRON Calc Mobile Dev (TCP ${info.port})" dir=in action=allow protocol=TCP localport=${info.port} profile=private,public remoteip=LocalSubnet`);
  }
  console.log('  [Hotspot Note] If phone still cannot connect, check');
  console.log('  hotspot settings for "AP/Client Isolation".');
  console.log('===================================================');
  console.log('');
}

async function startCommand() {
  fs.mkdirSync(STATE_DIR, { recursive: true });

  // 1. Check if our server is already running (via state/PID or port probe)
  const { pid, state } = readState();
  const candidatePort = (state && state.port) ? state.port : DEFAULT_PORT;

  if (pid && isOurServerProcess(pid)) {
    const health = await probeHealth(candidatePort);
    if (health) {
      printSummary({ pid: health.pid, port: health.port }, 'ALREADY RUNNING');
      return 0;
    }
  }

  // Also probe default port in case PID file was deleted while server is still alive
  const existingOnDefault = await probeHealth(DEFAULT_PORT);
  if (existingOnDefault) {
    fs.writeFileSync(PID_FILE, String(existingOnDefault.pid), 'utf8');
    fs.writeFileSync(STATE_FILE, JSON.stringify({ pid: existingOnDefault.pid, port: existingOnDefault.port, startedAt: new Date().toISOString() }, null, 2));
    printSummary({ pid: existingOnDefault.pid, port: existingOnDefault.port }, 'ALREADY RUNNING');
    return 0;
  }

  // Clean any stale PID/state before starting
  cleanStateFiles();

  // 2. Find an available port starting at 5500
  let targetPort = null;
  for (let p = DEFAULT_PORT; p < DEFAULT_PORT + MAX_PORT_TRIES; p++) {
    if (await isPortFree(p)) {
      targetPort = p;
      break;
    } else {
      console.log(`[Port] ${p} is occupied by another application, checking ${p + 1}...`);
    }
  }

  if (!targetPort) {
    console.error(`[ERROR] Ports ${DEFAULT_PORT}-${DEFAULT_PORT + MAX_PORT_TRIES - 1} are all occupied.`);
    return 1;
  }

  // 3. Spawn detached server logging to .mobile-testing/server.log
  const logFd = fs.openSync(LOG_FILE, 'w');
  const child = spawn(process.execPath, [SERVER_SCRIPT], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(targetPort) },
    detached: true,
    windowsHide: true,
    stdio: ['ignore', logFd, logFd]
  });
  child.unref();
  fs.closeSync(logFd);

  // 4. Wait up to 5 seconds (bounded polling) for health check
  let health = null;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (!isPidAlive(child.pid)) break;
    health = await probeHealth(targetPort, 500);
    if (health) break;
    await sleep(150);
  }

  if (!health) {
    console.error('[ERROR] Mobile testing server failed to start within 5 seconds.');
    if (fs.existsSync(LOG_FILE)) {
      console.error('--- Server Log ---');
      console.error(fs.readFileSync(LOG_FILE, 'utf8'));
    }
    try { process.kill(child.pid, 'SIGKILL'); } catch (e) { }
    cleanStateFiles();
    return 1;
  }

  fs.writeFileSync(PID_FILE, String(health.pid), 'utf8');
  fs.writeFileSync(STATE_FILE, JSON.stringify({
    pid: health.pid,
    port: health.port,
    startedAt: new Date().toISOString()
  }, null, 2));

  printSummary({ pid: health.pid, port: health.port }, 'RUNNING');
  return 0;
}

async function stopCommand() {
  const { pid, state } = readState();
  let targetPid = null;
  let targetPort = (state && state.port) ? state.port : DEFAULT_PORT;

  // 1. Verify saved PID belongs to our server
  if (pid) {
    if (isOurServerProcess(pid)) {
      targetPid = pid;
      console.log(`[Found] Mobile testing server (PID ${targetPid}, port ${targetPort}).`);
    } else {
      console.log(`[Cleanup] Removing stale PID file (PID ${pid} is no longer our server).`);
      cleanStateFiles();
    }
  }

  // 2. Recovery check on port 5500..5509 if PID file was missing or stale
  if (!targetPid) {
    for (let p = DEFAULT_PORT; p < DEFAULT_PORT + MAX_PORT_TRIES; p++) {
      const health = await probeHealth(p, 500);
      if (health) {
        targetPid = health.pid;
        targetPort = health.port;
        console.log(`[Recovered] Found active mobile testing server on port ${targetPort} (PID ${targetPid}).`);
        break;
      }
    }
  }

  if (!targetPid) {
    cleanStateFiles();
    console.log('[INFO] No running mobile testing server detected (already stopped).');
    return 0;
  }

  // 3. Graceful HTTP shutdown first
  console.log('[Stopping] Requesting graceful shutdown...');
  await requestGracefulShutdown(targetPort, 1500);

  const graceDeadline = Date.now() + 2500;
  while (Date.now() < graceDeadline && isPidAlive(targetPid)) {
    await sleep(150);
  }

  // 4. Controlled force-stop fallback ONLY if verified PID is still alive
  if (isPidAlive(targetPid) && isOurServerProcess(targetPid)) {
    console.log('[Stopping] Graceful shutdown timed out; applying controlled force-stop...');
    try {
      execSync(`taskkill /PID ${targetPid} /T /F`, { stdio: 'ignore', timeout: 3000 });
    } catch (e) { }
    const forceDeadline = Date.now() + 2000;
    while (Date.now() < forceDeadline && isPidAlive(targetPid)) {
      await sleep(150);
    }
  }

  // 5. Final verification
  if (isPidAlive(targetPid)) {
    console.error(`[ERROR] Server process (PID ${targetPid}) refused to stop. Please close it manually in Task Manager.`);
    return 1;
  }

  cleanStateFiles();
  const portReleased = await isPortFree(targetPort);
  console.log(`[OK] Mobile testing server (PID ${targetPid}) stopped cleanly.`);
  if (portReleased) {
    console.log(`[OK] Port ${targetPort} has been released.`);
  } else {
    console.log(`[Warning] Port ${targetPort} is still in use by another process.`);
  }
  return 0;
}

(async () => {
  const cmd = process.argv[2];
  if (cmd === 'start') process.exit(await startCommand());
  else if (cmd === 'stop') process.exit(await stopCommand());
  else {
    console.error('Usage: node mobile-manager.js <start|stop>');
    process.exit(1);
  }
})();
