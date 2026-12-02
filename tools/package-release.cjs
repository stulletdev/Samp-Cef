'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { currentRuntime } = require('../PC/Windows/launcher/lib/current-runtime.cjs');
const { readPackage } = require('../PC/Windows/launcher/lib/runtime.cjs');
const root = path.resolve(__dirname, '..');
async function packageRelease(dist = path.join(root, 'PC/Windows/dist/release/SampCef-win32-x64')) {
  await fs.access(path.join(dist, 'SampCef.exe'));
  const runtime = currentRuntime(path.join(root, 'PC/Windows/native'));
  await readPackage(runtime);
  const staging = path.join(dist, 'native-runtime-' + randomUUID());
  await fs.cp(runtime, staging, { recursive: true });
  await readPackage(staging);
  await fs.rename(staging, path.join(dist, 'native-runtime'));
  await fs.copyFile(path.join(root, 'README.md'), path.join(dist, 'LEIA-ME.md'));
  await fs.copyFile(path.join(root, 'PC/Windows/native/upstream/LICENSE'), path.join(dist, 'LICENSE-SAMP-CEF-GPL-3.0.txt'));
  await fs.copyFile(path.join(root, 'THIRD-PARTY.md'), path.join(dist, 'THIRD-PARTY.md'));
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(root, 'tools/export-native-source.ps1'), '-Destination', path.join(dist, 'native-corresponding-source.zip')], { stdio: 'inherit' });
  await fs.writeFile(path.join(dist, '.release-ready'), 'Samp Cef 0.1.0\n');
  console.log('Pacote Windows com runtime preparado. Distribua a pasta inteira, nao apenas o .exe.');
}
if (require.main === module) packageRelease(process.argv[2] ? path.resolve(process.argv[2]) : undefined).catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { packageRelease };
