# Módulos de interface (HTML + CSS + JS)

Este documento descreve o sistema modular de UI da gamemode de testes. Ele é uma camada sobre o transporte CEF existente: o servidor continua sendo a única autoridade sobre regras, economia e permissões.

Para um guia amplo com receitas prontas (HUD, loja, formulários, confirmação, mapa, painel admin, áudio, múltiplos painéis), veja [`CEF-GUIDE.md`](CEF-GUIDE.md).

## Estrutura

```text
GamemodeTest/
  cef/
    shell/                    navegador único (index.html, shell.css, shell.js)
    resources/
      shared/                 biblioteca comum — não é um módulo registrado
        ui.css                tokens, reset e componentes
        ui.js                 window.SampCefUI (ponte com o shell)
      welcome/                exemplo original (/cef)
      hud/                    painel sem foco (/hud)
      scoreboard/             placar (/score)
      inventario/             slots clicáveis (/inv)
      pausa/                  menu de Esc e AFK (/menu, /afk)
  include/
    sampcef.inc               API CEF upstream + helpers SC_Show/SC_Hide
    sampcef_ui.inc            API modular: show/send/hide, JSON, roteamento de ações
    sampcef_pause.inc         estado AFK, recuperação e dados da pausa
  filterscripts/sampcef.pwn   ligação, comandos, dados de exemplo e handlers
```

Um diretório só vira interface quando contém `resource.json`. O serviço `resource-server/server.cjs` lê todos os arquivos, valida caminhos/tipos/tamanhos, gera `shell/resources.json` e o manifesto com SHA-256. Por isso **é preciso reiniciar o serviço web após editar qualquer arquivo web** e reconectar para receber o pacote novo.

## Um módulo mínimo

`resources/meu_modulo/resource.json`:

```json
{ "title": "Meu módulo", "entry": "index.html", "version": "1.0.0" }
```

`index.html`:

```html
<!doctype html>
<html lang="pt-BR" data-module="meu_modulo">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="../shared/ui.css">
  <link rel="stylesheet" href="style.css">
  <title>Meu módulo</title>
</head>
<body>
  <div class="ui-root"><section class="ui-panel"><h1 id="titulo">—</h1></section></div>
  <script src="../shared/ui.js"></script>
  <script src="app.js"></script>
</body>
</html>
```

`app.js`:

```js
'use strict';
(function () {
  var ui = window.SampCefUI;
  ui.bindClose();                       // fecha pelos elementos [data-close]
  ui.ready(function (data) {            // avisa o shell e recebe o payload do Pawn
    document.getElementById('titulo').textContent = data.titulo || '—';
  });
  // ui.open('outro_modulo') troca de módulo;
  // ui.send('minha_acao', { valor: 1 }) chega em SC_UI_Action.
})();
```

O atributo `data-module` é obrigatório: a ponte usa esse nome para rotular mensagens, e o shell garante que o módulo só fale por ele mesmo.

## Contrato de mensagens

### Pawn → navegador

| Evento CEF | Argumentos | Uso |
|---|---|---|
| `sampcef:show` | `modulo`, `foco` (0/1), `json` | Abre/recarrega o módulo com dados iniciais |
| `sampcef:hide` | — | Esconde e libera o foco |
| `sampcef:data` | `json` | Atualiza o módulo visível sem recarregar o iframe |

O shell converte esses eventos em `postMessage({ type: 'sampcef:data', module, payload })` dentro do iframe. O JSON precisa ser compacto (sem espaços) porque o transporte CEF junta os argumentos com espaço.

### Navegador → Pawn

| `type` do postMessage | Roteamento |
|---|---|
| `sampcef:close` | `sampcef:close` → `SC_OnClose` |
| `sampcef:hello` | `sampcef:hello` → `SC_OnHello` |
| `sampcef:ui` | `sampcef:ui` com `modulo` e `{ "action": ..., "data": ... }` → `SC_UI_OnClientEvent` → `SC_UI_Action` |

