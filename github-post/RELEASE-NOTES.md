# v0.1.0 — atualização de 2026-12-03

**Samp Cef** — interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode. Windows x64 launcher + módulo nativo x86. Base de desenvolvimento, não produção. Projeto independente, sem vínculo com Cfx.re/Rockstar/SA-MP/Discord; identidade própria.

## O que mudou

- **UI Sunset**: magenta/laranja sobre plum, creme, painéis translúcidos, badge SAMP CEF, arte local `sunset.jpg` + `logo-mark.jpg`, `city.jpg` removido, fontes Barlow locais; **cinco abas** Início/Jogar/Servidores/Favoritos/Histórico; favoritos e histórico próprios; inventário/HUD/pausa sunset; transparência CEF.
- **Instalação**: instalador Inno Setup `SampCef-Setup-0.1.0.exe`, per-usuário, atalhos/desinstalação, runtime, **não assinado**, preferências preservadas; portátil continua. `tools/build-installer.ps1`, `docs/INSTALADOR-WINDOWS.md`.
- **Preferências**: `Documentos\Samp Cef\settings.json`, migração sem sobrescrever, fallback AppData em bloqueio, testes.
- **Discord**: Rich Presence opcional (`discord-rpc 4.0.1`, MIT, ID próprio), lobby/conectando/jogando, privacidade sem IP/porta/apelido/ID Discord/jogadores/senha, sem bot/OAuth/Secret, reconexão, não expõe ao renderer, `docs/DISCORD-RICH-PRESENCE.md`.
- **Pausa**: `pause-v1`, abas Pausa/Gráficos/VOIP e HUD/Atalhos/Sessão, `SCP_SetPreference`, preferências só sessão `graphics/voipMode/voipKey/voipHud`, sem GTA/VOIP real; `SCP_Show`, não `SC_UI_Show(pausa)`.
- **Pawn**: `sampcef_ui.inc`, `sampcef_pause.inc`, `SC_UI_*`, `SCP_*`; no ready só informa `/menu` `/Esc` `/cef`, não abre `welcome`.
- **Nativo**: `download_with_retry` 3 tentativas (1s/2s), mesma origem e geração, cancela se sessão muda; `current-runtime.json` atualizado; logs/metadados LocalAppData; reentrada etc.
- **Módulos**: `welcome`, `hud`, `scoreboard`, `inventario`, `pausa`, `shared`.
- **Docs**: CEF guide, UI modules, criar servidor, Discord, instalador, PRODUCT, DESIGN, THIRD-PARTY.
- **Assets**: novo logo, sunset, remoção Unsplash `city.jpg`, `SOURCES` honesto.

## Validação

- **21 testes Node** no launcher aprovados localmente em 2026-12-03 (`npm test`).
- **23 testes nativos** documentados em `docs/STATUS.md`; fingerprint R5-1 opcional; smoke Chromium real, pausa, Electron, open.mp.
- Validado no servidor local: renderização, `/cef`, `/menu`, Esc, JS→Pawn, módulos, voltar, GTA responsivo, R5-1 manual. **R5-1 experimental.**
- Não validado: descarte em desconexão/troca cidades; recuperação longa; outros mods; VOIP real; instalador assinado; produção; transporte autenticado.

## Limites

SA-MP R1/R3/0.3.DL R1 + build R5-1 exata; demais R5/R2/R4 bloqueados; GTA/SAMP/ASI não incluídos; VC++ x86; Windows; HTTP `127.0.0.1`; portas 7777/7779/7780; SHA-256 não autentica; sem HTTPS/auth; CEF no_sandbox=1; não usar conteúdo desconhecido; sem masterlist/online/auto update/anti-cheat/assinado.

## Créditos

open.mp v1.6.7.3218; GunGame preservada; `samp-cef` GPL-3.0 modificado; CEF150; Electron; discord-rpc; Barlow/OFL; arte local; Inno Setup. Redistribuir módulo GPL-3.0 exige fonte+scripts+licença+autoria. `THIRD-PARTY.md`.
