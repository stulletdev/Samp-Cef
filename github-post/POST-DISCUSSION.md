# Samp Cef — interfaces web dentro do SA-MP, controladas pela gamemode

> **v0.1.0 · Windows x64 (launcher) + módulo x86 (jogo) · base de desenvolvimento**
>
> Projeto independente. Sem vínculo com Cfx.re, Rockstar Games, os autores do SA-MP ou outra comunidade. O nome e a identidade visual são próprios.

E se a interface de um servidor SA-MP pudesse ser feita com **HTML, CSS e JavaScript**, enviada pelo servidor na hora da conexão, exibida dentro do jogo e controlada pela gamemode em Pawn? É isso que o **Samp Cef** faz — e agora com **renderização, clique JS → Pawn, `/cef` e Esc validados dentro do GTA**.

Não é um clone de FiveM, nem um painel web separado: é um **launcher Windows para entrar em servidores**, um **servidor open.mp com integração CEF** e um **módulo nativo que desenha a interface dentro do jogo**.

---

## A ideia em uma frase

A gamemode manda mostrar um recurso; o cliente baixa o pacote web do servidor, guarda os arquivos **em memória durante a sessão**, renderiza com CEF e descarta ao desconectar. O servidor continua sendo a fonte autoritativa das regras — um clique em JavaScript **não** dá dinheiro, item ou permissão sozinho.

---

## Demonstração

O launcher Electron usa uma paisagem urbana escura, painéis grafite, ações em framboesa e tipografia Barlow — atmosfera de entrada de jogo, com identidade própria.

![Launcher Samp Cef — tela Início](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-desktop.png)

*Tela Início: navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente (prévia da versão de desenvolvimento).*

![Tela Servidores com consulta UDP real](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-servidores.png)

*Servidores: busca, cadastro manual, favoritos e consulta UDP real. Sem pasta do GTA configurada, a conexão avisa pela engrenagem — o launcher nunca abre o seletor automaticamente.*

![Estado de compatibilidade do SA-MP](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-estado-samp.png)

*A versão do `samp.dll` é lida sem executar a DLL. Revisões incompatíveis são identificadas e bloqueadas antes de iniciar o jogo ou instalar o módulo.*

### Dentro do GTA

![Interface Samp Cef renderizada dentro do GTA](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/cef-dentro-do-jogo.png)

*O navegador CEF em execução dentro do jogo: a interface `welcome` enviada pelo servidor, com os botões de evento e voltar.*

![Chat do jogo confirmando JS → Pawn](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/chat-js-para-pawn.png)

*No servidor de testes: o clique no botão gerou a mensagem **“Evento recebido: JavaScript → CEF → Pawn. A gamemode continua sendo a autoridade.”** no chat.*

![Menu de pausa e AFK](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/menu-pausa.png)

*Prévia do módulo `pausa` (smoke isolado): nome/ID, tempo em AFK, latência, jogadores, duração da sessão e botão de voltar ao jogo.*

---

## O que já existe nesta base

- **Launcher Windows** (Electron): entrar em servidores, favoritos, histórico, cadastro manual, consulta UDP, configurações na engrenagem e instalação validada do runtime CEF. O apelido e o caminho do GTA são gravados em `HKCU\Software\SAMP` (`PlayerName` e `gta_sa_exe`) antes de abrir o jogo, porque o `samp.exe` ignora `-n` e sempre usa o nome do registro.
- **Servidor open.mp oficial v1.6.7.3218** com GunGame original preservada e um filterscript `sampcef` separado — transporte e regras do jogo não ficam misturados.
- **Módulos de interface**: `welcome` (`/cef`), `hud` (`/hud`, sem foco, atualizado a cada segundo), `scoreboard` (`/score`), `inventario` (`/inv`) e `pausa` (`Esc`, `/menu`, `/afk`). `Esc` fecha interfaces com foco; durante o jogo, com o pacote atualizado e sem chat/diálogo aberto, abre a pausa.
- **Biblioteca compartilhada** `cef/resources/shared` (`ui.css` com tokens/componentes e `ui.js` com a ponte `SampCefUI`), incluída via `../shared/...`. Ela não aparece como interface: só é registrado o diretório com `resource.json`.
- **API Pawn modular** em `sampcef_ui.inc` (show/send/hide, JSON, roteamento de ações) e `sampcef_pause.inc` (estado AFK, heartbeat, recuperação e dados da pausa).
- **Distribuição de recursos**: manifesto automático, SHA-256, limites de tamanho/caminho e snapshot consistente no serviço HTTP local.
- **Núcleo nativo CEF**: bootstrap ancorado ao IP do servidor conectado, download em thread separada, pacote pré-carregado em RAM, contexto incognito, bloqueios de navegação e descarte na desconexão. Correções recentes incluem posse correta de referências na C API do CEF (sem liberação duplicada), inicialização fora do mutex do gerenciador, proteção contra reentrada Win32/RenderWare, hook Present específico da build R5-1 e metadados de inicialização em LocalAppData.
- **Testes**: 23 unitários nativos (incluindo ABI x86 conferida contra SAMP-API R5-1, reentrada, sessão/download/hash e Esc opt-in), smoke isolado com Chromium real, 16 testes Node e smokes do Electron e do open.mp.

