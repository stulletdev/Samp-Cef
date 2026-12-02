'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const r5Profile = require('../PC/Windows/launcher/lib/samp-r5-profile.json');
async function main() {
  const output = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'PC/Windows/native/redist');
  const manifestPath = path.join(output, 'package-manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  await fs.writeFile(path.join(output, 'cef/sampcef-edition.json'), JSON.stringify({ name: 'Samp Cef', protocol: 1, storage: 'memory', clientSha256: manifest.files['cef/cef-client.dll'], r5: r5Profile, upstream: (await fs.readFile(path.join(root, 'PC/Windows/native/UPSTREAM_COMMIT.txt'), 'utf8')).trim() }, null, 2));
  await fs.copyFile(path.join(root, 'PC/Windows/native/upstream/LICENSE'), path.join(output, 'cef/SAMP-CEF-GPL-3.0.txt'));
  await fs.copyFile(path.join(root, 'tools/toolchains/d3dx/LICENSE.txt'), path.join(output, 'cef/D3DX-LICENSE.txt'));
  await fs.copyFile(path.join(root, 'tools/toolchains/d3dx/NOTICE.md'), path.join(output, 'cef/D3DX-NOTICE.md'));
  await fs.copyFile(path.join(root, 'PC/Windows/native/reference/SAMP-API/LICENSE'), path.join(output, 'cef/SAMP-API-MIT-LICENSE.txt'));
  for (const name of ['cef/D3DX9_43.dll', 'cef/sampcef-edition.json', 'cef/SAMP-CEF-GPL-3.0.txt', 'cef/D3DX-LICENSE.txt', 'cef/D3DX-NOTICE.md', 'cef/SAMP-API-MIT-LICENSE.txt']) {
    const data = await fs.readFile(path.join(output, name)); manifest.files[name] = crypto.createHash('sha256').update(data).digest('hex');
  }
  // Exact hashes of our previous builds allow owned-file updates without replacing edited mods.
  const history = new Map();
  const packages = path.join(root, 'PC/Windows/native/packages');
  const candidates = [path.join(root, 'PC/Windows/native/redist'), ...(await fs.readdir(packages).catch(() => [])).map(name => path.join(packages, name))];
  for (const previous of candidates) {
    if (path.resolve(previous) === output) continue;
    const prior = await fs.readFile(path.join(previous, 'package-manifest.json'), 'utf8').then(JSON.parse).catch(() => null);
    if (!prior || prior.target !== 'i686-pc-windows-msvc') continue;
    for (const [name, value] of Object.entries(prior.files || {})) {
      if (!/^[a-f0-9]{64}$/.test(value)) continue;
      if (!history.has(name)) history.set(name, new Set());
      history.get(name).add(value);
      for (const older of prior.previousFiles?.[name] || []) if (/^[a-f0-9]{64}$/.test(older)) history.get(name).add(older);
    }
  }
  manifest.previousFiles = Object.fromEntries([...history].map(([name, values]) => [name, [...values].slice(-32)]));
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  // Publicar apenas depois de conferir TODOS os arquivos. Nunca remover o pacote anterior.
  for (const [name, expected] of Object.entries(manifest.files)) {
    const data = await fs.readFile(path.join(output, name));
    if (crypto.createHash('sha256').update(data).digest('hex') !== expected) throw new Error(`Pacote incompleto ou alterado: ${name}`);
  }
  if (process.argv.includes('--publish')) {
    const directory = path.basename(output);
    if (!/^runtime-[a-f0-9-]+$/.test(directory)) throw new Error('Nome de pacote de publicacao invalido.');
    const pointer = path.join(root, 'PC/Windows/native/current-runtime.json');
    const temporary = pointer + '.' + crypto.randomUUID() + '.tmp';
    await fs.writeFile(temporary, JSON.stringify({ directory }, null, 2));
    await fs.rename(temporary, pointer);
    console.log('Runtime completo publicado: ' + directory);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
