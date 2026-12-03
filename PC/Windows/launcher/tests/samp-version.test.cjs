'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { readFileVersion, describeVersion, inspectSamp, matchesR5Profile } = require('../lib/samp-version.cjs');
const r5Profile = require('../lib/samp-r5-profile.json');

const fixture = require('./fixtures/samp-pe.cjs');
test('le a versao PE sem carregar samp.dll', () => {
  assert.equal(readFileVersion(fixture(5)), '0.3.7.5');
  assert.equal(readFileVersion(fixture(0)), '0.3.7.0');
  assert.equal(readFileVersion(fixture(2)), '0.3.7.2');
});
test('R5 sem fingerprint e R2 nao sao apresentados como suportados', () => {
  assert.deepEqual(describeVersion('0.3.7.5'), { version: '0.3.7.5', label: '0.3.7 R5', supported: false });
  assert.equal(describeVersion('0.3.7.1').supported, false);
  for (const version of ['0.3.7.0', '0.3.7.2', '0.3.8.0']) assert.equal(describeVersion(version).supported, true);
});
test('R5 so e aceito com o fingerprint exato do perfil', async () => {
  assert.equal(r5Profile.version, '0.3.7.5');
  assert.match(r5Profile.sha256, /^[a-f0-9]{64}$/);
  assert.equal(matchesR5Profile(Buffer.alloc(0)), false);
  assert.equal(matchesR5Profile(fixture(5)), false);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-r5-'));
  try {
    await fs.writeFile(path.join(directory, 'samp.dll'), fixture(5));
    const status = await inspectSamp(directory);
    assert.equal(status.version, '0.3.7.5');
    assert.equal(status.supported, false);
    assert.equal(status.experimental, undefined);
  } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
test('PE truncado, recursos invalidos e arquiteturas diferentes sao rejeitados', () => {
  assert.equal(readFileVersion(Buffer.alloc(0)), null);
  const bytes = fixture(5); bytes.writeUInt32LE(0xffffff00, 0x3c); assert.equal(readFileVersion(bytes), null);
  const x64 = fixture(5); x64.writeUInt16LE(0x8664, 0x84); assert.equal(readFileVersion(x64), null);
  const invalid = fixture(5); invalid.writeUInt32LE(0x7ffffff0, 0x214); assert.equal(readFileVersion(invalid), null);
});
