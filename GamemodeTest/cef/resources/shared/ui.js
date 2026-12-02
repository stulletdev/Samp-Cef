/* Ponte compartilhada entre qualquer modulo de interface e a gamemode.
   Uso: <html data-module="meu-modulo"> + SampCefUI.ready(fn) / SampCefUI.send(action, data). */
'use strict';
(function () {
  var name = document.documentElement.getAttribute('data-module') || 'unknown';
  var listeners = [];
  var lastData = null;
  var readySent = false;

  function post(type, extra) {
    var message = { type: type, module: name };
    if (extra) {
      Object.keys(extra).forEach(function (key) { message[key] = extra[key]; });
    }
    parent.postMessage(message, location.origin);
  }

  /* Acao generica: o Pawn recebe "modulo {json}" no evento sampcef:ui. */
  function send(action, data) {
    post('sampcef:ui', { payload: { action: action, data: data || {} } });
  }

  function onData(handler) {
    if (typeof handler !== 'function') return;
    listeners.push(handler);
    if (lastData !== null) handler(lastData, true);
  }

  /* Registra o receptor de dados e avisa o shell que o iframe esta pronto. */
  function ready(handler) {
    if (typeof handler === 'function') onData(handler);
    if (!readySent) {
      readySent = true;
      send('ready');
    }
  }

  function open(module) { send('open', { module: module }); }
  function close() { post('sampcef:close'); }

  function bindClose(selector) {
    var elements = document.querySelectorAll(selector || '[data-close]');
    Array.prototype.forEach.call(elements, function (element) {
      element.addEventListener('click', close);
    });
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }

  window.addEventListener('message', function (event) {
    if (event.source !== parent || event.origin !== location.origin) return;
    var message = event.data;
    if (!message || message.type !== 'sampcef:data') return;
    if (message.module && message.module !== name) return;
    lastData = message.payload && typeof message.payload === 'object' ? message.payload : {};
    listeners.forEach(function (handler) {
      try { handler(lastData, false); } catch (error) { console.error('[SampCefUI]', error); }
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') close();
  });

  window.SampCefUI = {
    name: name,
    ready: ready,
    onData: onData,
    send: send,
    open: open,
    close: close,
    bindClose: bindClose,
    escapeHtml: escapeHtml
  };
})();