### Menu de pausa e AFK

O Pawn é a autoridade do estado: use `SCP_Show(playerid)` / `SCP_Close(playerid)` — **não** abra `pausa` diretamente com `SC_UI_Show`, pois isso pularia o AFK e o controle de movimento no servidor. `GetPVarInt(playerid, "SampCef.AFK")` expõe o estado à gamemode.

O atalho nativo é habilitado por negociação de capacidade (`pause-v1`) após o pré-carregamento, e somente se o módulo existir no pacote. Sem cliente/pacote/servidor compatível, Esc mantém o comportamento normal do GTA. O menu envia `heartbeat` a cada ~4 s; se o servidor não receber por ~15 s, sai do AFK. Morte, spawn, desconexão e descarregamento do filterscript limpam o estado. **Não há invulnerabilidade nem pausa do mundo**: o servidor bloqueia os controles enquanto o menu está aberto e restaura somente um bloqueio que o próprio menu aplicou. A saída só acontece após confirmação do servidor.

---

## Como funciona

```text
Pawn (gamemode + filterscript Samp Cef)
  ├─ cef-server / UDP 7779 ──> ASI → cef-client.dll → CEF → Direct3D9/GTA
  └─ cef/resources + shell ──> Node HTTP 7780 ──> manifesto + arquivos → RAM do cliente

Launcher Electron (processo separado)
  ├─ consulta UDP do servidor
  ├─ preferências, favoritos e histórico
  ├─ grava apelido/caminho no registro do SA-MP antes de iniciar
  ├─ instalação validada do runtime, com confirmação
  └─ samp.exe endereço:porta -nNome
```

1. O cliente nativo detecta suporte CEF pelo handshake com o plugin do servidor.
2. O Pawn pede o bootstrap `sampcef-package://bootstrap`.
3. O cliente usa o **IP real do servidor conectado** e a porta do jogo + 3 para buscar o manifesto.
4. O pacote é validado e pré-carregado em **RAM**, em uma thread separada da thread do jogo.
5. Um navegador CEF com contexto isolado renderiza `sampcef://session-…/shell/index.html`.
6. A gamemode abre e fecha recursos pelo sistema de eventos (`sampcef:ui`, `sampcef:data`, `sampcef:pause`).
7. Desconectar invalida downloads atrasados, descarta o pacote e fecha os navegadores.

Os arquivos HTML/CSS/JS das cidades **não são gravados no disco pelo gerenciador**. Runtime CEF, configurações do launcher, favoritos, histórico e logs são permanentes — e não são "arquivos da cidade". Cache de conteúdo dos navegadores é não persistente e os perfis são incognito. Isso não é uma promessa de remoção forense de memória, paginação do Windows ou dumps.

---

## Começando

1. Abra **`Iniciar-Servidor.bat`**. Deixe abertas as janelas do open.mp e dos recursos web.
2. Abra **`Iniciar-Cliente.bat`** — ele usa a versão indicada por `PC/Windows/dist/current-release.json`. Feche o launcher antigo antes, se estiver aberto.
3. Em **Configurações** (engrenagem), escolha a pasta do GTA com SA-MP instalado e o nome no jogo. Instale um **ASI Loader** compatível separadamente; o projeto não altera as DLLs originais do jogo.
4. Com o GTA fechado, clique em **Instalar módulo CEF**. A instalação verifica todos os hashes antes de escrever no GTA. Ao atualizar o módulo, clique em **Instalar CEF** novamente: arquivos de builds anteriores do Samp Cef são substituídos; arquivos que você editou continuam bloqueados e exigem backup/remoção manual.
5. Entre em `127.0.0.1:7777`. Use **`/cef`**, **`/hud`**, **`/score`**, **`/inv`**, **`/menu`**, **`/afk`** e **`/fecharcef`**.

