'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { Settings } = require('../lib/settings.cjs');

test('migra preferencias antigas sem sobrescrever Documentos nem apagar a origem', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-migration-'));
  try {
    const legacy = new Settings(path.join(root, 'legacy'));
    legacy.data.nickname = 'Jogador_Antigo';
    legacy.data.favorites = ['local'];
    await legacy.save();
    const current = new Settings(path.join(root, 'documents'));
    await current.load(path.dirname(legacy.file));
    assert.equal(current.data.nickname, 'Jogador_Antigo');
    assert.deepEqual(current.data.favorites, ['local']);
    current.data.nickname = 'Jogador_Novo';
    await current.save();
    await current.load(path.dirname(legacy.file));
    assert.equal(current.data.nickname, 'Jogador_Novo');
    assert.equal(JSON.parse(await fs.readFile(legacy.file, 'utf8')).nickname, 'Jogador_Antigo');
    const fresh = new Settings(path.join(root, 'fresh'));
    await fresh.load(path.join(root, 'missing'));
    assert.equal(fresh.data.nickname, 'Jogador');
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
