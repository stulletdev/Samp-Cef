'use strict';
(function () {
  const ui = window.SampCefUI;
  const byId = id => document.getElementById(id);
  const resume = byId('resume');
  const tabs = Array.from(document.querySelectorAll('[data-tab]'));
  const presets = Array.from(document.querySelectorAll('[data-setting="graphics"]'));
  let snapshot = { afk: 0, afkSeconds: 0, sessionSeconds: 0 };
  let receivedAt = performance.now(), pending = false, focused = false, retry;
  const count = value => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
  function duration(seconds) {
    seconds = count(seconds);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    return (hours ? String(hours).padStart(2, '0') + ':' : '') + String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  }
  function renderTime() {
    const elapsed = Math.max(0, (performance.now() - receivedAt) / 1000);
    byId('afk-duration').textContent = duration(count(snapshot.afkSeconds) + (Number(snapshot.afk) === 1 ? elapsed : 0));
    const session = duration(count(snapshot.sessionSeconds) + elapsed);
    byId('session-duration').textContent = session;
    byId('summary-duration').textContent = session;
  }
  function select(tab, focus) {
    tabs.forEach(button => {
      const selected = button === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      byId(button.getAttribute('aria-controls')).hidden = !selected;
    });
    if (focus) tab.focus();
  }
  function sendSetting(setting, value) {
    ui.send('setting', { setting: String(setting), value: String(value) });
  }
  function renderPreferences(data) {
    const graphics = ['Desempenho', 'Equilibrado', 'Qualidade'].includes(data.graphics) ? data.graphics : 'Equilibrado';
    presets.forEach(button => {
      const selected = button.dataset.value === graphics;
      button.setAttribute('aria-checked', String(selected));
      button.classList.toggle('is-selected', selected);
    });
    const voipMode = data.voipMode === 'Radio' ? 'Radio' : 'Proximidade';
    const voipKey = ['Z', 'B', 'Caps'].includes(data.voipKey) ? data.voipKey : 'Z';
    const voipHud = Number(data.voipHud) !== 0;
    byId('voip-mode').value = voipMode;
    byId('voip-key').value = voipKey;
    byId('voip-hud').checked = voipHud;
    byId('voice-key-preview').textContent = voipKey;
    byId('voice-preview-copy').textContent = voipHud
      ? 'HUD pronto · aguardando plugin VOIP do servidor'
      : 'HUD de voz oculto nesta sessão';
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault(); select(tabs[next], true);
    });
  });
  presets.forEach(button => button.addEventListener('click', () => sendSetting('graphics', button.dataset.value)));
  byId('voip-mode').addEventListener('change', event => sendSetting('voipMode', event.target.value));
  byId('voip-key').addEventListener('change', event => sendSetting('voipKey', event.target.value));
  byId('voip-hud').addEventListener('change', event => sendSetting('voipHud', event.target.checked ? '1' : '0'));
  resume.addEventListener('click', () => {
    if (pending || Number(snapshot.afk) !== 1) return;
    pending = true; resume.disabled = true;
    resume.querySelector('span').textContent = 'Voltando ao jogo…';
    byId('feedback').textContent = 'Aguardando confirmação do servidor.';
    ui.send('resume');
    retry = setTimeout(() => {
      pending = false; resume.disabled = Number(snapshot.afk) !== 1;
      resume.querySelector('span').textContent = 'Voltar ao jogo';
      byId('feedback').textContent = 'Sem resposta? Tente novamente ou pressione Esc.';
    }, 3000);
  });
  ui.ready(data => {
    snapshot = data; receivedAt = performance.now();
    const name = typeof data.name === 'string' && data.name ? data.name : 'Jogador';
    const active = Number(data.afk) === 1;
    byId('player-name').textContent = name;
    byId('session-name').textContent = name;
    byId('avatar').textContent = Array.from(name)[0].toLocaleUpperCase();
    byId('player-id').textContent = 'Jogador #' + count(data.id);
    byId('session-id').textContent = '#' + count(data.id);
    byId('online').textContent = count(data.online).toLocaleString('pt-BR');
    byId('ping').textContent = count(data.ping).toLocaleString('pt-BR');
    byId('afk-status').textContent = active ? 'Modo AFK ativo' : 'Retornando ao jogo';
    byId('session-mode').textContent = active ? 'AFK' : 'Ativo';
    renderPreferences(data);
    resume.disabled = !active || pending;
    if (!pending) byId('feedback').textContent = active ? 'Voltar ao jogo desativa o AFK.' : 'Aguardando o servidor fechar o menu.';
    if (active && !focused) { resume.focus(); focused = true; }
    renderTime();
  });
  const clock = setInterval(renderTime, 1000);
  const heartbeat = setInterval(() => { if (Number(snapshot.afk) === 1) ui.send('heartbeat'); }, 4000);
  window.addEventListener('pagehide', () => { clearInterval(clock); clearInterval(heartbeat); clearTimeout(retry); }, { once: true });
})();
