# Como criar um servidor usando esta gamemode

Guia de **onboarding**: você recebeu uma base com open.mp, Pawn e interfaces HTML/CSS/JS. Aqui está o que é cada peça, como rodar pela primeira vez e como transformar a "cidade de testes" no **seu** servidor — sem precisar entender CEF de entrada.

Se você já quer criar interfaces específicas, vá direto para o [Guia completo de interfaces CEF](CEF-GUIDE.md).

Índice:

1. [O que você recebe](#1-o-que-você-recebe)
2. [Glossário em 30 segundos](#2-glossário-em-30-segundos)
3. [Pré-requisitos](#3-pré-requisitos)
4. [Primeira execução: a cidade de testes](#4-primeira-execução-a-cidade-de-testes)
5. [O que acontece quando um jogador entra](#5-o-que-acontece-quando-um-jogador-entra)
6. [Transformando a cidade de testes no seu servidor](#6-transformando-a-cidade-de-testes-no-seu-servidor)
7. [Onde colocar o seu código Pawn](#7-onde-colocar-o-seu-código-pawn)
8. [Compilar e publicar alterações](#8-compilar-e-publicar-alterações)
9. [O que o jogador precisa para entrar](#9-o-que-o-jogador-precisa-para-entrar)
10. [Regras de ouro](#10-regras-de-ouro)
11. [Checklist antes de abrir ao público](#11-checklist-antes-de-abrir-ao-público)
12. [Problemas comuns](#12-problemas-comuns)
13. [Mapa de arquivos](#13-mapa-de-arquivos)

---

## 1. O que você recebe

| Peça | Onde fica | Para que serve |
|---|---|---|
| Servidor open.mp | `GamemodeTest/server/Server/` | Roda o jogo ( UDP 7777 ) |
| Gamemodes de exemplo | `server/Server/gamemodes/` | `gungame`, `derby`, `simpletdm` — originais, intactos |
| Camada CEF em Pawn | `GamemodeTest/filterscripts/sampcef.pwn` | Comandos, callbacks e os dados de exemplo das telas |
| API Pawn modular | `GamemodeTest/include/sampcef_ui.inc` | Abrir telas, enviar dados, tratar cliques |
| Pacote web | `GamemodeTest/cef/` | `shell/` (navegador) + `resources/` (módulos de interface) |
| Servidor de recursos | `GamemodeTest/resource-server/server.cjs` | Publica o pacote web em HTTP ( TCP 7780 ) |
| Cliente/launcher | `PC/Windows/launcher/` | Electron que inicia o GTA/SA-MP |
| Módulo nativo no GTA | `PC/Windows/native/` + `pending-plugins/` | Faz o CEF rodar dentro do jogo |
| Ferramentas | `tools/` | Baixar, configurar, compilar e testar |

**Importante:** `GamemodeTest/server/` e `PC/Windows/dist/` não vêm no repositório — são gerados pelas ferramentas. É normal a pasta não existir em um clone novo.

## 2. Glossário em 30 segundos

| Termo | Significado simples |
|---|---|
| **GM / gamemode** | O "modo de jogo" em Pawn (`gungame.pwn`, por exemplo). Define as regras. |
| **Filterscript** | Um script Pawn extra que roda junto e adiciona funções sem mexer na GM original. A camada CEF é um filterscript. |
| **AMX** | O arquivo compilado do Pawn (`.amx`). O servidor executa AMX, não `.pwn`. |
| **CEF** | Um navegador Chromium embutido que desenha as interfaces sobre o GTA. |
| **Shell** | A página única que recebe os eventos e mostra o módulo dentro de um `iframe`. |
| **Módulo / recurso** | Uma pasta com `resource.json` + `index.html` + `style.css` + `app.js` — uma interface completa. |
| **Manifesto** | A lista de arquivos do pacote web com tamanho e SHA-256. |
| **Manifest / `resource.json`** | O descritor de **um módulo**. Não confundir com o manifesto do pacote. |
| **Pacote** | Todos os arquivos de `cef/` validados e enviados ao cliente em memória. |

## 3. Pré-requisitos

Para **rodar o servidor**:

- Windows 10/11 x64.
- **Node.js LTS** no PATH (o `Iniciar-Servidor.bat` verifica).
- PowerShell (vem com o Windows).
- `tools/download-dependencies.ps1` já executado ao menos uma vez (baixa open.mp e o código-fonte CEF com hash verificado).

Para **testar dentro do jogo**:

- GTA San Andreas legítimo + SA-MP compatível.
- ASI Loader instalado separadamente.
- Revisões suportadas: **0.3.7 R1, R3 ou 0.3.DL R1**. **0.3.7 R5 não é suportado.**
- Visual C++ Redistributable **x86**.

Para **compilar o cliente** (necessário para o módulo CEF dentro do GTA): Node, Visual Studio Build Tools com C++ x86, Windows SDK e o pacote CEF baixado. O fluxo está no `README.md`.

## 4. Primeira execução: a cidade de testes

1. **Baixe as dependências** (uma vez):

   ```powershell
   powershell -ExecutionPolicy Bypass -File tools/download-dependencies.ps1
   ```

   Isso cria `GamemodeTest/server/` com o open.mp oficial. Nenhum arquivo do GTA é tocado.

2. **Abra `Iniciar-Servidor.bat`.** Ele, nesta ordem:
   - verifica Node e `omp-server.exe`;
   - aplica o plugin de `pending-plugins` se houver versão nova;
   - se ainda não houver `sampcef.amx`, roda `tools/configure-server.ps1` (gera `build_config.inc`, compila o filterscript e **sobrescreve** alguns campos de `config.json`);
   - abre uma janela "Samp Cef - Recursos web" com `node server.cjs`;
   - inicia `omp-server.exe`.

   > Deixe as duas janelas abertas. Se o servidor já estava rodando ao compilar, feche-o e abra de novo para aplicar o plugin.

3. **Abra `Iniciar-Cliente.bat`.** Na engrenagem do launcher, escolha a pasta do GTA com SA-MP instalado. Com o GTA fechado, clique em **Instalar módulo CEF**.

4. **Entre em `127.0.0.1:7777`.** Use `/cef`, `/hud`, `/score`, `/inv` e `/fecharcef`. O botão da tela de boas-vindas demonstra JavaScript → Pawn.

5. Para testar alterações web: **reinicie a janela de recursos web** (Ctrl+C e rode `node server.cjs` de novo) e **reconecte**. Para alterações em Pawn: recompile e reinicie o servidor.

## 5. O que acontece quando um jogador entra

Entender esse fluxo evita 90% das dúvidas:

1. O jogador conecta no UDP 7777. O cliente nativo faz o handshake e detecta que o servidor tem CEF.
2. O Pawn (`OnCefInitialize`) cria um browser de controle apontando para `sampcef-package://bootstrap`.
3. O cliente usa **o IP real do servidor conectado** e a porta do jogo + 3 (7780) para buscar `/manifest.json`.
4. Os arquivos são baixados, validados por SHA-256 e colocados **em memória**, em uma thread separada.
5. O shell (`shell/index.html`) é renderizado e avisa `sampcef:ready`.
6. O filterscript abre a tela de boas-vindas (`SC_UI_Show(playerid, "welcome")`).
7. Comandos ou ações da interface abrem outros módulos; `SC_UI_Send` atualiza dados sem recarregar a página.
8. Ao desconectar, o pacote é descartado e os browsers fecham. Nenhum HTML/CSS/JS de cidade fica salvo no disco pelo nosso gerenciador.

Portas: **7777 UDP** (jogo), **7779 UDP** (transporte CEF), **7780 TCP** (pacote web).

## 6. Transformando a cidade de testes no seu servidor

### 6.1 Identidade, rede e gamemode

Edite `GamemodeTest/server/Server/config.json`:

```json
"name": "Meu servidor",
"language": "Portugues",
"network": { "bind": "0.0.0.0", "port": 7777, "public_addr": "" },
"pawn": {
  "main_scripts": ["gungame 1"],
  "side_scripts": ["filterscripts/sampcef"],
  "legacy_plugins": ["sampcef"]
}
```

| Campo | O que fazer |
|---|---|
| `name` | Nome que aparece na lista. |
| `network.bind` | `127.0.0.1` = só este PC. Para LAN, use `0.0.0.0`. |
| `network.port` | Porta do jogo. A HTTP de recursos será **porta + 3**; a UDP CEF, **porta + 2**. |
| `pawn.main_scripts` | Troque `gungame 1` por `derby`, `simpletdm` ou o nome da sua GM compilada. O `1` é um argumento do GunGame original. |
| `pawn.side_scripts` | Mantenha `filterscripts/sampcef` se usar a camada pronta. |
| `pawn.legacy_plugins` | Mantenha `sampcef` se o plugin estiver em `plugins/`. |
| `rcon.enable` | Desligado na base. Se ligar, **troque a senha**. |

> Cuidado: se você apagar `sampcef.amx`, o `Iniciar-Servidor.bat` roda `configure-server.ps1` de novo e **restaura** nome, bind, portas e scripts. Depois de personalizar, não delete o AMX — ou salve sua configuração antes.

Servindo recursos para outras máquinas: o `server.cjs` escuta em `127.0.0.1` por padrão. Para LAN, defina `SAMPCEF_HTTP_BIND=0.0.0.0` (e `SAMPCEF_HTTP_PORT` se mudar a porta do jogo). **HTTP sem autenticação é adequado só para desenvolvimento/LAN confiável** — veja a seção 10.

### 6.2 Suas regras de jogo

As gamemodes baixadas (`gungame.pwn`, `derby.pwn`, `simpletdm.pwn`) foram deixadas intactas. Você pode:

- **usar uma delas** trocando `main_scripts`;
- **editar uma cópia** (`minhamode.pwn` → compile para `gamemodes/minhamode.amx` e coloque `minhamode` em `main_scripts`);
- **escrever do zero**, mantendo os callbacks de conexão (`cef.inc` já encaminha `OnPlayerConnect`/`OnPlayerDisconnect`).

As funções da interface (`SC_UI_*`) são independentes das regras: você as chama de qualquer lado.

### 6.3 Seus dados em vez dos dados de exemplo

Hoje o filterscript monta JSON de demonstração:

- `BuildHudData` → vida/armadura/dinheiro/online;
- `BuildScoreData` → lista de jogadores;
- `BuildInventoryData` → itens fixos;
- `OpenModule` → decide qual dado va para cada módulo.

Troque essas funções pelas **suas** (banco, variáveis de jogador, etc.). O formato do JSON precisa bater com o que o `app.js` do módulo espera — se mudar um campo, mude os dois lados.

### 6.4 Seus comandos e ações

Em `OnPlayerCommandText` do filterscript estão `/cef`, `/hud`, `/score`, `/inv`. Adicione os seus. Em `SC_UI_Action` estão as ações que vêm dos botões (`open`, `close`, `select`). Toda ação nova deve ser **validada no Pawn** antes de mudar qualquer coisa no jogo.

### 6.5 Novas telas

Cada tela nova = uma pasta em `cef/resources/`. O passo a passo completo, com 16 receitas prontas, está em **[CEF-GUIDE.md](CEF-GUIDE.md)**. O contrato curto está em [UI-MODULES.md](UI-MODULES.md).

## 7. Onde colocar o seu código Pawn

Você tem **duas opções**:

**Opção A — manter o filterscript (padrão, mais simples).**
Deixe `side_scripts: ["filterscripts/sampcef"]` e edite `GamemodeTest/filterscripts/sampcef.pwn`. A GM cuida das regras; o filterscript cuida da CEF.

**Opção B — mover a API para a sua gamemode.**
Inclua `<sampcef>` e `<sampcef_ui>` na sua `.pwn`, chame `SC_UI_Init()` na inicialização e **copie também** os `cef_subscribe` e callbacks de `OnCefInitialize`, `OnCefBrowserCreated`, `SC_OnReady`, `SC_OnClose`, `SC_OnHello` e `SC_OnError`. Depois **retire o filterscript** de `side_scripts`.

>⚠️ Não faça as duas coisas ao mesmo tempo: duas AMXs com o mesmo navegador disputam o estado. `SC_Ready` **não é compartilhado** entre AMXs.

Include de referência:

```pawn
#include <sampcef>
#include <sampcef_ui>
```

## 8. Compilar e publicar alterações

**Pawn (lógica):**

```powershell
& 'GamemodeTest\server\Server\qawno\pawncc.exe' `
  '-iGamemodeTest\server\Server\qawno\include' `
  '-iGamemodeTest\include' `
  'GamemodeTest\filterscripts\sampcef.pwn' `
  '-oGamemodeTest\server\Server\filterscripts\sampcef.amx'
```

O `Iniciar-Servidor.bat` já compila automaticamente quando o AMX não existe; use o comando acima quando editar um script existente. Para a sua gamemode, troque o arquivo de entrada e a saída. Depois, **reinicie o servidor**.

**Web (telas):**

1. Edite arquivos em `GamemodeTest/cef/`.
2. Reinicie a janela "Samp Cef - Recursos web".
3. Reconecte no jogo para baixar o pacote novo.

O manifesto é gerado na inicialização do serviço; arquivos adicionados enquanto ele roda não entram no pacote.

**Cliente (módulo dentro do GTA):** alterações nativas exigem `Compilar-Cliente.bat` e reinstalar o módulo com o GTA fechado. Releases novas são geradas em pastas separadas; feche o launcher antigo antes de abrir o novo.

## 9. O que o jogador precisa para entrar

- GTA + SA-MP suportado (R1, R3 ou 0.3.DL R1 — **não R5**) e ASI Loader.
- Launcher Samp Cef com a pasta do GTA configurada na engrenagem.
- Módulo CEF instalado uma vez (GTA fechado).
- Acesso ao IP/porta do jogo **e** à porta HTTP (jogo + 3). Se o servidor estiver em outra máquina, liberar essas portas no firewall é essencial — sem a HTTP, o pacote web não baixa e a gamemode avisa falha no preparo do CEF.

Se o jogador não tiver o módulo, ele **ainda entra e joga**: as telas simplesmente não aparecem. O projeto foi feito para degradar sem travar a partida.

## 10. Regras de ouro

1. **O servidor manda.** Nunca dê dinheiro, item, permissão ou teleporte só porque um botão JS pediu. O JS envia um *pedido* (`action` + um índice/handle); o Pawn valida e executa.
2. **Whitelist de ações.** No `SC_UI_Action`, ignore qualquer `action` desconhecido.
3. **Escape de HTML.** Use `ui.escapeHtml()` em todo texto vindo do Pawn antes de `innerHTML` (nomes de jogadores, por exemplo).
4. **Nada de externo.** Sem CDN, `http(s)` nas telas, `eval`, formulários remotos ou arquivos do computador do jogador.
5. **HTTP é só para desenvolvimento/LAN confiável.** SHA-256 detecta corrupção, **não autentica o servidor**. Antes de internet pública: HTTPS com certificado e/ou manifesto assinado, limites por cliente e auditoria do componente nativo.
6. **CEF sem sandbox do SO.** O upstream inicia com `no_sandbox = 1` para integrar ao GTA; não use conteúdo de servidores desconhecidos como se fosse seguro.
7. **Não redistribua o GTA** nem altere a DLL do jogador. A instalação do módulo valida hashes e preserva mods existentes.
8. **Não prometa validação que não foi feita.** Compilar e rodar testes não prova funcionamento dentro do jogo — veja `STATUS.md`.

## 11. Checklist antes de abrir ao público

- [ ] `config.json` com nome, bind, portas e `main_scripts` do seu servidor.
- [ ] RCON desligado ou com senha nova.
- [ ] Gamemode própria compilada em `gamemodes/`.
- [ ] Filterscript compilado **ou** API movida para a GM — nunca os dois.
- [ ] Plugin `sampcef.dll` em `plugins/` (não só em `pending-plugins`).
- [ ] Servidor de recursos reiniciado após a última edição web.
- [ ] Dados de exemplo (`BuildHudData`, `BuildScoreData`, `BuildInventoryData`) substituídos.
- [ ] Comandos e ações revisados com validação no Pawn.
- [ ] Teste real: conectar, `/cef`, `/hud`, `/score`, `/inv`, clicar, Esc, desconectar e reconectar.
- [ ] Teste com **outro jogador/máquina**, não só localhost.
- [ ] Portas 7777 UDP, 7779 UDP e 7780 TCP liberadas onde necessário.
- [ ] Plano de HTTPS/assinatura antes de internet pública.

## 12. Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "Baixe as dependências com tools/download-dependencies.ps1" | `omp-server.exe` ausente | Rodar `download-dependencies.ps1` |
| "Instale o Node.js LTS" | Node fora do PATH | Instalar Node LTS e reabrir o `.bat` |
| Jogador entra mas não aparece interface | Módulo CEF não instalado ou SA-MP R5 | Instalar módulo com GTA fechado; usar R1/R3/0.3.DL |
| "Falha ao preparar CEF" | Serviço de recursos parado ou porta +3 inalcançável | Verificar janela "Recursos web", firewall e `/health` |
| "Interface nao registrada" | Pasta sem `resource.json` ou pacote antigo | Reiniciar recursos e reconectar |
| Tela em branco | Erro de JS ou caminho relativo errado | Conferir `cef_client.log` e usar `../shared/...` |
| Configuração personalizada voltou ao padrão | AMX apagado → `configure-server.ps1` rodou de novo | Salvar `config.json` antes; não apagar o AMX |
| Plugin novo não aplica | Servidor estava em uso | Fechar servidor e rodar `Iniciar-Servidor.bat` de novo |
| Dois scripts CEF competindo | Filterscript + GM com a API ao mesmo tempo | Escolher apenas um |
| `ENONET / icudtl.dat` no launcher | Runtime em uso durante a compilação | Fechar launcher antigo e reabrir |

## 13. Mapa de arquivos

```text
Samp Cef/
  Iniciar-Servidor.bat          sobe recursos web + open.mp
  Iniciar-Cliente.bat           abre o launcher
  Compilar-Cliente.bat          compila cliente/plugin e empacota
  GamemodeTest/
    server/Server/              open.mp (gerado; não versionado)
      config.json               identidade, portas, scripts
      gamemodes/                gungame / derby / simpletdm / a sua
      filterscripts/sampcef.amx camada CEF compilada
      plugins/sampcef.dll       plugin do servidor
      pending-plugins/          versão nova aguardando reinício
    filterscripts/sampcef.pwn   comandos, dados e handlers de exemplo
    include/
      sampcef.inc               API CEF upstream
      sampcef_ui.inc            API modular da gamemode
      cef.inc                   cópia gerada pelo configure-server
    cef/
      shell/                    navegador único
      resources/                módulos + shared/
    resource-server/server.cjs  manifesto, hash e HTTP
  PC/Windows/
    launcher/                   Electron (interface do jogador)
    native/                     código CEF + pacotes + pending-plugins
    dist/                       builds publicados
  tools/                        download/config/compilação/testes
  docs/
    COMO-CRIAR-SERVIDOR.md       este guia
    CEF-GUIDE.md                 guia completo de interfaces
    UI-MODULES.md                contrato do sistema modular
    ARCHITECTURE.md              transporte e ciclo de sessão
    STATUS.md                    validação e limites
```

Leia também o [`README.md`](../README.md) para compilação, requisitos detalhados e avisos de segurança.
