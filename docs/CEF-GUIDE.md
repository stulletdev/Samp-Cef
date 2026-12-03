# Guia completo de interfaces CEF

Este guia ensina a criar **qualquer tipo de interface** para a gamemode de testes usando o sistema já montado: HTML + CSS + JavaScript no cliente, Pawn no servidor. Ele é um cookbook — comece pela estrutura, consulte a referência e copie a receita que precisar.

Índice:

1. [Antes de começar](#1-antes-de-começar)
2. [Estrutura e convenções](#2-estrutura-e-convenções)
3. [Contrato de comunicação](#3-contrato-de-comunicação)
4. [Referência de APIs](#4-referência-de-apis)
5. [Cookbook](#5-cookbook)
6. [Segurança e autoridade](#6-segurança-e-autoridade)
7. [Limites e performance](#7-limites-e-performance)
8. [UX: foco, teclado e responsividade](#8-ux-foco-teclado-e-responsividade)
9. [Checklist de um módulo novo](#9-checklist-de-um-módulo-novo)
10. [Solução de problemas](#10-solução-de-problemas)
11. [Cheat sheet](#11-cheat-sheet)

Documentos relacionados: [`COMO-CRIAR-SERVIDOR.md`](COMO-CRIAR-SERVIDOR.md) (comece aqui se está montando um servidor), [`ARCHITECTURE.md`](ARCHITECTURE.md) (transporte e ciclo de sessão), [`UI-MODULES.md`](UI-MODULES.md) (contrato curto do sistema modular), [`STATUS.md`](STATUS.md) (o que foi e não foi validado).

---

## 1. Antes de começar

### Quando usar CEF

| Precisa de… | Use |
|---|---|
| Texto simples, contador, timer de round | Textdraw / gametext |
| Pergunta rápida com 2–4 opções | Dialog nativo |
| Lista rica, cards, imagens, tabela, formulário, navegação entre telas | **CEF** |
| HUD com barras, ícones e dados vindos do servidor em tempo real | **CEF** |

CEF é um navegador isolado desenhado sobre o GTA. **Tudo o que aparece vem do pacote web publicado pelo servidor**; nada é lido do disco do jogador, e nada é salvo no disco pelo nosso gerenciador.

### Limitações que definem o desenho

- **Um módulo visível por vez** no shell (`iframe` único). Para dois painéis simultâneos, monte-os dentro do mesmo módulo — veja [5.16](#516-múltiplos-painéis-ao-mesmo-tempo).
- **O JavaScript não decide regras.** Ele envia pedidos; o Pawn valida e aplica.
- **Reconnect atualiza o pacote.** Editou um arquivo web? Reinicie o serviço de recursos e reconecte.
- **Sem internet:** nada de CDN, `fetch` externo, `eval`, formulários remotos ou `file://`.
- **Sem validação em jogo nesta base:** compiles e testes automatizados não provam comportamento dentro do GTA.

### Camadas

```text
Pawn (regras + sampcef_ui.inc)
   │  cef_emit_event / cef_subscribe  (UDP 7779)
   ▼
Cliente nativo → CEF → shell (iframe)
   ▲
   │  manifesto + arquivos (HTTP 7780, assassinado ao desconectar)
Servidor de recursos (cef/shell + cef/resources)
```

---

## 2. Estrutura e convenções

### Um módulo mínimo

```text
GamemodeTest/cef/resources/meu_modulo/
  resource.json   {"title":"Meu módulo","entry":"index.html","version":"1.0.0"}
  index.html      <html lang="pt-BR" data-module="meu_modulo">
  style.css       estilos só deste módulo
  app.js          lógica só deste módulo
```

Use a biblioteca comum com caminhos relativos:

```html
<link rel="stylesheet" href="../shared/ui.css">
<link rel="stylesheet" href="style.css">
<script src="../shared/ui.js"></script>
<script src="app.js"></script>
```

`resources/shared/` contém `ui.css` (tokens/componentes) e `ui.js` (ponte `SampCefUI`). **Não** coloque `resource.json` lá: só diretórios com esse arquivo viram módulos registrados.

### Regras de arquivo (validadas por `resource-server/server.cjs`)

- Extensões permitidas: `.html .css .js .json .png .jpg .jpeg .webp .svg .gif .woff .woff2 .ttf .ogg .wav .webm .mp3 .txt`.
- Nomes: letras, números, `.`, `-`, `_`, `/`. Sem `..`, sem barras iniciais, sem links simbólicos, sem arquivos ocultos.
- Limites: 8 MiB por arquivo, 256 arquivos, 64 MiB por pacote.
- Nada de inline: scripts e estilos ficam em arquivos próprios.

### Padrão de `app.js`

```js
'use strict';
(function () {
  var ui = window.SampCefUI;

  ui.bindClose();                         // elementos [data-close] fecham o módulo
  ui.ready(function (data) {              // chamado quando o Pawn entrega os dados
    render(data || {});
  });
  ui.onData(function (data) {             // atualizações seguintes, sem recarregar
    render(data);
  });

  function render(data) { /* ... */ }
})();
```

`ui.ready(fn)` registra o receptor **e** avisa o shell que o iframe está pronto. O dado inicial é enviado pelo `SC_UI_Show`; atualizações posteriores vêm de `SC_UI_Send`.

---

## 3. Contrato de comunicação

### Pawn → navegador

| Evento CEF | Argumentos | Efeito no módulo |
|---|---|---|
| `sampcef:show` | `modulo`, `foco` (0/1), `json` | Abre/recarrega o módulo com dados iniciais |
| `sampcef:hide` | — | Esconde, limpa o `iframe` e libera foco |
| `sampcef:data` | `json` | Mescla dados no módulo visível e chama `onData` |

### Navegador → Pawn

| `postMessage` | Evento Pawn | Destino |
|---|---|---|
| `{type:'sampcef:close'}` | `sampcef:close` | `SC_OnClose` |
| `{type:'sampcef:hello'}` | `sampcef:hello` | `SC_OnHello` |
| `{type:'sampcef:ui', module, payload}` | `sampcef:ui` com `modulo` + `json` | `SC_UI_OnClientEvent` → `SC_UI_Action` |

### Formato do payload

O `payload` é sempre JSON compacto gerado por `JSON.stringify`:

```json
{"action":"comprar","data":{"item":"2","quantidade":"1"}}
```

O lado Pawn recebe dois argumentos separados por espaço (`modulo {json}`) e o roteador quebra apenas no **primeiro** espaço. Por isso espaços dentro de strings são preservados. Use `SC_UI_ReadString(payload, "chave", dest, size)` para ler campos.

### Exemplo ponta a ponta

**JS**

```js
ui.send('comprar', { item: String(item.id) });
```

**Pawn**

```pawn
public SC_UI_Action(playerid, const module[], const action[], const payload[])
{
    if (!strcmp(action, "comprar", true))
    {
        new itemId[8];
        if (!SC_UI_ReadString(payload, "item", itemId, sizeof(itemId))) return 1;
        // validar preço, dinheiro, estoque... e só então aplicar
    }
    return 1;
}
```

---

## 4. Referência de APIs

### 4.1 Pawn — `sampcef_ui.inc`

Sempre inclua após `<sampcef>`:

```pawn
#include <sampcef>
#include <sampcef_ui>
```

| Função | Uso |
|---|---|
| `SC_UI_Init()` | Registra o canal `sampcef:ui`. Chame na inicialização. |
| `SC_UI_Reset(playerid)` | Limpa estado de prontidão e módulo atual. Use em connect/disconnect. |
| `SC_UI_Show(playerid, modulo, json, foco)` | Abre o módulo. `json == ""` envia `{}`. `foco = false` mantém o jogador no jogo. |
| `SC_UI_Send(playerid, json)` | Atualiza o módulo visível sem recarregar. |
| `SC_UI_Hide(playerid)` | Fecha e libera foco. |
| `SC_UI_IsShowing(playerid, modulo)` | Verifica qual módulo está aberto. |
| `SC_UI_ReadString(json, chave, dest, size)` | Lê um campo `"chave":"valor"` do payload. Retorna 0 se ausente. |
| `SC_UI_JsonBegin(buf)` / `SC_UI_JsonEnd(buf, size)` | Abre/fecha um objeto. |
| `SC_UI_JsonAddInt(buf, size, chave, valor)` | Inteiro. |
| `SC_UI_JsonAddString(buf, size, chave, texto)` | Texto com escape de `"` e `\`. |
| `SC_UI_JsonAddRaw(buf, size, chave, bruto)` | Insere array/objeto já montado. |
| `SC_UI_ArrayBegin(buf)` / `SC_UI_ArrayAdd(buf, size, obj)` / `SC_UI_ArrayEnd(buf, size)` | Monta arrays. |
| `SC_UI_DATA_SIZE`, `SC_UI_MODULE_SIZE` | 1024 e 32 — limites dos buffers. |

Handler de ações (substitui o padrão):

```pawn
public SC_UI_Action(playerid, const module[], const action[], const payload[])
{
    #pragma unused module
    // action: "ready" | "open" | "close" | nomes das suas receitas
    return 1;
}
```

### 4.2 JavaScript — `window.SampCefUI`

| Membro | Uso |
|---|---|
| `ui.name` | Nome do módulo (`data-module`). |
| `ui.ready(fn)` | Registra dados iniciais e sinaliza prontidão. |
| `ui.onData(fn)` | Recebe atualizações de `SC_UI_Send`. |
| `ui.send(action, data)` | Envia ação ao Pawn. |
| `ui.open(modulo)` | Pede ao Pawn para trocar de módulo. |
| `ui.close()` | Pede para fechar. |
| `ui.bindClose(seletor)` | Liga elementos ao fechamento (padrão `[data-close]`). |
| `ui.escapeHtml(valor)` | Escapa texto antes de `innerHTML`. **Use sempre.** |

### 4.3 CEF cru — `cef.inc` (casos avançados)

```pawn
cef_always_listen_keys(playerid, SAMPCEF_BROWSER_ID, true); // teclado mesmo sem foco
cef_focus_browser(playerid, SAMPCEF_BROWSER_ID, true);      // foco explícito
cef_hide_browser(playerid, SAMPCEF_BROWSER_ID, true);       // esconder sem evento
cef_emit_event(playerid, "evento", CEFSTR("valor"), CEFINT(1));
cef_subscribe("evento", "MeuCallback");
```

No navegador: `cef.on(evento, fn)`, `cef.off(evento, fn)`, `cef.emit(evento, args...)`, `cef.set_focus(bool)`, `cef.hide(bool)`. Use apenas quando o canal `sampcef:*` não servir — a maioria das receitas abaixo não precisa disso.

---

## 5. Cookbook

Todas as receitas assumem o [módulo mínimo](#2-estrutura-e-convenções) e o handler `SC_UI_Action`. Para cada uma: crie a pasta, o `resource.json`, copie o HTML base e cole o `app.js`/`style.css` indicados.

### 5.1 Tela estática (boas-vindas, regras, créditos)

Sem dados, sem ações: só HTML/CSS e um botão de fechar. Já existe como `welcome`.

```html
<div class="ui-root"><section class="ui-panel">
  <div class="ui-title">Regras da cidade</div>
  <h1>Bem-vindo</h1>
  <p>Respeite os outros jogadores. Sem cheats.</p>
  <button type="button" class="ui-btn ui-btn--primary" data-close>Entendi</button>
</section></div>
<script src="../shared/ui.js"></script>
<script src="app.js"></script>
```

`app.js`:

```js
'use strict';
window.SampCefUI.bindClose();
```

Pawn: `SC_UI_Show(playerid, "regras");`

### 5.2 HUD em tempo real

Dados: vida, armadura, dinheiro, online. Já implementado em `hud/`.

```pawn
// a cada segundo, para quem estiver com o HUD aberto
public SC_UI_Tick()
{
    for (new i = 0; i < MAX_PLAYERS; i++)
    {
        if (!SC_UI_IsShowing(i, "hud")) continue;
        new json[SC_UI_DATA_SIZE];
        SC_UI_JsonBegin(json);
        SC_UI_JsonAddInt(json, sizeof(json), "vida", 100);
        SC_UI_JsonAddInt(json, sizeof(json), "dinheiro", GetPlayerMoney(i));
        SC_UI_JsonEnd(json, sizeof(json));
        SC_UI_Send(i, json);
    }
}
```

```js
ui.onData(function (data) {
  document.getElementById('vida').textContent = data.vida;
  document.getElementById('dinheiro').textContent = '$' + data.dinheiro;
});
```

Abra sem foco: `SC_UI_Show(playerid, "hud", json, false);`

### 5.3 Placar / lista de jogadores

Monte um array no Pawn e renderize linhas no JS. Já implementado em `scoreboard/`.

```pawn
new lista[640], linha[256], nome[24];
SC_UI_ArrayBegin(lista);
for (new i = 0; i < MAX_PLAYERS; i++)
{
    if (!IsPlayerConnected(i)) continue;
    GetPlayerName(i, nome, sizeof(nome));
    SC_UI_JsonBegin(linha);
    SC_UI_JsonAddString(linha, sizeof(linha), "nome", nome);
    SC_UI_JsonAddInt(linha, sizeof(linha), "pontos", GetPlayerScore(i));
    SC_UI_JsonAddInt(linha, sizeof(linha), "ping", GetPlayerPing(i));
    SC_UI_JsonEnd(linha, sizeof(linha));
    SC_UI_ArrayAdd(lista, sizeof(lista), linha);
}
SC_UI_ArrayEnd(lista, sizeof(lista));

new json[SC_UI_DATA_SIZE];
SC_UI_JsonBegin(json);
SC_UI_JsonAddRaw(json, sizeof(json), "jogadores", lista);
SC_UI_JsonEnd(json, sizeof(json));
SC_UI_Show(playerid, "placar", json);
```

```js
ui.ready(function (data) {
  var jogadores = Array.isArray(data.jogadores) ? data.jogadores : [];
  rows.innerHTML = jogadores.map(function (p) {
    return '<div class="ui-row"><span>' + ui.escapeHtml(p.nome) +
           '</span><strong>' + ui.escapeHtml(p.pontos) + '</strong></div>';
  }).join('') || '<p class="ui-empty">Vazio.</p>';
});
```

### 5.4 Inventário com slots clicáveis

Já implementado em `inventario/`. O clique **pede** ao servidor; o servidor decide.

```js
button.addEventListener('click', function () {
  ui.send('usar_item', { slot: this.getAttribute('data-slot') });
});
```

```pawn
if (!strcmp(action, "usar_item", true))
{
    new slot[8];
    if (!SC_UI_ReadString(payload, "slot", slot, sizeof(slot))) return 1;
    new msg[96];
    format(msg, sizeof(msg), "Item do slot %s usado (decisão do servidor).", slot);
    SendClientMessage(playerid, 0x9CDDBAFF, msg);
    // Ricarrega os dados:
    new json[SC_UI_DATA_SIZE];
    BuildInventoryData(json, sizeof(json));   // sua função de montar os dados
    SC_UI_Send(playerid, json);
}
```

### 5.5 Menu / navegação entre módulos

Use `ui.open()` — o Pawn centraliza a autorização e monta os dados de destino.

```html
<nav class="ui-nav">
  <button type="button" data-open="placar">Placar</button>
  <button type="button" data-open="inventario">Mochila</button>
  <button type="button" data-close>Fechar</button>
</nav>
```

```js
Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (b) {
  b.addEventListener('click', function () { ui.open(b.getAttribute('data-open')); });
});
```

O `open` já é tratado no filterscript; para módulos novos, adicione um `else if` em `OpenModule()` para construir o JSON da tela de destino.

### 5.6 Confirmação (Sim / Não)

Dados iniciais: `{ "titulo":"Sair do grupo?", "id":"7" }`.

```html
<section class="ui-panel">
  <h1 id="titulo">—</h1>
  <div class="ui-nav">
    <button type="button" class="ui-btn ui-btn--primary" data-resposta="sim">Sim</button>
    <button type="button" class="ui-btn" data-resposta="nao">Não</button>
  </div>
</section>
```

```js
var pedido = {};
ui.ready(function (data) {
  pedido = data;
  document.getElementById('titulo').textContent = data.titulo || 'Confirmar?';
});
Array.prototype.forEach.call(document.querySelectorAll('[data-resposta]'), function (b) {
  b.addEventListener('click', function () {
    ui.send('resposta', { id: String(pedido.id || ''), escolha: b.getAttribute('data-resposta') });
    ui.close();
  });
});
```

```pawn
if (!strcmp(action, "resposta", true))
{
    new id[16], escolha[8];
    SC_UI_ReadString(payload, "id", id, sizeof(id));
    SC_UI_ReadString(payload, "escolha", escolha, sizeof(escolha));
    if (!strcmp(escolha, "sim", true)) ConfirmarAcao(playerid, id);
    return 1;
}
```

> O `id` é um **handle opaco** criado pelo servidor. Nunca aceite um nome de jogador ou valor monetário vindo do JS como autoridade.

### 5.7 Formulário de texto

Use `input` normal. **Sanitize** aspas e barras no JS antes de enviar, porque `SC_UI_ReadString` para na primeira aspasse.

```html
<label>Nome do grupo<br><input id="nome" maxlength="24" autocomplete="off"></label>
<button type="button" class="ui-btn ui-btn--primary" id="enviar">Criar</button>
```

```js
function limpo(id) {
  return document.getElementById(id).value.replace(/["\\]/g, '').trim().slice(0, 24);
}
document.getElementById('enviar').addEventListener('click', function () {
  ui.send('criar_grupo', { nome: limpo('nome') });
  document.getElementById('nome').value = '';
});
```

```pawn
if (!strcmp(action, "criar_grupo", true))
{
    new nome[25];
    if (!SC_UI_ReadString(payload, "nome", nome, sizeof(nome)) || !nome[0]) return 1;
    // validar tamanho, caracteres permitidos, duplicatas... no servidor
}
```

Dica: se precisar de texto longo, aumente `SC_UI_DATA_SIZE` e o buffer do Pawn com cuidado — o timer/heap do AMX é finito.

### 5.8 Loja com validação no servidor

Cards com preço; clique envia `comprar` com o **índice do item**, nunca o preço.

```js
ui.ready(function (data) {
  (data.itens || []).forEach(function (item, i) {
    var b = document.createElement('button');
    b.className = 'slot';
    b.innerHTML = '<span class="slot__name">' + ui.escapeHtml(item.nome) + '</span>' +
                  '<span class="slot__meta">$' + ui.escapeHtml(item.preco) + '</span>';
    b.addEventListener('click', function () { ui.send('comprar', { indice: String(i) }); });
    document.getElementById('itens').appendChild(b);
  });
});
```

```pawn
if (!strcmp(action, "comprar", true))
{
    new indiceStr[8];
    if (!SC_UI_ReadString(payload, "indice", indiceStr, sizeof(indiceStr))) return 1;
    new indice = strval(indiceStr);
    if (indice < 0 || indice >= sizeof(Precos)) return 1;       // whitelist
    if (GetPlayerMoney(playerid) < Precos[indice]) {
        SendClientMessage(playerid, 0xFFD5A0FF, "Dinheiro insuficiente.");
        return 1;
    }
    GivePlayerMoney(playerid, -Precos[indice]);
    GivePlayerWeapon(playerid, Armas[indice], 30);
    new json[SC_UI_DATA_SIZE];
    BuildLojaData(playerid, json, sizeof(json));                 // saldo novo
    SC_UI_Send(playerid, json);
}
```

### 5.9 Notificações (toast) sem foco

```js
ui.ready(function (data) {
  document.getElementById('mensagem').textContent = data.texto || '';
  setTimeout(function () { ui.close(); }, 4000);
});
```

```pawn
new json[SC_UI_DATA_SIZE];
SC_UI_JsonBegin(json);
SC_UI_JsonAddString(json, sizeof(json), "texto", "Você recebeu $500.");
SC_UI_JsonEnd(json, sizeof(json));
SC_UI_Show(playerid, "toast", json, false);
```

> **Atenção:** abrir `toast` substitui o módulo atual no shell. Para notificações sobre o HUD, coloque o toast dentro do próprio `hud` e use `ui.onData` para mostrar uma mensagem temporária.

### 5.10 Painel administrativo

Tabela parecida com o placar, mas cada linha tem botões de ação.

```js
rows.innerHTML = (data.jogadores || []).map(function (p, i) {
  return '<div class="ui-row"><span>' + ui.escapeHtml(p.nome) + '</span><span>' +
    '<button class="ui-btn" data-acao="kick" data-i="' + i + '">Kick</button> ' +
    '<button class="ui-btn" data-acao="tp" data-i="' + i + '">Ir até</button>' +
    '</span></div>';
}).join('');
Array.prototype.forEach.call(rows.querySelectorAll('[data-acao]'), function (b) {
  b.addEventListener('click', function () {
    ui.send(b.getAttribute('data-acao'), { alvo: b.getAttribute('data-i') });
  });
});
```

```pawn
if (!strcmp(action, "kick", true) || !strcmp(action, "tp", true))
{
    if (GetPlayerAdminLevel(playerid) < 1) return 1;   // sua função de permissão
    new alvoStr[8];
    if (!SC_UI_ReadString(payload, "alvo", alvoStr, sizeof(alvoStr))) return 1;
    new alvo = strval(alvoStr);
    if (!IsPlayerConnected(alvo)) return 1;           // índice da lista, não confiar cegamente
    // aplicar ação e renderizar de novo
}
```

> Mesmo com `GetPlayerAdminLevel`, mantenha uma **whitelist de alvo** (reconstrua a lista no Pawn no momento da ação) para não agir em índices arbitrários.

### 5.11 Catálogo com imagens

Coloque os arquivos em `catalogo/img/arma.png` etc. Use caminhos relativos; o servidor permite `.png .jpg .jpeg .webp .svg .gif`.

```html
<div class="ui-grid" id="itens"></div>
```

```js
ui.ready(function (data) {
  document.getElementById('itens').innerHTML = (data.itens || []).map(function (item) {
    return '<article class="ui-card"><img src="' + ui.escapeHtml(item.img) +
           '" alt="" width="48"><h2>' + ui.escapeHtml(item.nome) + '</h2></article>';
  }).join('');
});
```

```pawn
SC_UI_JsonAddString(json, sizeof(json), "img", "img/arma.png");
```

Nunca use URLs `http(s)` — o cliente bloqueia navegação externa e o manifesto só contém arquivos locais do pacote.

### 5.12 Mapa com marcadores

Imagem de fundo + marcadores posicionados em porcentagem (0–100) vindos do Pawn.

```html
<div class="mapa" id="mapa"><img src="img/cidade.png" alt=""></div>
```

```css
.mapa { position: relative; }
.mapa img { display: block; width: 100%; }
.marker { position: absolute; width: 10px; height: 10px; border-radius: 50%;
          background: #e7487a; transform: translate(-50%, -50%); }
.marker span { position: absolute; left: 14px; white-space: nowrap; font-size: 11px; }
```

```js
ui.onData(function (data) {
  var mapa = document.getElementById('mapa');
  mapa.querySelectorAll('.marker').forEach(function (m) { m.remove(); });
  (data.marcadores || []).forEach(function (m) {
    var ponto = document.createElement('div');
    ponto.className = 'marker';
    ponto.style.left = m.x + '%';
    ponto.style.top = m.y + '%';
    ponto.innerHTML = '<span>' + ui.escapeHtml(m.nome) + '</span>';
    mapa.appendChild(ponto);
  });
});
```

```pawn
SC_UI_JsonAddRaw(json, sizeof(json), "marcadores", arrayDeMarcadores);
```

### 5.13 Rádio / áudio (efeitos e música curta)

Arquivos `.mp3 .ogg .wav .webm` são permitidos. Autoplay costuma ser bloqueado até um gesto do usuário.

```html
<audio id="radio" src="sounds/tema.ogg" loop preload="none"></audio>
<button type="button" class="ui-btn ui-btn--primary" id="toggle">Tocar / parar</button>
```

```js
var audio = document.getElementById('radio');
document.getElementById('toggle').addEventListener('click', function () {
  if (audio.paused) audio.play(); else audio.pause();
});
```

Se precisar de distância/volume no mundo, há `cef_set_audio_settings(player_id, SAMPCEF_BROWSER_ID, ...)` no `cef.inc` (avançado). Mantenha arquivos pequenos: entram no limite de 8 MiB por arquivo e 64 MiB do pacote.

### 5.14 Configurações do jogador

Toggles com estado vindo do Pawn; cada mudança é um pedido validado.

```js
ui.ready(function (data) {
  document.getElementById('som').checked = !!data.som;
});
document.getElementById('som').addEventListener('change', function () {
  ui.send('set_config', { chave: 'som', valor: this.checked ? '1' : '0' });
});
```

```pawn
if (!strcmp(action, "set_config", true))
{
    new chave[24], valor[4];
    SC_UI_ReadString(payload, "chave", chave, sizeof(chave));
    SC_UI_ReadString(payload, "valor", valor, sizeof(valor));
    if (!strcmp(chave, "som", true)) ConfigSom[playerid] = (valor[0] == '1');
    return 1;
}
```

Guarde as configurações na sua camada de persistência (a base não inclui banco de dados de jogadores).

### 5.15 Tela de carregamento / progresso

O pacote web já é baixado e validado **antes** de qualquer módulo abrir — então não dá para mostrar progresso real do download dentro de um módulo. O que dá para fazer:

- usar a tela de ready do cliente/nativo para o carregamento;
- mostrar uma etapa de "sincronizando dados" depois que o módulo abre, com `SC_UI_Send` e uma barra animada por CSS.

```js
ui.onData(function (data) {
  document.getElementById('barra').style.width = (data.progresso || 0) + '%';
  if (data.progresso >= 100) ui.open('placar');
});
```

### 5.16 Múltiplos painéis ao mesmo tempo

O shell tem **um** `iframe`. Opções, da mais simples à mais avançada:

1. **Recomendado:** um único módulo com várias seções (HUD + minimapa + notificações). Use `ui.onData` para atualizar cada seção.
2. **Dois módulos alternados:** `ui.open()` troca o conteúdo — é o que os exemplos fazem.
3. **Avançado:** criar um segundo browser com `cef_create_browser` apontando para outra página do pacote. Isso exige controlar foco, input e limpeza na desconexão, e pode conflitar com o browser principal (`SAMPCEF_BROWSER_ID = 9000`). Só faça isso se o caso realmente precisar de duas janelas independentes.

---

## 6. Segurança e autoridade

Regras não negociáveis:

1. **Servidor decide tudo.** JS envia `action` + handle/índice, nunca valor monetário, permissão ou nome de alvo como autoridade.
2. **Nome do módulo é do shell.** O iframe não pode agir por outro módulo; o Pawn ainda compara com `SC_UI_Current[playerid]`.
3. **Whitelist de ações.** No `SC_UI_Action`, trate apenas `action` conhecidos; o resto ignore.
4. **Escape de HTML.** Todo dado que vem do Pawn e vai para `innerHTML` passa por `ui.escapeHtml()`.
5. **Sanitize de texto livre** antes de `ui.send` (veja [5.7](#57-formulário-de-texto)); `SC_UI_ReadString` não decodifica `\"`.
6. **Sem segredos no pacote.** Tudo que está em `cef/resources` é público para quem conecta.
7. **Rate limit quando fizer sentido.** Ações caras (compra, kick) podem usar `SC_AcceptEvent(playerid)` ou um throttle próprio.
8. **HTTP é desenvolvimento/LAN.** SHA-256 detecta corrupção, não autentica servidor; antes de internet pública, HTTPS assinado.

---

## 7. Limites e performance

| Recurso | Limite |
|---|---|
| Arquivos no pacote | 256 |
| Tamanho por arquivo | 8 MiB |
| Tamanho total | 64 MiB |
| Manifesto | ~512 KiB |
| Payload `sampcef:ui` no shell | 4 KiB |
| Buffer JSON no Pawn | `SC_UI_DATA_SIZE` = 1024 |
| Nome do módulo | `SC_UI_MODULE_SIZE` = 32 |
| Timeout HTTP | 10 s por requisição; orçamento de download ~90 s |

Dicas:

- Prefira ícones CSS/SVG a PNGs grandes.
- Envie **deltas** com `SC_UI_Send` em vez de reconstruir listas inteiras a cada tick.
- Para listas grandes, pagine no Pawn (ex.: 20 linhas por página) em vez de estourar o buffer.
- Atualizações de HUD a cada 1 s são suficientes; 30 Hz não agrega valor e gasta CPU.
- Depois de editar arquivos web: **reiniciar serviço de recursos + reconectar**. Depois de editar Pawn: recompilar e reiniciar o servidor.

---

## 8. UX: foco, teclado e responsividade

- `foco = true`: mouse/teclado capturados — use para menus, lojas, formulários.
- `foco = false`: o jogador continua controlando o personagem — use para HUD/toast.
- **Esc sempre fecha.** `shared/ui.js` já fecha com Escape; o shell também trata Escape quando o foco está fora do iframe.
- Use `[data-close]` e `ui.bindClose()` para botões de fechar.
- Imagens/decoração com `alt=""`; botões com texto claro e `:focus-visible`.
- Layout com `min(...)` e media queries (o `ui.css` já começa com isso). Teste em resoluções baixas.
- `ui.escapeHtml()` + `textContent` evitam que um nome de jogador quebre a tela.
- Se precisar de teclas mesmo sem foco: `cef_always_listen_keys(playerid, SAMPCEF_BROWSER_ID, true)`.

---

## 9. Checklist de um módulo novo

1. Criar `cef/resources/<modulo>/` com `resource.json`, `index.html`, `style.css`, `app.js`.
2. Colocar `data-module="<modulo>"` no `<html>`.
3. Incluir `../shared/ui.css` e `../shared/ui.js`.
4. Chamar `ui.ready(...)` e, se necessário, `ui.onData(...)`.
5. Ligar botões de fechar com `ui.bindClose()`.
6. Adicionar o módulo em `OpenModule()` no filterscript (ou na sua gamemode) para montar o JSON inicial.
7. Implementar as `action` do módulo em `SC_UI_Action` com validação no Pawn.
8. Compilar o Pawn (`pawncc -i<include> ...`).
9. Reiniciar `resource-server/server.cjs`.
10. Reconectar e testar: abrir, clicar, Esc, foco, atualização por `SC_UI_Send`, desconectar/reconectar.

---

## 10. Solução de problemas

| Sintoma | Causa provável | Ação |
|---|---|---|
| "Interface nao registrada" | Pasta sem `resource.json`, nome errado ou serviço web não reiniciado | Reiniciar recurso, reconectar, conferir nome |
| Tela em branco dentro do CEF | Erro de JS no módulo; caminho relativo errado | Conferir console/`cef_client.log`; usar `../shared/...` |
| Dados não chegam | `ready` enviado antes do handler; `SC_UI_Show` falhou | Usar `ui.ready(fn)`; checar `SC_IsReady`; ver `SC_OnError` |
| `SC_UI_Action` não dispara | `SC_UI_Init()` não chamado ou módulo atual diferente | Registrar canal; checar `SC_UI_Current` |
| Ação recebida com JSON truncado | Payload > 4 KiB ou buffer Pawn pequeno | Reduzir dados/paginar; aumentar `SC_UI_DATA_SIZE` |
| Texto com aspas quebra o campo | `SC_UI_ReadString` para na primeira aspasse | Sanitizar no JS (5.7) |
| Imagem não aparece | Extensão não permitida ou caminho absoluto/remoto | Usar `.png/.jpg/.webp/...` e caminho relativo |
| Módulo novo não aparece após editar | Serviço web com snapshot antigo | Reiniciar serviço e reconectar |
| Foco não volta ao jogo | `SC_UI_Hide` não chamado | Fechar por Esc/botão ou chamar `SC_UI_Hide(playerid)` |
| Dois painéis "conflitam" | Shell tem um iframe só | Montar os dois no mesmo módulo (5.16) |

---

## 11. Cheat sheet

```pawn
// Pawn
SC_UI_Init();
SC_UI_Reset(playerid);
SC_UI_Show(playerid, "modulo", json, true);   // false = sem foco
SC_UI_Send(playerid, json);                   // push sem recarregar
SC_UI_Hide(playerid);
SC_UI_IsShowing(playerid, "modulo");
SC_UI_ReadString(json, "chave", dest, size);
SC_UI_JsonBegin(b); SC_UI_JsonAddInt(b, sizeof(b), "n", 1); SC_UI_JsonEnd(b, sizeof(b));
```

```js
// JavaScript
ui.ready(function (data) { /* dados iniciais */ });
ui.onData(function (data) { /* atualizações */ });
ui.send('acao', { chave: 'valor' });
ui.open('outro_modulo');
ui.close();
ui.bindClose();
ui.escapeHtml(texto);
```

```text
// Fluxo
Pawn SC_UI_Show → sampcef:show(modulo,foco,json) → shell → postMessage → ui.ready(data)
JS  ui.send()   → postMessage → shell → sampcef:ui(modulo,json) → SC_UI_Action
Pawn SC_UI_Send → sampcef:data(json) → shell → postMessage → ui.onData(data)
```

> Nada aqui substitui o teste real dentro do GTA. Consulte [`STATUS.md`](STATUS.md) antes de considerar algo validado em produção.
