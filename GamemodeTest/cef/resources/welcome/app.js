'use strict';
document.getElementById('close').addEventListener('click', () => parent.postMessage({ type: 'sampcef:close' }, location.origin));
document.getElementById('hello').addEventListener('click', () => { parent.postMessage({ type: 'sampcef:hello' }, location.origin); document.getElementById('feedback').textContent = 'Evento enviado. Confira a mensagem no chat da cidade.'; });
window.addEventListener('keydown', event => { if (event.key === 'Escape') parent.postMessage({ type: 'sampcef:close' }, location.origin); });
