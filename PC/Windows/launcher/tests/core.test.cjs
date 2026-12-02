'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { Settings, parseAddress, validateNickname } = require('../lib/settings.cjs');
const { safeRelative, installRuntime } = require('../lib/runtime.cjs');
const { currentRuntime } = require('../lib/current-runtime.cjs');
const { buildPackage, createServer, safePath } = require('../../../../GamemodeTest/resource-server/server.cjs');
const sha = body => crypto.createHash('sha256').update(body).digest('hex');

test('enderecos e nomes validos', () => {
  assert.deepEqual(parseAddress('127.0.0.1:7777'), { host: '127.0.0.1', port: 7777, address: '127.0.0.1:7777' });
  assert.equal(parseAddress('PLAY.Example.com:7777').host, 'play.example.com');
  assert.equal(validateNickname('Meu_Nome'), 'Meu_Nome');
});
test('rejeita injecao de argumentos, portas e apelidos invalidos', () => {
  for (const input of ['127.0.0.1:0', '127.0.0.1:65535', 'x:7777 -nAdmin', 'http://host:80', 'a..b:80', 'x:123456']) assert.throws(() => parseAddress(input));
  for (const input of ['', 'oi', 'nome com espaço', '-nAdmin', 'joão', 'a'.repeat(25), null]) assert.throws(() => validateNickname(input));
});
test('caminhos nunca escapam da pasta do pacote', () => {
  for (const input of ['../secret', '/cef/file', 'cef/../x', 'C:/file', 'cef\\x', 'cef//x', 'cef/%2e%2e/x', 'cef/x:stream']) {
    assert.equal(safeRelative(input), false, input); assert.equal(safePath(input), false, input);
  }
  assert.equal(safeRelative('cef/locales/pt-BR.pak'), true);
});
test('preferencias persistem e gravacoes concorrentes sao serializadas', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-test-settings-')); t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const settings = new Settings(dir); await settings.load(); settings.data.nickname = 'Pessoa_1'; const first = settings.save(); settings.data.nickname = 'Pessoa_2'; await Promise.all([first, settings.save()]);
  const restored = new Settings(dir); await restored.load(); assert.equal(restored.data.nickname, 'Pessoa_2');
});
test('preferencias invalidas nao derrubam o cliente', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-test-corrupt-')); t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'settings.json'), '{broken'); const settings = new Settings(dir); await settings.load(); assert.equal(settings.data.nickname, 'Jogador'); assert.ok(settings.warning);
});
test('runtime publicado e imutavel mesmo quando o apontador muda', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-test-pointer-')); t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'current-runtime.json'), JSON.stringify({ directory: 'runtime-a123' }));
  const selected = currentRuntime(dir);
  await fs.writeFile(path.join(dir, 'current-runtime.json'), JSON.stringify({ directory: 'runtime-b456' }));
  assert.equal(selected, path.join(dir, 'packages', 'runtime-a123'));
  assert.equal(currentRuntime(dir), path.join(dir, 'packages', 'runtime-b456'));
  await fs.writeFile(path.join(dir, 'current-runtime.json'), JSON.stringify({ directory: '../outside' })); assert.throws(() => currentRuntime(dir), /inválida/);
});
test('pacote ausente retorna recuperacao clara em vez de ENOENT', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-test-missing-')); t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const pkg = path.join(dir, 'pkg'), game = path.join(dir, 'game'); await fs.mkdir(pkg); await fs.mkdir(game); await fs.writeFile(path.join(game, 'gta_sa.exe'), 'fixture');
  await fs.writeFile(path.join(pkg, 'package-manifest.json'), JSON.stringify({ files: { 'cef.asi': 'a'.repeat(64) } }));
  await assert.rejects(installRuntime(pkg, game), /pacote CEF está incompleto/);
  assert.equal(await fs.readFile(path.join(game, 'gta_sa.exe'), 'utf8'), 'fixture');
});
test('instalacao verifica hashes e preserva outro mod', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-test-install-')); t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const pkg = path.join(dir, 'pkg'), game = path.join(dir, 'game'); await fs.mkdir(pkg); await fs.mkdir(game); await fs.writeFile(path.join(game, 'gta_sa.exe'), 'fixture');
  const body = Buffer.from('native-fixture'); await fs.writeFile(path.join(pkg, 'cef.asi'), body); await fs.writeFile(path.join(pkg, 'package-manifest.json'), JSON.stringify({ files: { 'cef.asi': sha(body) } }));
  await fs.writeFile(path.join(game, 'cef.asi'), 'user-mod'); await assert.rejects(installRuntime(pkg, game), /outra versão/); assert.equal(await fs.readFile(path.join(game, 'cef.asi'), 'utf8'), 'user-mod');
  const older = Buffer.from('previous-native');
  await fs.writeFile(path.join(game, 'cef.asi'), older);
  await fs.writeFile(path.join(pkg, 'package-manifest.json'), JSON.stringify({ files: { 'cef.asi': sha(body) }, previousFiles: { 'cef.asi': [sha(older)] } }));
  await installRuntime(pkg, game); assert.equal(await fs.readFile(path.join(game, 'cef.asi'), 'utf8'), body.toString());
  await fs.writeFile(path.join(pkg, 'cef.asi'), 'tampered'); await assert.rejects(installRuntime(pkg, game), /alterado/);
});
test('manifesto tem recursos, tamanhos e SHA256 consistentes', async () => {
  const bundle = await buildPackage(path.resolve(__dirname, '../../../../GamemodeTest/cef'));
  assert.equal(bundle.manifest.protocol, 1); assert.equal(bundle.manifest.resources.welcome.entry, 'resources/welcome/index.html');
  assert.ok(bundle.files.has('shell/resources.json'));
  let total = 0;
  for (const entry of bundle.manifest.files) { const data = bundle.files.get(entry.path).body; assert.equal(entry.size, data.length); assert.equal(entry.sha256, sha(data)); total += data.length; }
  assert.equal(total, bundle.manifest.totalBytes);
});
test('HTTP so entrega arquivos publicados; sem source, listagem ou travessia', async t => {
  const bundle = await buildPackage(path.resolve(__dirname, '../../../../GamemodeTest/cef')); const server = createServer(bundle);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(base + '/manifest.json')).status, 200);
  const asset = await fetch(base + '/assets/resources/welcome/index.html'); assert.equal(asset.status, 200); assert.match(asset.headers.get('content-type'), /text\/html/); assert.equal(asset.headers.get('cache-control'), 'no-store');
  for (const target of ['/assets/../server/config.json', '/assets/%2e%2e/server.cfg', '/assets/resources/', '/server.cjs', '/assets/a.dll']) assert.equal((await fetch(base + target)).status, 404);
  assert.equal((await fetch(base + '/manifest.json', { method: 'POST' })).status, 405);
});