Ações padrão: `ready` (iframe carregou), `open` (trocar de módulo), `close`, `select` (slot do inventário). O shell ignora mensagens de um módulo que não seja o atual e limita o payload a 4 KiB.

### API Pawn (`sampcef_ui.inc`)

```pawn
SC_UI_Init();                                   // chamar na inicialização
SC_UI_Reset(playerid);                          // conexão/desconexão
SC_UI_Show(playerid, "hud", json, false);       // false = sem foco
SC_UI_Send(playerid, json);                     // push para o módulo visível
SC_UI_Hide(playerid);
SC_UI_IsShowing(playerid, "hud");               // checa o módulo atual
SC_UI_ReadString(json, "chave", dest, size);    // ler um campo do payload
```

Construtor de JSON compacto (evita dependências externas e espaços no payload):

```pawn
new buffer[SC_UI_DATA_SIZE];
SC_UI_JsonBegin(buffer);
SC_UI_JsonAddString(buffer, sizeof(buffer), "nome", nome);
SC_UI_JsonAddInt(buffer, sizeof(buffer), "vida", vida);
SC_UI_JsonEnd(buffer, sizeof(buffer));
SC_UI_Show(playerid, "meu_modulo", buffer);
```

Para listas: `SC_UI_ArrayBegin` / `SC_UI_ArrayAdd` / `SC_UI_ArrayEnd` e `SC_UI_JsonAddRaw` para embutir o array no objeto.

## Regras de segurança

- O nome do módulo vem do shell, nunca confiado ao iframe. O Pawn também compara o nome recebido com `SC_UI_Current[playerid]`.
- Qualquer ação do navegador é apenas um pedido. A gamemode valida e aplica; nunca conceda itens, dinheiro ou permissão com base apenas no `postMessage`.
- Não use CDN, navegação externa, `eval`, formulários remotos nem caminhos absolutos. O manifesto aceita apenas os tipos de arquivo listados no servidor de recursos e limita o pacote a 256 arquivos / 64 MiB.
- Reabrir o mesmo módulo usa uma query única na URL (`?_=n`) para forçar recarregamento e entregar dados novos. A consulta não altera o caminho validado pelo cliente nativo.
- Se mover a API do filterscript para a gamemode, mova também `SC_UI_Init`, os `cef_subscribe` e os callbacks. Duas AMXs com o mesmo navegador quebram o estado.

## Pausa e AFK

Use `SCP_Show(playerid)` e `SCP_Close(playerid)` para abrir/fechar a pausa. Não abra `pausa` diretamente com `SC_UI_Show`: isso pularia o estado AFK e o controle de movimento no servidor. `GetPVarInt(playerid, "SampCef.AFK")` expõe o estado para a gamemode.

O shell anuncia `sampcef:capabilities("pause-v1")` somente se o módulo existe no pacote. O Pawn habilita o Esc via `sampcef:pause:enable(1)`; o cliente ainda verifica que a página foi pré-carregada. Um Esc sem outra interface com foco envia `sampcef:pause("1")` ao Pawn, que aplica AFK e abre o módulo. Chats, diálogos e o menu nativo do GTA não são interceptados.

O módulo envia ações `heartbeat` (a cada 4 segundos) e `resume` pelo canal modular autenticado pelo nome do módulo atual. `sampcef:pause:state(0)` ou `sampcef:hide` confirma a saída; o shell não fecha a pausa de forma otimista. O servidor libera o AFK se perder heartbeat por cerca de 15 segundos e limpa o estado em morte, spawn, desconexão ou descarregamento do filterscript. Adapte esses callbacks junto com a integração; não conceda invulnerabilidade com o AFK.

## Validação

O manifesto é gerado com `buildPackage()`; o filterscript é compilado com o `pawncc` incluído em `server/Server/qawno`. Nenhum teste aqui substitui a validação dentro do GTA: veja `docs/STATUS.md`.