**Distribua a pasta inteira do cliente**, não apenas o executável. GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

### Compatibilidade com SA-MP

O módulo suporta **0.3.7 R1, R3 e 0.3.DL R1**. Também reconhece **uma build específica de 0.3.7 R5-1** (`samp.dll` com SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2`); os endereços e layouts vêm da referência SAMP-API R5-1 e são cobertos por testes de ABI. O suporte R5-1 é **experimental** até validação mais ampla. Qualquer outra DLL R5 continua bloqueada, assim como R2 e R4.

O aviso "Alterações não autorizadas bloqueadas" é do Acesso controlado a pastas do Windows, não uma confirmação de vírus — a orientação para autorizar apenas o executável exato do GTA está no README do repositório.

### Se a interface não aparecer

- Feche o GTA antes de atualizar o módulo e feche o launcher antigo antes de abrir `Iniciar-Cliente.bat`.
- O serviço **Samp Cef - Recursos web** mantém uma fotografia dos recursos em RAM. Após editar HTML/CSS/JS, feche essa janela e reinicie o serviço. O manifesto em `http://127.0.0.1:7780/manifest.json` deve listar todos os módulos, não apenas `welcome`.
- O log do cliente fica em `<GTA>/cef_client.log`: inicialização, hook Present, download, criação do navegador, status HTTP e primeiro frame. **Pré-carregar o pacote não comprova renderização.**
- Metadados de inicialização e `cef.log` ficam em `%LOCALAPPDATA%\Samp Cef\CEF\<identificador-da-instalação>`.

---

## Criar uma interface

Crie uma pasta em `GamemodeTest/cef/resources`, por exemplo `inventario/`, com `resource.json`, `index.html`, `style.css` e `app.js`:

```json
{ "title": "Inventário", "entry": "index.html", "version": "1.0.0" }
```

```pawn
SC_Show(playerid, "inventario", true);
SC_Hide(playerid);
```

Para a API modular com dados e ações:

```pawn
SC_UI_Init(playerid);
SC_UI_Show(playerid, "inventario");
SC_UI_Send(playerid, "item", "Chave");
// SCP_Show(playerid) para abrir a pausa — nunca SC_UI_Show(playerid, "pausa")
```

Reinicie o serviço de recursos depois de editar os arquivos e reconecte para baixar o pacote atualizado. Use arquivos relativos; a política não permite CDN, páginas remotas, `eval`, formulários externos nem acesso aos arquivos do computador. Os helpers vivem no filterscript `GamemodeTest/filterscripts/sampcef.pwn`; se mover a API para sua gamemode, mova também `SC_UI_Init`, os `cef_subscribe` e os callbacks — duas AMXs com o mesmo navegador quebram o estado. `SC_Ready` não é compartilhado entre AMXs.

---

## Estado real da validação

**Já validado dentro do GTA** (servidor local, build R5-1 identificada, runtime reconhecido instalado somente sobre arquivos CEF conhecidos):

- Entrada no servidor e conexão CEF; hook Present da R5-1.
- **`/cef` abriu a interface**; o clique no botão gerou a mensagem JavaScript → CEF → Pawn no chat; **Esc fechou a interface** e devolveu a tela do jogo. Processo permaneceu responsivo.
- Navegador com status HTTP 200 e frame 1920×1080.

**Validação automatizada em 2026-12-02:**

- **23 testes unitários nativos**: áudio, mouse, MIME, sessão/download/hash, reentrada, endereço de desenho R5 e Esc opt-in/repetição/timeout, além dos layouts x86 contra SAMP-API R5-1. O teste opcional de fingerprint da DLL real passou com o caminho fornecido.
- **16 testes Node**: configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada, gravação de apelido/caminho no registro (com bloqueio em modo de teste) e leitura segura da versão SA-MP.
- **Smoke isolado com Chromium real**: download do pacote atual (30 arquivos), navegação `sampcef://` em RAM, HTML com status 200, frame off-screen não uniforme e ida/volta nativo → shell → iframe de pausa → JavaScript → nativo. Reproduziu a falha de memória antes da correção de referências e passou depois.
- **Smoke do menu de pausa no Electron**: dados, timers, heartbeat, navegação por teclado, botão de retorno, Esc aguardando confirmação e liberação de foco.
- Smokes do Electron e do open.mp (GunGame + plugin CEF + filterscript compilado + consulta UDP).

**Ainda não validado:** descarte em desconexão e troca de cidades, recuperação de falhas e sessões prolongadas com outros mods. O adaptador R5-1 **continua experimental**. Os smokes isolados não alteram o GTA; no teste manual local, apenas arquivos reconhecidos do módulo CEF foram atualizados, sem trocar o SA-MP nem outros mods.

Para reproduzir sem abrir o jogo:

```powershell
node tools/smoke-pause-menu.cjs
node tools/smoke-native-cef.cjs
powershell -ExecutionPolicy Bypass -File tools/build-native.ps1 -Test -R5DllPath "D:\caminho\do\GTA\samp.dll"
```

O roteiro manual completo está em `docs/STATUS.md`.

---

## Limites que assumimos de propósito

- Primeira entrega para **Windows**; foco total no desktop.
- 256 arquivos, 8 MiB por arquivo, 64 MiB por pacote, manifesto de até 512 KiB, timeout de 10 s e orçamento de download de ~90 s.
- Nomes de arquivos ASCII (letras, números, `_`, `-`, `.`, `/`); sem `..`, links, executáveis, scripts Pawn, senhas ou caminhos absolutos publicados.
- Portas padrão, escutando apenas `127.0.0.1`: **7777/UDP** (jogo), **7779/UDP** (transporte CEF), **7780/TCP** (pacote web).
- O HTTP atual é base de desenvolvimento confiável/LAN. SHA-256 detecta corrupção, **não autentica um servidor nem protege contra alteração conjunta do manifesto e dos arquivos por um invasor na rede**. Antes de internet pública: HTTPS autenticado/assinatura do manifesto, limites de tráfego por cliente e auditoria do componente nativo.
- O upstream inicializa CEF com `no_sandbox = 1` para integração ao GTA. Os bloqueios de navegação, isolamento e CSP são camadas adicionais, **não substituem o sandbox do sistema operacional**. Não use conteúdo de servidores desconhecidos em produção.
- Não entregue como produção: masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.

---

## Stack e créditos

| Camada | Tecnologia |
|---|---|
| Launcher | Electron 45.5.0 + @electron/packager 20.3.1, interface em HTML/CSS/JS |
| Servidor | open.mp v1.6.7.3218, Pawn (GunGame original preservada) |
| Módulo nativo | Rust 1.100.1 / MSVC, base `samp-cef` de zottce (GPL-3.0) |
| Renderização | Chromium Embedded Framework 150 (SHA-256 fixado) |
| Interface web | HTML + CSS + JavaScript, Barlow / Barlow Condensed (OFL) |

O módulo é uma **modificação de software GPL-3.0**: ao redistribuir binários, disponibilize o código-fonte correspondente das alterações e os scripts de compilação, preserve autoria e licença. As alterações locais incluem pacote por sessão em RAM, verificação e descarte, contexto incognito, bloqueios de navegação, extração CEF no Windows, adaptador R5-1, proteção contra reentrada/bloqueios dos hooks e metadados CEF em LocalAppData. Commit base, histórico e licenças em `THIRD-PARTY.md` e `PC/Windows/native/upstream/`. Nenhuma cópia de GTA San Andreas, SA-MP ou ASI Loader é redistribuída aqui.

---

## Quer testar / contribuir?

- Instalação e primeiros passos: `README.md`
- Módulos de interface e API Pawn: `docs/UI-MODULES.md`
- Arquitetura e protocolo: `docs/ARCHITECTURE.md`
- O que foi validado e o que falta: `docs/STATUS.md`
- Identidade visual: `DESIGN.md`
- Créditos e obrigações de licença: `THIRD-PARTY.md`

Issues e pull requests são bem-vindos — especialmente para descarte em desconexão, troca de cidades e testes com outros mods. Relate versão do jogo, revisão do SA-MP, ASI Loader, componentes instalados e logs.
