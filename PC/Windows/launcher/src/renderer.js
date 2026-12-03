'use strict';
const $ = selector => document.querySelector(selector);
const previewState = { gtaPath: '', nickname: 'Jogador', favorites: [], history: [], servers: [{ id: 'local', name: 'Samp Cef · Cidade de testes', address: '127.0.0.1:7777', description: 'Base local de desenvolvimento.', tags: ['Desenvolvimento'] }], gameStatus: {}, runtimeAvailable: false, version: '0.1.0' };
const api = window.sampcef;
let state = structuredClone(previewState), currentView = 'home', query = {}, toastTimer, querying = false;
async function call(method, data) {
  if (!api) {
    if (method === 'state') return state;
    if (method === 'query') return { local: { online: false } };
    if (method === 'favorite') { state.favorites = state.favorites.includes(data) ? state.favorites.filter(id => id !== data) : [...state.favorites, data]; return state; }
    throw new Error('Esta é uma prévia visual. Abra o aplicativo Windows para usar essa função.');
  }
  const result = await api[method](data);
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
function toast(message, error = false) {
  clearTimeout(toastTimer); $('#toast').textContent = message; $('#toast').classList.toggle('error', error); $('#toast').hidden = false;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, error ? 8000 : 5000);
}
function icon(name, className = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon ' + className); svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use'); use.setAttribute('href', '#i-' + name); svg.append(use); return svg;
}
function text(tag, content, className) { const element = document.createElement(tag); element.textContent = content; if (className) element.className = className; return element; }
function updateState(data) {
  state = data; $('#profile-name').textContent = data.nickname; $('#avatar').textContent = data.nickname[0].toUpperCase(); $('#nickname').value = data.nickname;
  $('#favorite-count').textContent = data.favorites.length; $('#game-path').textContent = data.gtaPath || 'Nenhuma pasta selecionada';
  const status = data.gameStatus;
  for (const [id, complete, missing] of [['game', status.game, 'Não conectado'], ['samp', status.samp, 'Não verificado'], ['cef', status.cef, 'Não instalado']]) {
    const element = $('#check-' + id); element.textContent = complete ? 'Detectado' : missing; element.classList.toggle('complete', !!complete);
  }
  if (status.samp) { const badge = status.sampSupported ? (status.sampExperimental ? ' · experimental' : '') : ' · incompatível'; $('#check-samp').textContent = status.sampVersion + badge; $('#check-samp').classList.toggle('complete', !!status.sampSupported); }
  const ready = status.game && status.samp && status.sampSupported && status.cef && status.asiLoader;
  const incompatible = status.game && status.samp && !status.sampSupported;
  $('#client-status-title').textContent = ready ? 'Cliente preparado' : incompatible ? 'SA-MP incompatível' : status.game ? 'Falta pouco para jogar' : 'GTA não conectado';
  $('#client-status-text').textContent = ready ? 'Tudo pronto para iniciar o SA-MP.' : incompatible ? 'Use SA-MP R1, R3, 0.3.DL R1 ou a build R5-1 reconhecida.' : status.game ? 'Confira o módulo CEF e o ASI Loader na engrenagem.' : 'Configure a pasta do jogo na engrenagem.';
  $('#setup-title').textContent = ready ? 'Tudo pronto. Escolha seu próximo destino.' : incompatible ? 'SA-MP incompatível com o CEF' : status.game ? 'GTA conectado. Prepare seu cliente.' : 'GTA não conectado';
  $('#setup-description').textContent = ready ? 'O pacote da cidade é carregado dentro do jogo.' : incompatible ? 'Selecione uma instalação com SA-MP R1, R3, 0.3.DL R1 ou a build R5-1 reconhecida na engrenagem.' : 'Configure a pasta do GTA e seu nome na engrenagem, no canto superior direito.';
  $('#runtime-detail').textContent = data.runtimeAvailable ? 'O pacote nativo está disponível. A instalação adiciona cef.asi e a pasta cef ao GTA selecionado.' : 'Pacote nativo não encontrado. Execute Compilar-Cliente.bat na raiz do projeto antes de instalar.';
  $('#install-runtime').disabled = !data.runtimeAvailable || !status.game || !status.sampSupported;
  $('#samp-version-detail').textContent = !status.samp ? 'Selecione uma pasta com SA-MP instalado. Compatíveis: 0.3.7 R1, R3, 0.3.DL R1 e a build R5-1 reconhecida (experimental).' : status.sampExperimental ? `SA-MP ${status.sampVersion} detectado: build reconhecida, suporte experimental. Valide foco, mouse e descarte ao desconectar antes de usar em produção.` : status.sampSupported ? `SA-MP ${status.sampVersion} detectado: versão suportada pelo módulo.` : `SA-MP ${status.sampVersion} detectado: não suportado pelo módulo atual. Use 0.3.7 R1, R3, 0.3.DL R1 ou a build R5-1 reconhecida em uma instalação separada. Nenhum arquivo será substituído automaticamente.`;
  const favorite = data.favorites.includes('local'); $('#featured-favorite').setAttribute('aria-pressed', favorite); $('#featured-favorite').setAttribute('aria-label', favorite ? 'Remover cidade de testes dos favoritos' : 'Favoritar cidade de testes');
  renderList();
}
const views = ['home', 'play', 'servers', 'favorites', 'history'];
function showView(view) {
  if (!views.includes(view)) view = 'home';
  currentView = view;
  for (const name of views) $('#' + name + '-view').hidden = name !== view;
  document.querySelectorAll('.top-nav [data-view]').forEach(button => { button.classList.toggle('active', button.dataset.view === view); });
  renderList();
}
function serverRow(server) {
  const status = query[server.id]; const row = text('article', '', 'server-row');
  row.append(text('div', server.id === 'local' ? 'SC' : server.name.slice(0, 2).toUpperCase(), 'row-logo'));
  const info = text('div', '', 'row-info'); info.append(text('h2', server.name), text('p', server.address));
  const meta = text('div', '', 'row-meta'); const players = text('span', ''); players.append(icon('users'), document.createTextNode(status?.online ? `${status.players}/${status.maxPlayers} jogadores` : status ? 'Servidor offline' : 'Consultando…'));
  const ping = text('span', ''); ping.append(icon('signal'), document.createTextNode(status?.online ? `${status.ping} ms` : '—')); meta.append(players, ping); info.append(meta); row.append(info);
  const favorite = text('button', '', 'icon-button row-favorite'); const saved = state.favorites.includes(server.id); favorite.setAttribute('aria-label', (saved ? 'Remover dos favoritos: ' : 'Favoritar: ') + server.name); favorite.setAttribute('aria-pressed', saved); favorite.append(icon('heart')); favorite.addEventListener('click', () => toggleFavorite(server.id));
  const connect = text('button', 'Conectar', 'primary'); connect.addEventListener('click', () => connectTo(server.id, connect)); row.append(favorite, connect); return row;
}
function fillList(container, servers, empty) {
  container.replaceChildren();
  if (empty) empty.hidden = servers.length > 0;
  for (const server of servers) container.append(serverRow(server));
}
function renderList() {
  const term = $('#search').value.trim().toLocaleLowerCase('pt-BR');
  const all = state.servers;
  const favorites = all.filter(s => state.favorites.includes(s.id));
  const history = state.history.map(id => all.find(s => s.id === id)).filter(Boolean);
  const lists = [
    ['servers', '#server-list', '#empty-state', all.filter(s => (s.name + ' ' + s.address).toLocaleLowerCase('pt-BR').includes(term))],
    ['favorites', '#favorites-list', '#favorites-empty', favorites],
    ['history', '#history-list', '#history-empty', history]
  ];
  for (const [view, list, empty, servers] of lists) {
    const container = $(list);
    if (view !== currentView) { container.replaceChildren(); $(empty).hidden = true; continue; }
    fillList(container, servers, $(empty));
  }
  $('#favorite-count').textContent = state.favorites.length;
  $('#favorites-count').textContent = state.favorites.length;
  $('#history-count').textContent = history.length;
  $('#play-favorites-count').textContent = state.favorites.length;
  $('#play-history-count').textContent = history.length;
  $('#play-servers-count').textContent = all.length;
}
async function toggleFavorite(id) { try { updateState(await call('favorite', id)); } catch (error) { toast(error.message, true); } }
async function connectTo(id, button) {
  if (button) button.disabled = true;
  try {
    const latest = await call('state');
    if (!latest.gameStatus.game) {
      updateState(latest);
      toast('Para entrar na city, configure a pasta do GTA na engrenagem (Configurações).', true);
      return;
    }
    const result = await call('connect', id); toast(result.message); updateState(await call('state'));
  }
  catch (error) { toast(error.message, true); }
  finally { if (button) button.disabled = false; }
}
async function refresh() {
  if (querying) return; querying = true; $('#refresh').disabled = true;
  try {
    query = await call('query'); renderList();
    const local = query.local;
    const label = local?.online ? `${local.players}/${local.maxPlayers} jogadores · ${local.ping} ms` : 'Servidor local offline';
    const color = local?.online ? 'var(--green)' : '#c79bad';
    $('#featured-status').textContent = label; $('#play-status').textContent = label;
    $('#featured-status-dot').style.backgroundColor = color; $('#play-status-dot').style.backgroundColor = color;
  } catch (error) { toast(error.message, true); }
  finally { querying = false; $('#refresh').disabled = false; }
}
document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
$('.brand').addEventListener('click', event => { event.preventDefault(); showView('home'); });
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.action === 'settings') { $('#settings-feedback').textContent = ''; $('#settings-dialog').showModal(); }
  else if (button.dataset.action === 'docs') $('#docs-dialog').showModal();
  else if (button.dataset.action === 'add-server') { $('#server-feedback').textContent = ''; $('#add-server-dialog').showModal(); }
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } }));
document.querySelectorAll('[data-window]').forEach(button => button.addEventListener('click', async () => { try { await call('window', button.dataset.window); } catch (error) { toast(error.message, true); } }));
$('#featured-favorite').addEventListener('click', () => toggleFavorite('local'));
$('#featured-connect').addEventListener('click', event => connectTo('local', event.currentTarget));
$('#play-connect').addEventListener('click', event => connectTo('local', event.currentTarget));
$('#search').addEventListener('input', renderList); $('#refresh').addEventListener('click', refresh);
$('#choose-game').addEventListener('click', async () => { try { updateState(await call('chooseGame')); $('#settings-feedback').textContent = ''; } catch (error) { $('#settings-feedback').textContent = error.message; } });
$('#save-nickname').addEventListener('click', async () => { try { updateState(await call('saveNickname', $('#nickname').value)); $('#settings-feedback').textContent = 'Nome salvo.'; } catch (error) { $('#settings-feedback').textContent = error.message; } });
$('#install-runtime').addEventListener('click', async event => {
  const button = event.currentTarget; button.disabled = true; $('#settings-feedback').textContent = 'Preparando a instalação…';
  try { updateState(await call('install')); $('#settings-feedback').textContent = state.gameStatus.cef ? 'Módulo CEF detectado na pasta do jogo.' : 'Instalação cancelada.'; }
  catch (error) { $('#settings-feedback').textContent = error.message; }
  finally { button.disabled = !state.runtimeAvailable || !state.gameStatus.game || !state.gameStatus.sampSupported; }
});
$('#add-server-form').addEventListener('submit', async event => {
  event.preventDefault(); const button = event.target.querySelector('[type=submit]'); button.disabled = true;
  try { updateState(await call('addServer', { name: $('#server-name').value, address: $('#server-address').value })); $('#add-server-dialog').close(); event.target.reset(); showView('servers'); refresh(); toast('Servidor adicionado.'); }
  catch (error) { $('#server-feedback').textContent = error.message; }
  finally { button.disabled = false; }
});
$('#open-readme').addEventListener('click', async () => { try { await call('openDocs'); } catch (error) { toast(error.message, true); } });
(async () => { try { updateState(await call('state')); if (!api) $('#footer-state').textContent = 'Prévia visual · abra o aplicativo para conectar'; if (state.warning) toast(state.warning, true); await refresh(); } catch (error) { toast(error.message, true); } })();
