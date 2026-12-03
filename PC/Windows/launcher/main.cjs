'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, session } = require('electron');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const { Settings, parseAddress, validateNickname } = require('./lib/settings.cjs');
const { gameStatus, readPackage, installRuntime } = require('./lib/runtime.cjs');
const { queryServer } = require('./lib/server-query.cjs');
const { applySampSettings } = require('./lib/samp-registry.cjs');
const { currentRuntime } = require('./lib/current-runtime.cjs');
const { DiscordPresence, loadDiscordPresenceConfig } = require('./lib/discord-presence.cjs');
let window, settings, discordPresence, gameMonitor, gameMonitorGeneration = 0, busy = false, lastLaunch = 0, activeQuery;
if (!app.isPackaged && process.env.NODE_ENV === 'test' && process.env.SAMPCEF_TEST_USER_DATA) app.setPath('userData', process.env.SAMPCEF_TEST_USER_DATA);
// No pacote distribuido, o runtime fica ao lado do executavel, nunca dentro do ASAR.
const packageDir = () => app.isPackaged ? path.join(path.dirname(app.getPath('exe')), 'native-runtime') : currentRuntime(path.resolve(__dirname, '../native'));
const ok = data => ({ ok: true, data });
function gameIsRunning() {
  return new Promise(resolve => {
    execFile('tasklist.exe', ['/FI', 'IMAGENAME eq gta_sa.exe', '/NH', '/FO', 'CSV'], { windowsHide: true, timeout: 5000 }, (error, stdout) => {
      resolve(!error && /"gta_sa\.exe"/i.test(stdout));
    });
  });
}
function monitorGame(server) {
  if (gameMonitor) clearInterval(gameMonitor);
  const generation = ++gameMonitorGeneration;
  const started = Date.now(); let seen = false, checking = false;
  const check = async () => {
    if (checking) return;
    checking = true;
    const running = await gameIsRunning();
    checking = false;
    if (generation !== gameMonitorGeneration) return;
    if (running && !seen) { seen = true; discordPresence?.playing(server); }
    else if (!running && seen) {
      clearInterval(gameMonitor); gameMonitor = null; gameMonitorGeneration++; discordPresence?.lobby();
    } else if (!running && Date.now() - started > 30000) {
      clearInterval(gameMonitor); gameMonitor = null; gameMonitorGeneration++; discordPresence?.lobby();
    }
  };
  gameMonitor = setInterval(check, 2500);
  gameMonitor.unref?.();
  check();
}
function handle(channel, handler) {
  ipcMain.handle(channel, async (event, data) => {
    if (event.sender !== window?.webContents || event.senderFrame !== window.webContents.mainFrame) return { ok: false, error: 'Origem não autorizada.' };
    try { return ok(await handler(data)); } catch (error) { return { ok: false, error: error.message || 'Não foi possível concluir a operação.' }; }
  });
}
async function state() {
  const runtimeAvailable = await fs.stat(path.join(packageDir(), 'package-manifest.json')).then(s => s.isFile()).catch(() => false);
  return { ...settings.data, gameStatus: await gameStatus(settings.data.gtaPath), runtimeAvailable, version: app.getVersion(), warning: settings.warning || '' };
}
function registerHandlers() {
  handle('state', state);
  handle('choose-game', async () => {
    const result = await dialog.showOpenDialog(window, { title: 'Escolha a pasta do GTA San Andreas', properties: ['openDirectory'] });
    if (!result.canceled) {
      const target = result.filePaths[0];
      if (!(await gameStatus(target)).game) throw new Error('Essa pasta não contém gta_sa.exe. Escolha a pasta principal do jogo.');
      settings.data.gtaPath = target; await settings.save();
    }
    return state();
  });
  handle('save-nickname', async nickname => { settings.data.nickname = validateNickname(nickname); await settings.save(); return state(); });
  handle('add-server', async input => {
    if (!input || typeof input.name !== 'string' || !input.name.trim() || input.name.length > 64) throw new Error('Informe um nome com até 64 caracteres.');
    const { address } = parseAddress(input.address);
    if (settings.data.servers.some(s => s.address === address)) throw new Error('Esse servidor já está na sua lista.');
    if (settings.data.servers.length >= 100) throw new Error('Limite de 100 servidores atingido.');
    settings.data.servers.push({ id: require('node:crypto').randomUUID(), name: input.name.trim(), address, description: 'Servidor adicionado por você.', tags: ['Personalizado'] });
    await settings.save(); return state();
  });
  handle('favorite', async id => {
    if (!settings.data.servers.some(s => s.id === id)) throw new Error('Servidor não encontrado.');
    settings.data.favorites = settings.data.favorites.includes(id) ? settings.data.favorites.filter(v => v !== id) : [...settings.data.favorites, id];
    await settings.save(); return state();
  });
  handle('query', () => {
    if (!activeQuery) activeQuery = Promise.all(settings.data.servers.map(async server => [server.id, await queryServer(server.address).catch(() => ({ online: false }))])).then(Object.fromEntries).finally(() => { activeQuery = null; });
    return activeQuery;
  });
  handle('connect', async id => {
    if (Date.now() - lastLaunch < 10000) throw new Error('O SA-MP já está sendo iniciado. Aguarde alguns segundos.');
    const server = settings.data.servers.find(s => s.id === id);
    if (!server) throw new Error('Escolha um servidor antes de conectar.');
    const status = await gameStatus(settings.data.gtaPath);
    if (!status.game) throw new Error('Para entrar na city, configure a pasta do GTA na engrenagem (Configurações).');
    if (!status.samp) throw new Error('SA-MP não encontrado na pasta do GTA. Confira a instalação na engrenagem (Configurações).');
    if (!status.sampSupported) throw new Error(`SA-MP ${status.sampVersion}: incompatível com este CEF. Use 0.3.7 R1, R3, 0.3.DL R1 ou a build R5-1 reconhecida (experimental) em uma instalação separada e selecione-a na engrenagem.`);
    if (!status.cef) throw new Error('Instale o módulo CEF pela engrenagem (Configurações) antes de entrar na city.');
    if (!status.asiLoader) throw new Error('Instale um ASI Loader compatível com seu GTA. O launcher não sobrescreve DLLs do jogo.');
    const { host, port } = parseAddress(server.address);
    // O samp.exe só lê o apelido e o caminho do GTA do registro; -n é ignorado.
    await applySampSettings({ gtaPath: settings.data.gtaPath, nickname: validateNickname(settings.data.nickname) });
    discordPresence?.connecting(server);
    const child = spawn(path.join(settings.data.gtaPath, 'samp.exe'), [host + ':' + port], { cwd: settings.data.gtaPath, detached: true, stdio: 'ignore', shell: false });
    try { await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); }); }
    catch (error) { discordPresence?.lobby(); throw error; }
    child.unref(); lastLaunch = Date.now();
    monitorGame(server);
    settings.data.history = [id, ...settings.data.history.filter(v => v !== id)].slice(0, 30); await settings.save();
    return { message: 'SA-MP iniciado. O pré-carregamento começa após a conexão CEF com a cidade.' };
  });
  handle('install', async () => {
    if (busy) throw new Error('Já existe uma instalação em andamento.');
    const status = await gameStatus(settings.data.gtaPath);
    if (!status.game || !status.sampSupported) throw new Error('Selecione na engrenagem uma instalação com GTA e SA-MP 0.3.7 R1, R3, 0.3.DL R1 ou a build R5-1 reconhecida antes de instalar o CEF.');
    const result = await dialog.showMessageBox(window, { type: 'question', buttons: ['Cancelar', 'Instalar CEF'], defaultId: 0, cancelId: 0, title: 'Instalar módulo CEF', message: 'Adicionar cef.asi e a pasta cef ao seu GTA?', detail: 'Nenhum arquivo diferente será sobrescrito. Feche o jogo antes de continuar. Um ASI Loader deve estar instalado separadamente.' });
    if (result.response !== 1) return state();
    busy = true;
    try { await installRuntime(packageDir(), settings.data.gtaPath); return await state(); } finally { busy = false; }
  });
  handle('window', action => { if (action === 'minimize') window.minimize(); else if (action === 'maximize') window.isMaximized() ? window.unmaximize() : window.maximize(); else if (action === 'close') window.close(); });
  handle('open-docs', async () => {
    const target = app.isPackaged ? path.join(path.dirname(app.getPath('exe')), 'LEIA-ME.md') : path.resolve(__dirname, '../../../README.md');
    await fs.access(target); const error = await shell.openPath(target); if (error) throw new Error(error);
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(async () => {
    const testMode = !app.isPackaged && process.env.NODE_ENV === 'test' && process.env.SAMPCEF_TEST_USER_DATA;
    const preferencesDir = testMode ? app.getPath('userData') : path.join(app.getPath('documents'), 'Samp Cef');
    settings = new Settings(preferencesDir);
    await settings.load(testMode ? undefined : app.getPath('userData'));
    if (!settings.warning) await settings.save();
    const discordConfig = await loadDiscordPresenceConfig(path.join(__dirname, 'discord-presence.json'));
    discordPresence = new DiscordPresence(discordConfig);
    discordPresence.lobby();
    discordPresence.start();
    if (!discordPresence.enabled) console.info('[Discord] Rich Presence desativado: configure clientId em discord-presence.json.');
    app.setAppUserModelId('SampCef.Launcher');
    registerHandlers();
    session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
    window = new BrowserWindow({ width: 1440, height: 940, minWidth: 980, minHeight: 700, frame: false, backgroundColor: '#141923', show: false, title: 'Samp Cef', icon: path.join(__dirname, 'src/assets/icon.ico'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), sandbox: true, nodeIntegration: false, contextIsolation: true, webSecurity: true, devTools: !app.isPackaged } });
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    window.webContents.on('will-navigate', event => event.preventDefault());
    window.once('ready-to-show', () => window.show());
    await window.loadFile(path.join(__dirname, 'src/index.html'));
  }).catch(error => { dialog.showErrorBox('Samp Cef', error.message); app.quit(); });
  app.on('before-quit', () => { gameMonitorGeneration++; if (gameMonitor) clearInterval(gameMonitor); discordPresence?.stop(); });
  app.on('window-all-closed', () => app.quit());
}
