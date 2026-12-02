'use strict';
(function () {
  var ui = window.SampCefUI;
  var rows = document.getElementById('rows');

  ui.bindClose();
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (button) {
    button.addEventListener('click', function () { ui.open(button.getAttribute('data-open')); });
  });

  ui.ready(function (data) {
    var players = Array.isArray(data.players) ? data.players : [];
    if (!players.length) {
      rows.innerHTML = '<p class="ui-empty">Nenhum jogador conectado.</p>';
      return;
    }
    rows.innerHTML = players.map(function (player) {
      return '<div class="board__row">' +
        '<span><b>' + ui.escapeHtml(player.name) + '</b></span>' +
        '<span>' + ui.escapeHtml(player.score) + '</span>' +
        '<span>' + ui.escapeHtml(player.ping) + ' ms</span>' +
        '</div>';
    }).join('');
  });
})();
