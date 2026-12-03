'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { DiscordPresence, activityFor, loadDiscordPresenceConfig } = require('../lib/discord-presence.cjs');

test('configuracao do Discord aceita arquivo e override por ambiente', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sampcef-discord-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'discord.json');
  await fs.writeFile(file, JSON.stringify({ clientId: '123456789012345678', largeImageKey: 'sampcef', largeImageText: 'Cidade' }));
  assert.deepEqual(await loadDiscordPresenceConfig(file, {}), { enabled: true, clientId: '123456789012345678', largeImageKey: 'sampcef', largeImageText: 'Cidade' });
  assert.equal((await loadDiscordPresenceConfig(file, { SAMPCEF_DISCORD_CLIENT_ID: '987654321098765432' })).clientId, '987654321098765432');
  assert.equal((await loadDiscordPresenceConfig(file, { SAMPCEF_DISCORD_DISABLED: '1' })).enabled, false);
});

test('atividades distinguem lobby, conexao e servidor sem divulgar endereco', () => {
  const config = { largeImageKey: 'sampcef', largeImageText: 'Samp Cef' };
  const server = { name: 'Minha Cidade', address: '10.0.0.2:7777' };
  assert.equal(activityFor('lobby', null, config).state, 'Escolhendo um servidor');
  assert.equal(activityFor('connecting', server, config).details, 'Entrando em um servidor');
  const playing = activityFor('playing', server, config);
  assert.equal(playing.state, 'Minha Cidade');
  assert.equal(JSON.stringify(playing).includes(server.address), false);
  assert.equal(playing.largeImageKey, 'sampcef');
});

test('presence guarda estado antes do Discord ficar pronto', async () => {
  const handlers = {}, activities = [];
  const fake = {
    on: (name, callback) => { handlers[name] = callback; },
    login: async () => {},
    setActivity: async activity => activities.push(activity),
    clearActivity: async () => {},
    destroy: () => {}
  };
  const presence = new DiscordPresence({ clientId: '123456789012345678', largeImageKey: '', largeImageText: '' }, { createClient: () => fake, logger: { warn() {} } });
  presence.playing({ name: 'Servidor Teste' });
  await presence.start();
  handlers.ready();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(activities.at(-1).details, 'Jogando no servidor');
  assert.equal(activities.at(-1).state, 'Servidor Teste');
  await presence.stop();
});
