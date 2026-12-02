'use strict';
const frame = document.getElementById('resource');
const bridge = typeof cef === 'object' ? cef : null;
let resources = {}, visible = false, currentName = '', currentData = {}, loadId = 0;

function fail(message) {
  const element = document.getElementById('error');
  element.textContent = message;
  element.hidden = false;
}

function deliver(payload) {
  if (!visible || !frame.contentWindow) return;
  frame.contentWindow.postMessage({ type: 'sampcef:data', module: currentName, payload: payload }, location.origin);
}

function hide() {
  visible = false;
  currentName = '';
  currentData = {};
  frame.hidden = true;
  frame.src = 'about:blank';
  bridge?.set_focus(false);
}

// O indice ja esta no pacote em memoria. Nenhum recurso remoto e executado aqui.
fetch('resources.json').then(r => {
  if (!r.ok) throw new Error('Indice indisponivel');
  return r.json();
}).then(data => {
  resources = data;
  if (!bridge) { fail('Abra esta interface dentro do cliente Samp Cef.'); return; }

  bridge.on('sampcef:show', (name, focus, data) => {
    if (typeof name !== 'string' || !Object.hasOwn(resources, name)) {
      fail('Interface nao registrada: ' + String(name).slice(0, 64));
      return;
    }
    const entry = resources[name].entry;
    if (!/^resources\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_./-]+$/.test(entry) || entry.split('/').includes('..')) return;

    let payload = {};
    if (typeof data === 'string' && data) {
      try { payload = JSON.parse(data); } catch (_) { payload = {}; }
    }
    currentName = name;
    currentData = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};

    // Query unica: reabrir o mesmo modulo sempre recarrega e entrega dados novos.
    frame.src = '../' + entry + '?_=' + (++loadId);
    frame.hidden = false;
    visible = true;
    bridge.set_focus(Number(focus) === 1);
  });

  bridge.on('sampcef:hide', hide);

  // Empurra dados para o modulo visivel sem reabrir a pagina (ex.: HUD a cada segundo).
  bridge.on('sampcef:data', data => {
    if (!visible) return;
    if (typeof data === 'string' && data) {
      try { data = JSON.parse(data); } catch (_) { return; }
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    currentData = Object.assign({}, currentData, data);
    deliver(currentData);
  });

  bridge.emit('sampcef:ready', '1');
}).catch(error => {
  fail('Falha no pacote CEF: ' + error.message);
  bridge?.emit('sampcef:error', 'index');
});

window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== location.origin || !visible) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'sampcef:close') {
    hide();
    bridge?.emit('sampcef:close', '1');
  } else if (data.type === 'sampcef:hello') {
    bridge?.emit('sampcef:hello', '1');
  } else if (data.type === 'sampcef:ui') {
    // O modulo nunca pode agir em nome de outro: o nome vem do shell, nao do iframe.
    if (data.module && data.module !== currentName) return;
    const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
    let encoded;
    try { encoded = JSON.stringify(payload); } catch (_) { return; }
    if (!encoded || encoded.length > 4096) return;
    bridge?.emit('sampcef:ui', currentName, encoded);
    if (payload.action === 'ready') deliver(currentData);
  }
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && visible) {
    hide();
    bridge?.emit('sampcef:close', '1');
  }
});
