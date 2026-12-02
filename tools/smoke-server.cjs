'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs/promises');
const os = require('node:os');
const assert = require('node:assert/strict');
const { queryServer } = require('../PC/Windows/launcher/lib/server-query.cjs');
const root = path.resolve(__dirname, '..');
async function main() {
  const source = path.join(root, 'GamemodeTest/server/Server');
  const serverRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-server-smoke-'));
  for (const dir of ['components', 'plugins', 'filterscripts', 'gamemodes', 'scriptfiles']) await fs.mkdir(path.join(serverRoot, dir));
  await fs.copyFile(path.join(source, 'omp-server.exe'), path.join(serverRoot, 'omp-server.exe'));
  for (const name of await fs.readdir(path.join(source, 'components'))) if (name.endsWith('.dll')) await fs.copyFile(path.join(source, 'components', name), path.join(serverRoot, 'components', name));
  await fs.copyFile(path.join(source, 'pending-plugins/sampcef.dll'), path.join(serverRoot, 'plugins/sampcef.dll'));
  await fs.copyFile(path.join(source, 'gamemodes/gungame.amx'), path.join(serverRoot, 'gamemodes/gungame.amx'));
  await fs.copyFile(path.join(source, 'filterscripts/sampcef.amx'), path.join(serverRoot, 'filterscripts/sampcef.amx'));
  const config = JSON.parse((await fs.readFile(path.join(source, 'config.json'), 'utf8')).replace(/^\uFEFF/, ''));
  config.network.bind = '127.0.0.1'; config.network.port = 17777; config.logging.file = 'smoke.log';
  await fs.writeFile(path.join(serverRoot, 'config.json'), JSON.stringify(config));
  const child = spawn(path.join(serverRoot, 'omp-server.exe'), [], { cwd: serverRoot, stdio: ['pipe', 'pipe', 'pipe'] });
  let log = ''; child.stdout.on('data', chunk => { log += chunk; }); child.stderr.on('data', chunk => { log += chunk; });
  let exit; const exited = new Promise(resolve => child.once('exit', code => { exit = code; resolve(); }));
  const timeout = setTimeout(() => child.kill(), 20000);
  try {
    await new Promise((resolve, reject) => {
      child.once('error', reject);
      const started = Date.now();
      const timer = setInterval(async () => {
        if (exit !== undefined) { clearInterval(timer); reject(new Error('Servidor encerrou: ' + log)); return; }
        const status = await queryServer('127.0.0.1:17777', 300).catch(() => ({}));
        if (status.online) { clearInterval(timer); resolve(status); }
        else if (Date.now() - started > 12000) { clearInterval(timer); reject(new Error('Servidor nao respondeu: ' + log)); }
      }, 500);
    });
    assert.match(log, /Samp Cef.*Modulo nativo habilitado/i);
    assert.match(log, /CEF server bound addr=127\.0\.0\.1:17779/);
    assert.doesNotMatch(log, /native not found|failed to load|run time error/i);
    console.log(log); console.log('Smoke open.mp: GunGame + plugin CEF + filterscript + consulta UDP: OK.');
  } finally {
    clearTimeout(timeout); child.stdin.write('exit\n');
    const kill = setTimeout(() => { if (exit === undefined) child.kill(); }, 3000);
    await exited; clearTimeout(kill);
    await fs.rm(serverRoot, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
