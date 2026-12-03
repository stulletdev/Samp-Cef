'use strict';
const fs = require('node:fs/promises');

const text = (value, fallback) => {
  const clean = String(value || fallback || '').replace(/[\r\n\t]+/g, ' ').trim();
  return clean.slice(0, 128);
};

async function loadDiscordPresenceConfig(file, env = process.env) {
  const saved = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => ({}));
  return {
    enabled: saved.enabled !== false && env.SAMPCEF_DISCORD_DISABLED !== '1',
    clientId: text(env.SAMPCEF_DISCORD_CLIENT_ID || saved.clientId, ''),
    largeImageKey: text(env.SAMPCEF_DISCORD_LARGE_IMAGE || saved.largeImageKey, ''),
    largeImageText: text(saved.largeImageText, 'Samp Cef')
  };
}

function activityFor(mode, server, config, startedAt = new Date()) {
  const activities = {
    lobby: { details: 'No launcher do Samp Cef', state: 'Escolhendo um servidor' },
    connecting: { details: 'Entrando em um servidor', state: text(server?.name, 'Preparando conexão') },
    playing: { details: 'Jogando no servidor', state: text(server?.name, 'Servidor SA-MP') }
  };
  const activity = { ...(activities[mode] || activities.lobby), startTimestamp: startedAt, instance: false };
  if (config.largeImageKey) {
    activity.largeImageKey = config.largeImageKey;
    activity.largeImageText = config.largeImageText;
  }
  return activity;
}

class DiscordPresence {
  constructor(config, options = {}) {
    this.config = config;
    this.logger = options.logger || console;
    this.createClient = options.createClient || (() => {
      const RPC = require('discord-rpc');
      return new RPC.Client({ transport: 'ipc' });
    });
    this.reconnectDelay = options.reconnectDelay || 15000;
    this.client = null;
    this.ready = false;
    this.closed = false;
    this.retry = null;
    this.mode = 'lobby';
    this.server = null;
    this.startedAt = new Date();
  }

  get enabled() { return this.config.enabled !== false && /^\d{15,22}$/.test(this.config.clientId); }

  async start() {
    if (!this.enabled || this.closed || this.client) return false;
    const client = this.createClient();
    this.client = client;
    client.on('ready', () => { this.ready = true; this.apply(); });
    client.on('disconnected', () => this.reconnect());
    client.on('error', error => this.logger.warn('[Discord] ' + (error.message || error)));
    try {
      await client.login({ clientId: this.config.clientId });
      return true;
    } catch (error) {
      this.logger.warn('[Discord] Rich Presence indisponível: ' + (error.message || error));
      this.reconnect();
      return false;
    }
  }

  reconnect() {
    this.ready = false;
    this.client = null;
    if (this.closed || this.retry) return;
    this.retry = setTimeout(() => { this.retry = null; this.start(); }, this.reconnectDelay);
    this.retry.unref?.();
  }

  lobby() { this.mode = 'lobby'; this.server = null; this.startedAt = new Date(); this.apply(); }
  connecting(server) { this.mode = 'connecting'; this.server = server; this.startedAt = new Date(); this.apply(); }
  playing(server) { this.mode = 'playing'; this.server = server; this.startedAt = new Date(); this.apply(); }

  async apply() {
    if (!this.ready || !this.client) return false;
    try {
      await this.client.setActivity(activityFor(this.mode, this.server, this.config, this.startedAt));
      return true;
    } catch (error) {
      this.logger.warn('[Discord] Não foi possível atualizar a atividade: ' + (error.message || error));
      return false;
    }
  }

  async stop() {
    this.closed = true;
    if (this.retry) clearTimeout(this.retry);
    const client = this.client;
    this.client = null;
    this.ready = false;
    if (!client) return;
    try { await client.clearActivity(); } catch (_) { /* Discord pode já ter fechado. */ }
    try { client.destroy(); } catch (_) { /* Encerramento idempotente. */ }
  }
}

module.exports = { DiscordPresence, activityFor, loadDiscordPresenceConfig };
