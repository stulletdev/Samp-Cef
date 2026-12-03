# Samp Cef

![Windows](https://img.shields.io/badge/Windows-x64%20%2F%20x86-171c26?style=flat-square)
[![Versão](https://img.shields.io/badge/version-0.1.0-c82b5f?style=flat-square)](github-post/RELEASE-NOTES.md)
[![Estado](https://img.shields.io/badge/status-base%20de%20desenvolvimento-89c7a6?style=flat-square)](docs/STATUS.md)
[![Licença do módulo](https://img.shields.io/badge/native-GPL--3.0-353b49?style=flat-square)](THIRD-PARTY.md)

**Interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode.**

Samp Cef reúne launcher Windows em Electron, servidor open.mp e módulo nativo CEF em Rust. O pacote web é baixado do servidor, validado com SHA-256, mantido em memória durante a sessão e descartado ao desconectar. O servidor continua sendo a autoridade das regras. Projeto independente — sem vínculo com Cfx.re, Rockstar Games, SA-MP, Discord ou outra comunidade; identidade própria.

> Renderização, clique JS → Pawn, `/cef`, `/menu`, Esc e módulos foram validados no servidor local. Ainda faltam descarte em desconexão, troca de cidades, sessões longas e testes com outros mods. R5-1 é experimental. [`docs/STATUS.md`](docs/STATUS.md).

---

## O que mudou

- **UI sunset**: magenta/laranja, painéis plum, creme, badge SAMP CEF próprio, arte local, cinco abas: Início, Jogar, Servidores, Favoritos, Histórico; favoritos e histórico separados; sem city.jpg.
- **Instalador**: `SampCef-Setup-0.1.0.exe` (Inno Setup per-usuário, atalhos/desinstalação, runtime, **não assinado**) + versão portátil. GTA/SA-MP separados.
- **Preferências**: `Documentos\Samp Cef\settings.json`, migração sem sobrescrever, fallback AppData se Documentos bloqueado; desinstalação preserva.
- **Discord Rich Presence**: opcional; lobby/conectando/jogando; **não publica IP/porta/apelido/ID Discord/jogadores/senha**; `discord-rpc` MIT; sem bot/OAuth/Secret; sem Discord não quebra.
- **Pausa/AFK ampliada**: `pause-v1`, Pausa/Gráficos/VOIP e HUD/Atalhos/Sessão; preferências **só sessão**; **não altera GTA nem ativa VOIP**; voz exige plugin da cidade.
- **Download**: até 3 tentativas no pré-carregamento (1 s/2 s), mesmo servidor e geração, cancelamento se sessão mudar.
- **Pawn/UI**: `sampcef_ui.inc`, `sampcef_pause.inc`, `SCP_*`, `SC_UI_*`; módulos `welcome`, `hud`, `scoreboard`, `inventario`, `pausa`; `CEF pre-carregado` não abre `welcome` sozinho.
- **Testes**: 21 Node no launcher aprovados localmente; 23 nativos documentados; smokes Chromium/pausa/Electron/open.mp.

---

## Interface

![Launcher Samp Cef](github-post/assets/launcher-desktop.png)

*Identidade sunset, cinco abas, bloco Jogar e coluna de status.*

![Servidores](github-post/assets/launcher-servidores.png)

*Consulta UDP real, cadastro, favoritos e aviso quando GTA não está configurado.*

![SA-MP compatível](github-post/assets/launcher-estado-samp.png)

*Fingerprint sem executar DLL; incompatível bloqueado.*

![Dentro do GTA](github-post/assets/cef-dentro-do-jogo.png)

*CEF dentro do jogo exibindo módulo do servidor.*

![JS → Pawn](github-post/assets/chat-js-para-pawn.png)

*Clique gerou mensagem no chat; servidor decide.*

![Pausa](github-post/assets/menu-pausa.png)

*Menu `pausa`, sem pausar o mundo nem conceder invulnerabilidade.*

---

## Começar

**Instalador:** abrir `PC\Windows\dist\installer\SampCef-Setup-0.1.0.exe`; com GTA fechado escolher pasta/SA-MP, ASI Loader, **Instalar CEF**. `docs/INSTALADOR-WINDOWS.md`.

**Portátil/dev:**

1. `Iniciar-Servidor.bat` — open.mp + plugin + filterscript + web 7780.
2. `Iniciar-Cliente.bat` / versão `PC/Windows/dist/current-release.json`. Fechar launcher antigo.
3. `Iniciar-Cliente` só conecta; configuração só na engrenagem. `PlayerName`/`gta_sa_exe` em `HKCU\Software\SAMP`.
4. `127.0.0.1:7777`. Comandos `/cef`, `/hud`, `/score`, `/inv`, `/menu`, `/afk`, `/fecharcef`.
5. Portátil: distribuir pasta inteira; não executar admin por padrão. `Compilar-Cliente.bat`; `tools/build-installer.ps1`.

**SA-MP:** R1/R3/0.3.DL R1 + **R5-1 experimental** (`b72b5dbe...553a2`); demais R5/R2/R4 bloqueados. GTA legítima, ASI Loader, VC++ x86. Aviso Windows Controlled Folder Access não é vírus. Novos servidores implementam protocolo. Guia `docs/COMO-CRIAR-SERVIDOR.md`.

---

## Módulos

`shared`, `welcome`, `hud`, `scoreboard`, `inventario`, `pausa`. `SC_UI_Show`, `SC_UI_Send`, `SC_UI_Hide`, `SC_UI_Init`, `SCP_Show`, `SCP_Close`, `SCP_SetPreference`, `GetPVarInt(...SampCef.AFK)`. Pausa só da sessão; sem GTA native changes; sem VOIP real. `SCP_Show`, não `SC_UI_Show(...pausa)`. `SC_UI_Init` + `SCP` + callbacks devem ser movidos se sair do filterscript; `SC_Ready` não compartilhado. `docs/UI-MODULES.md`, `docs/CEF-GUIDE.md`.

---

## Limites

HTTP `127.0.0.1`; portas 7777/UDP, 7779/UDP, 7780/TCP; sem public listing; SHA-256 não autentica; sem HTTPS/auth/rate limit; CEF `no_sandbox=1`, CSP/isolamento não substituem sandbox; não usar conteúdo desconhecido; arquivos da cidade não salvos em disco pelo gerenciador; cache não persistente; incognito; runtime/config/logs persistentes; não promessa forense. Sem masterlist, conta, auto update, anti-cheat, assinado, produção.

---

## Créditos

open.mp v1.6.7.3218; GunGame NotUnlikeTheWaves/AmyrAhmady; `samp-cef` zottce **GPL-3.0** modificado; CEF 150; Electron; discord-rpc; Barlow/OFL; arte local; Inno Setup. Módulo GPL-3.0 exige fonte+scripts+autoria+licença; não remover `LICENSE`. Sem GTA/SA-MP. `THIRD-PARTY.md`. **Post completo `github-post/POST.md`.**
