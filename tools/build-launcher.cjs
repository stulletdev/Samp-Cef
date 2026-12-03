'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { createRequire } = require('node:module');
const { packageRelease } = require('./package-release.cjs');
const root = path.resolve(__dirname, '..');
async function main() {
  const launcher = path.join(root, 'PC/Windows/launcher');
  const dependencies = createRequire(path.join(launcher, 'package.json'));
  const { packager } = dependencies('@electron/packager');
  const { extractFile } = dependencies('@electron/asar');
  const directory = 'release-' + randomUUID().replaceAll('-', '');
  const dist = path.join(root, 'PC/Windows/dist');
  const output = path.join(dist, 'builds', directory);
  const packages = await packager({ dir: launcher, name: 'SampCef', platform: 'win32', arch: 'x64', out: output, asar: true, icon: path.join(launcher, 'src/assets/icon.ico'), ignore: [/^\/tests(?:\/|$)/, /^\/node_modules\/\.cache(?:\/|$)/] });
  const app = packages[0];
  const sources = ['main.cjs', 'preload.cjs', 'discord-presence.json', 'src/index.html', 'src/renderer.js', 'src/styles.css', ...(await fs.readdir(path.join(launcher, 'lib'))).filter(name => name.endsWith('.cjs')).map(name => 'lib/' + name)];
  for (const file of sources) {
    if (!extractFile(path.join(app, 'resources/app.asar'), file).equals(await fs.readFile(path.join(launcher, file)))) throw new Error('Fonte alterado durante a compilação. Recompile: ' + file);
  }
  await packageRelease(app);
  const pointer = path.join(dist, 'current-release.json');
  const temporary = pointer + '.' + randomUUID() + '.tmp';
  await fs.writeFile(temporary, JSON.stringify({ directory, version: JSON.parse(await fs.readFile(path.join(launcher, 'package.json'), 'utf8')).version }, null, 2));
  await fs.rename(temporary, pointer);
  console.log('Cliente completo publicado sem substituir arquivos em uso:\n' + path.join(app, 'SampCef.exe'));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
