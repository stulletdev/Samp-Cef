# Samp Cef

![Windows](https://img.shields.io/badge/Windows-x64%20%2F%20x86-171c26?style=flat-square)
[![Versão](https://img.shields.io/badge/version-0.1.0-c82b5f?style=flat-square)](github-post/RELEASE-NOTES.md)
[![Estado](https://img.shields.io/badge/status-base%20de%20desenvolvimento-89c7a6?style=flat-square)](docs/STATUS.md)
[![Licença do módulo](https://img.shields.io/badge/native-GPL--3.0-353b49?style=flat-square)](THIRD-PARTY.md)

**Interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode.**

Samp Cef é uma base de desenvolvimento com launcher Windows, servidor open.mp e um módulo CEF nativo que desenha interfaces no GTA. O servidor baixa o pacote web na conexão, o cliente mantém os arquivos em memória durante a sessão e descarta ao desconectar. Projeto independente — sem vínculo com Cfx.re, Rockstar Games, os autores do SA-MP ou outra comunidade.

> **Validado dentro do GTA:** renderização, clique JS → Pawn, `/cef` e Esc. Ainda faltam descarte em desconexão, troca de cidades e sessões prolongadas com outros mods. Detalhes em [`docs/STATUS.md`](docs/STATUS.md).

---

## A interface

![Launcher Samp Cef — tela Início](github-post/assets/launcher-desktop.png)

*Tela Início: navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente (prévia da versão de desenvolvimento).*

![Tela Servidores com consulta UDP real](github-post/assets/launcher-servidores.png)

*Servidores: busca, cadastro manual, favoritos, consulta UDP real e aviso honesto quando o GTA não está configurado — a configuração fica apenas na engrenagem.*

![Estado de compatibilidade do SA-MP](github-post/assets/launcher-estado-samp.png)

*Leitura segura da versão do `samp.dll`: revisões incompatíveis são identificadas e bloqueadas antes de iniciar o jogo.*

![Interface renderizada dentro do GTA](github-post/assets/cef-dentro-do-jogo.png)

*Navegador CEF dentro do jogo, exibindo o módulo `welcome` enviado pelo servidor.*

![Chat confirmando JS → Pawn](github-post/assets/chat-js-para-pawn.png)

*Clique no botão da interface gerou a mensagem no chat: o servidor continua sendo a autoridade.*

![Menu de pausa e AFK](github-post/assets/menu-pausa.png)

*Prévia do módulo `pausa` (smoke isolado): tempo em AFK, latência, jogadores e sessão.*

---

## Começar

1. Abra **`Iniciar-Servidor.bat`**. Deixe abertas as janelas do open.mp e dos recursos web.
2. Abra **`Iniciar-Cliente.bat`** — versão indicada por `PC/Windows/dist/current-release.json`. Feche o launcher antigo antes, se estiver aberto.
3. Em **Configurações** (engrenagem), escolha a pasta do GTA com SA-MP instalado e o nome no jogo. Instale um **ASI Loader** compatível separadamente; o projeto não altera as DLLs originais do jogo.
4. Com o GTA fechado, clique em **Instalar módulo CEF**. A instalação verifica hashes antes de escrever no GTA.
5. Entre em `127.0.0.1:7777`. Comandos: **`/cef`**, **`/hud`**, **`/score`**, **`/inv`**, **`/menu`**, **`/afk`**, **`/fecharcef`**.

O apelido e o caminho do GTA são gravados em `HKCU\Software\SAMP` (`PlayerName` e `gta_sa_exe`) antes de abrir o jogo, porque o `samp.exe` ignora `-n` e sempre usa o nome do registro.

Distribua a **pasta inteira do cliente**, não apenas o executável. GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

**Compatibilidade:** suporte a **0.3.7 R1, R3 e 0.3.DL R1**, mais uma build específica de **0.3.7 R5-1** (`samp.dll` SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2`) tratada como **experimental**. Outras DLLs R5, R2 e R4 são bloqueadas. O aviso "Alterações não autorizadas bloqueadas" vem do Acesso controlado a pastas do Windows — a orientação está no README raiz.

---

## Módulos de interface

| Módulo | Comando | Uso |
|---|---|---|
| `welcome` | `/cef` | Exemplo com botão JS → Pawn |
| `hud` | `/hud` | Painel sem foco, atualizado a cada segundo |
| `scoreboard` | `/score` | Placar |
| `inventario` | `/inv` | Slots clicáveis |
| `pausa` | `Esc`, `/menu`, `/afk` | Menu e AFK, controlados pelo Pawn |

`cef/resources/shared` contém `ui.css` e `ui.js`, incluídos pelos módulos via `../shared/...`. Só aparece como interface o diretório com `resource.json`.

Use `SC_UI_Show` / `SC_UI_Send` da API em `docs/UI-MODULES.md`. Para a pausa, use `SCP_Show(playerid)` / `SCP_Close(playerid)` — **nunca** `SC_UI_Show(playerid, "pausa")`: isso pularia o AFK e o controle de movimento no servidor. `GetPVarInt(playerid, "SampCef.AFK")` expõe o estado à gamemode.

Se mover a API do filterscript para a gamemode, mova também `SC_UI_Init`, os `cef_subscribe` e os callbacks — duas AMXs com o mesmo navegador quebram o estado.

---

## Arquitetura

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

`sem suporte → handshake → bootstrap → download → verificação → pacote em RAM → shell pronto → interface chamada → desconexão → invalidação + descarte`

Os arquivos HTML/CSS/JS das cidades não são salvos no disco pelo gerenciador. Runtime CEF, configurações, favoritos, histórico e logs são permanentes e não são "arquivos da cidade".

---

## Estado e limites

- **Validado dentro do GTA:** `/cef`, renderização, clique JS → Pawn no chat e Esc. Build R5-1 com hook Present, navegador com HTTP 200 e frame 1920×1080.
- **Automatizado:** 23 testes nativos (ABI R5-1, reentrada, sessão/download/hash, Esc opt-in), 16 testes Node, smoke com Chromium real e smokes do Electron/open.mp.
- **Não validado:** descarte em desconexão, troca de cidades, recuperação de falhas e sessões longas com outros mods. R5-1 permanece experimental.
- Portas padrão em `127.0.0.1`: 7777/UDP (jogo), 7779/UDP (CEF), 7780/TCP (pacote web).
- HTTP sem autenticação e CEF sem sandbox do SO: base para desenvolvimento confiável/LAN, não para internet pública ou conteúdo desconhecido.
- Sem masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.

Se a interface não aparecer: reinicie o serviço web após editar arquivos, confira `http://127.0.0.1:7780/manifest.json` e o log `<GTA>/cef_client.log`. Pré-carregar o pacote não comprova renderização.

---

## Estrutura

```text
Iniciar-Cliente.bat / Iniciar-Servidor.bat / Compilar-Cliente.bat
GamemodeTest/
  server/            open.mp oficial + GunGame original
  filterscripts/     integração Pawn (SC_Show / SC_Hide, UI modular, pausa/AFK)
  include/           sampcef.inc, sampcef_ui.inc, sampcef_pause.inc
  cef/shell/         navegador único das interfaces
  cef/resources/     welcome, hud, scoreboard, inventario, pausa, shared
  resource-server/   distribuição HTTP do manifesto e arquivos
PC/Windows/
  launcher/          Electron, interface e testes
  native/upstream/   código Rust CEF adaptado, histórico e licença
  native/packages/   pacotes CEF x86 versionados
  dist/              aplicativo Windows empacotado
docs/                arquitetura, UI modular e estado de validação
tools/               compilação, smoke tests e dependências locais
```

---

## Créditos e licenças

open.mp v1.6.7.3218 (GunGame de NotUnlikeTheWaves e AmyrAhmady) · `samp-cef` de zottce, **GPL-3.0**, modificado nesta base · CEF 150 · Electron 45.5.0 · Barlow / Barlow Condensed (OFL) · imagem do Unsplash.

O módulo nativo é modificação GPL-3.0: ao redistribuir binários, disponibilize o código-fonte das alterações e os scripts de compilação, preservando autoria e licença. Detalhes em [`THIRD-PARTY.md`](THIRD-PARTY.md). Nenhuma cópia de GTA San Andreas, SA-MP ou ASI Loader é redistribuída aqui.

**Post completo de anúncio, release notes e versões para redes em [`github-post/`](github-post/POST.md).**
