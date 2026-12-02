'use strict';
(function () {
  var ui = window.SampCefUI;
  var byId = function (id) { return document.getElementById(id); };

  ui.bindClose();
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (button) {
    button.addEventListener('click', function () { ui.open(button.getAttribute('data-open')); });
  });

  ui.ready(function (data) {
    byId('name').textContent = data.name || 'Jogador';
    byId('health').textContent = data.health != null ? data.health : '—';
    byId('armour').textContent = data.armour != null ? data.armour : '—';
    byId('money').textContent = data.money != null ? '$' + data.money : '—';
    byId('online').textContent = data.online != null ? data.online : '—';
    byId('health-bar').style.width = Math.max(0, Math.min(100, Number(data.health) || 0)) + '%';
    byId('armour-bar').style.width = Math.max(0, Math.min(100, Number(data.armour) || 0)) + '%';
  });
})();
