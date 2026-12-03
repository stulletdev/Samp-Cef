'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const defaults = () => ({ gtaPath: '', nickname: 'Jogador', favorites: [], history: [], servers: [
  { id: 'local', name: 'Samp Cef · Cidade de testes', address: '127.0.0.1:7777', description: 'Sua cidade começa aqui. Uma base limpa para criar algo seu.', tags: ['Desenvolvimento', 'Português', 'CEF'], featured: true }
] });
function parseAddress(input) {
  if (typeof input !== 'string' || input.length > 260) throw new Error('Informe um endereço no formato IP:porta.');
  const match = /^([a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?):(\d{1,5})$/i.exec(input.trim());
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 65532 || match[1].includes('..')) throw new Error('Endereço inválido. Use IP:porta (porta máxima 65532).');
  return { host: match[1].toLowerCase(), port: Number(match[2]), address: `${match[1].toLowerCase()}:${Number(match[2])}` };
}
function validateNickname(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_\[\]().$@=]{3,24}$/.test(value)) throw new Error('O nome deve ter de 3 a 24 caracteres, sem espaços ou acentos.');
  return value;
}
class Settings {
  constructor(directory) { this.file = path.join(directory, 'settings.json'); this.data = defaults(); }
  async load(legacyDirectory) {
    if (legacyDirectory && path.resolve(legacyDirectory) !== path.dirname(this.file)) {
      const legacyFile = path.join(legacyDirectory, 'settings.json');
      try {
        await fs.mkdir(path.dirname(this.file), { recursive: true });
        await fs.copyFile(legacyFile, this.file, require('node:fs').constants.COPYFILE_EXCL);
      } catch (error) {
        if (['EACCES', 'EPERM', 'EROFS'].includes(error.code)) {
          // Documentos pode estar protegido pelo Windows/OneDrive/Defender.
          // Continua usando a origem já conhecida em AppData, em vez de derrubar o launcher.
          this.file = legacyFile;
          this.warning = 'Não foi possível migrar as preferências para Documentos. Elas continuarão em AppData.';
        } else if (!['ENOENT', 'EEXIST'].includes(error.code)) throw error;
      }
    }
    try {
      const saved = JSON.parse(await fs.readFile(this.file, 'utf8'));
      if (typeof saved.gtaPath === 'string') this.data.gtaPath = saved.gtaPath;
      try { this.data.nickname = validateNickname(saved.nickname); } catch {}
      if (Array.isArray(saved.servers)) this.data.servers = saved.servers.slice(0, 100).filter(s => {
        try { parseAddress(s.address); return typeof s.id === 'string' && typeof s.name === 'string'; } catch { return false; }
      });
      if (!this.data.servers.length) this.data.servers = defaults().servers;
      for (const key of ['favorites', 'history']) if (Array.isArray(saved[key])) this.data[key] = saved[key].filter(v => typeof v === 'string').slice(0, 100);
    } catch (error) { if (error.code !== 'ENOENT') this.warning = 'As preferências estavam inválidas. Uma configuração padrão foi carregada.'; }
    return this.data;
  }
  save() {
    const snapshot = JSON.stringify(this.data, null, 2);
    this.pending = (this.pending || Promise.resolve()).catch(() => {}).then(async () => {
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      await fs.writeFile(this.file + '.tmp', snapshot);
      await fs.rename(this.file + '.tmp', this.file);
    });
    return this.pending;
  }
}
module.exports = { Settings, defaults, parseAddress, validateNickname };
