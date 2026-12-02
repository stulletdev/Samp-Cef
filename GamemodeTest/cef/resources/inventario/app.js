'use strict';
(function () {
  var ui = window.SampCefUI;
  var slots = document.getElementById('slots');
  var feedback = document.getElementById('feedback');

  ui.bindClose();
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (button) {
    button.addEventListener('click', function () { ui.open(button.getAttribute('data-open')); });
  });

  ui.ready(function (data) {
    document.getElementById('title').textContent = data.title || 'Mochila';
    var items = Array.isArray(data.items) ? data.items : [];
    slots.innerHTML = '';
    for (var slot = 1; slot <= 8; slot++) {
      var item = null;
      for (var i = 0; i < items.length; i++) {
        if (Number(items[i].slot) === slot) { item = items[i]; break; }
      }
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'slot';
      button.disabled = !item;
      button.innerHTML = item
        ? '<span class="slot__icon">' + ui.escapeHtml(item.icon) + '</span>' +
          '<span class="slot__name">' + ui.escapeHtml(item.name) + '</span>' +
          '<span class="slot__meta">slot ' + slot + '</span>'
        : '<span class="slot__meta">vazio</span>';
      if (item) {
        button.addEventListener('click', function () {
          var chosen = this.getAttribute('data-slot');
          ui.send('select', { slot: chosen });
          feedback.textContent = 'Slot ' + chosen + ' enviado ao servidor. Aguardando decisão da gamemode.';
        });
        button.setAttribute('data-slot', String(slot));
      }
      slots.appendChild(button);
    }
  });
})();
