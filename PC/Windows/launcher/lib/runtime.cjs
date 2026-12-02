'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { inspectSamp } = require('./samp-version.cjs');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function safeRelative(name) {
  return typeof name === 'string' && name.length < 240 && /^[a-zA-Z0-9_.\/-]+$/.test(name) && !name.startsWith('/') && name.split('/').every(v => v && v !== '.' && v !== '..') && !name.includes(':');
}
async function gameStatus(gtaPath) {
  const exists = async file => fs.stat(path.join(gtaPath, file)).then(s => s.isFile()).catch(() => false);
  const edition = gtaPath ? await fs.readFile(path.join(gtaPath, 'cef/sampcef-edition.json'), 'utf8').then(JSON.parse).catch(() => null) : null;
  const samp = !!gtaPath && await exists('samp.exe') && await exists('samp.dll');
  const version = samp ? await inspectSamp(gtaPath) : { version: '', label: '', supported: false };
  return { selected: !!gtaPath, game: !!gtaPath && await exists('gta_sa.exe'), samp, sampVersion: version.label, sampSupported: version.supported, sampExperimental: version.experimental === true, sampFingerprint: version.fingerprint || '', cef: !!gtaPath && edition?.protocol === 1 && edition?.storage === 'memory' && await exists('cef.asi') && await exists('cef/cef-client.dll'), asiLoader: !!gtaPath && (await exists('dinput8.dll') || await exists('vorbisHooked.dll')) };
}
async function validatePackage(packageDir) {
  const manifest = JSON.parse(await fs.readFile(path.join(packageDir, 'package-manifest.json'), 'utf8'));
  const entries = Array.isArray(manifest.files) ? manifest.files : Object.entries(manifest.files || {}).map(([file, data]) => ({ path: file, ...(typeof data === 'string' ? { sha256: data } : data) }));
  if (!entries.length || entries.length > 1000) throw new Error('Manifesto do runtime inválido. Compile o módulo nativo novamente.');
  for (const item of entries) {
    const file = item.path;
    if (!safeRelative(file) || !(file === 'cef.asi' || file.startsWith('cef/')) || !/^[a-f0-9]{64}$/i.test(item.sha256)) throw new Error('O pacote contém um caminho ou hash inválido.');
    const source = path.join(packageDir, file);
    if ((await fs.lstat(source)).isSymbolicLink() || hash(await fs.readFile(source)) !== item.sha256) throw new Error(`Arquivo do runtime alterado: ${file}`);
  }
  return entries;
}
async function readPackage(packageDir) {
  try { return await validatePackage(packageDir); }
  catch (error) {
    if (error.code === 'ENOENT') throw new Error('O pacote CEF está incompleto ou ainda está sendo preparado. Aguarde a compilação terminar e reabra o cliente. Nenhum arquivo do GTA foi alterado.');
    throw error;
  }
}
function previousHashes(manifest, name) {
  const values = manifest?.previousFiles?.[name];
  return Array.isArray(values) ? values.slice(0, 64).filter(v => typeof v === 'string' && /^[a-f0-9]{64}$/i.test(v)).map(v => v.toLowerCase()) : [];
}
async function installRuntime(packageDir, gtaPath) {
  if (!(await gameStatus(gtaPath)).game) throw new Error('Escolha uma pasta que contenha gta_sa.exe.');
  const entries = await readPackage(packageDir);
  const manifest = JSON.parse(await fs.readFile(path.join(packageDir, 'package-manifest.json'), 'utf8'));
  // Recusar arquivos existentes e junctions, em vez de sobrescrever mods do jogador.
  for (const item of entries) {
    const parts = item.path.split('/');
    for (let i = 1; i <= parts.length; i++) {
      const target = path.join(gtaPath, ...parts.slice(0, i));
      const stat = await fs.lstat(target).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });
      if (stat?.isSymbolicLink()) throw new Error('A instalação não aceita links ou junctions na pasta cef.');
    }
    const target = path.join(gtaPath, item.path);
    const existing = await fs.readFile(target).catch(e => { if (e.code !== 'ENOENT') throw e; return null; });
    const current = existing && hash(existing);
    // Só substitui um arquivo que seja exatamente uma versão publicada por nós; mods editados continuam protegidos.
    if (existing && current !== item.sha256 && !previousHashes(manifest, item.path).includes(current)) throw new Error(`Já existe outra versão de ${item.path}. Faça um backup e remova-a manualmente antes de instalar.`);
  }
  for (const item of entries) {
    const target = path.join(gtaPath, item.path);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(packageDir, item.path), target);
  }
  return gameStatus(gtaPath);
}
module.exports = { safeRelative, gameStatus, readPackage, installRuntime };
