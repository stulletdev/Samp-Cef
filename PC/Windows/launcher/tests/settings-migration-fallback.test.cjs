'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const settingsModule = require('../lib/settings.cjs');

test('usa AppData quando a migração para Documentos é bloqueada', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-migration-fallback-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const legacy = path.join(root, 'legacy');
  const documents = path.join(root, 'documents');
  await fs.mkdir(legacy, { recursive: true });
  await fs.writeFile(path.join(legacy, 'settings.json'), JSON.stringify({ ...settingsModule.defaults(), nickname: 'AppData_User' }));

  const originalCopyFile = fs.copyFile;
  fs.copyFile = async () => { const error = new Error('acesso negado'); error.code = 'EACCES'; throw error; };
  try {
    const settings = new settingsModule.Settings(documents);
    await settings.load(legacy);
    assert.equal(settings.data.nickname, 'AppData_User');
    assert.equal(settings.file, path.join(legacy, 'settings.json'));
    assert.match(settings.warning, /AppData/);
    settings.data.nickname = 'AppData_Novo';
    await settings.save();
    assert.match(await fs.readFile(path.join(legacy, 'settings.json'), 'utf8'), /AppData_Novo/);
  } finally {
    fs.copyFile = originalCopyFile;
  }
});
