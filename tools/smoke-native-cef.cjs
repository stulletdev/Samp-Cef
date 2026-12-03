'use strict';
// Runs a real off-screen CEF browser without opening/changing any GTA install.
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { buildPackage, createServer } = require('../GamemodeTest/resource-server/server.cjs');
const { currentRuntime } = require('../PC/Windows/launcher/lib/current-runtime.cjs');
const { readPackage } = require('../PC/Windows/launcher/lib/runtime.cjs');

async function main() {
  const root = path.resolve(__dirname, '..');
  const runtime = process.env.SAMPCEF_SMOKE_RUNTIME ? path.resolve(process.env.SAMPCEF_SMOKE_RUNTIME) : currentRuntime(path.join(root, 'PC/Windows/native'));
  await readPackage(runtime);
  const release = path.join(root, 'PC/Windows/native/upstream/target/i686-pc-windows-msvc/release');
  const candidates = await Promise.all((await fs.readdir(release, { recursive: true })).filter(name => /^cef_client-[a-f0-9]+\.exe$/.test(path.basename(name))).map(async name => ({ file: path.join(release, name), modified: (await fs.stat(path.join(release, name))).mtimeMs })));
  const executable = candidates.sort((a, b) => b.modified - a.modified)[0]?.file;
  if (!executable) throw new Error('Compile os testes com tools/build-native.ps1 -Test antes do smoke CEF.');
  const bundle = await buildPackage(path.join(root, 'GamemodeTest/cef'));
  const server = createServer(bundle);
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  try {
    const cefDir = path.join(runtime, 'cef');
    const env = { ...process.env, SAMPCEF_SMOKE_CEF_DIR: cefDir, SAMPCEF_SMOKE_SERVER: `127.0.0.1:${server.address().port - 3}` };
    const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') || 'Path';
    env[pathKey] = cefDir + path.delimiter + env[pathKey];
    const args = ['browser::smoke::real_cef_renders_ram_package_and_js_bridge', '--ignored', '--nocapture', '--test-threads=1'];
    const debug = process.env.SAMPCEF_SMOKE_DEBUG === '1';
    const child = spawn(debug ? 'python' : executable, debug ? [path.join(root, 'tools/qa/debug-native.py'), executable, ...args] : args, { cwd: root, env, stdio: 'inherit', windowsHide: true });
    await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`Smoke CEF falhou (code=${code}, signal=${signal}).`)));
    });
    console.log(`CEF real: pacote atual (${bundle.files.size} arquivos), esquema RAM, HTML, JS bridge e frame off-screen: OK. Nenhum GTA foi aberto.`);
  } finally { await new Promise(resolve => server.close(resolve)); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
