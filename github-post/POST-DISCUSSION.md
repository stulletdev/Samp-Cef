# Samp Cef — interfaces web dentro do SA-MP, controladas pela gamemode

> **v0.1.0 · Windows x64 (launcher) + módulo x86 (jogo) · base de desenvolvimento**
>
> Projeto independente. Sem vínculo com Cfx.re, Rockstar Games, os autores do SA-MP, Discord ou outra comunidade. O nome, o badge e a identidade visual são próprios; nenhum logotipo de terceiros é copiado.

Crie interfaces em **HTML, CSS e JavaScript**, envie pelo servidor, mostre dentro do jogo e controle tudo pela gamemode em Pawn. O projeto reúne um **launcher Windows em Electron**, um **servidor open.mp com filterscript** e um **módulo nativo CEF em Rust** que renderiza sobre o GTA.

> **Estado atual:** renderização, clique JS → Pawn, `/cef`, `/menu`, `Esc`, módulos web e botão de voltar já funcionaram no servidor local. Não é produção: descarte em desconexão, troca de cidades, sessões longas e conflito com outros mods seguem no roteiro de validação. R5-1 é perfil experimental de fingerprint único.

---

## Atualização — o que mudou desde a versão anterior

- **Identidade visual nova**: “Sunset de neon”, fundo sunset magenta/laranja, painéis plum, ações rosa, tipo creme, badge SAMP CEF próprio e arte local; `city.jpg` foi substituído por `sunset.jpg`.
- **Cinco abas independentes**: Início, Jogar, Servidores, Favoritos e Histórico. Favoritos e histórico agora têm páginas próprias com contagens; Jogar tem herói e atalhos; não é mais só uma lista filtrada.
- **Instalação simplificada**: instalador **Inno Setup** per-usuário (`SampCef-Setup-0.1.0.exe`), atalhos, desinstalação, runtime incluído, **preferências preservadas**; versão portátil continua válida. GTA/SA-MP continuam separados.
- **Preferências em `Documentos\Samp Cef\settings.json`**: migração do AppData, sem sobrescrever arquivo existente, com fallback seguro se Documentos/OneDrive bloquear gravação.
- **Discord Rich Presence** opcional no launcher: lobby → conectando → jogando → lobby; não publica IP, porta, apelido, ID Discord, senha ou quantidade de jogadores; funciona mesmo sem Discord; não expõe API ao HTML.
- **Menu de pausa ampliado**: além de Pausa/Atalhos/Sessão, ganhou **Gráficos** e **VOIP e HUD**. As preferências são só da sessão e ficam no Pawn; **não altera arquivos do GTA nem ativa VOIP**; voz só funciona se a cidade tiver plugin de voz.
- **Conteúdo não abre sozinho**: após `CEF pre-carregado`, a cidade orienta usar `/menu`, `Esc`, `/cef`, sem forçar abrir `welcome`.
- **Download mais resiliente**: pré-carregamento tenta até **3 vezes**, com 1 s e 2 s entre tentativas, mantendo o mesmo IP/game-server e geração e cancelando se a sessão mudar.
- **Módulos visuais refinados**: shared sunset, inventário com transparência, HUD/placar/pausa alinhados à nova paleta, branding dentro do jogo.
- **Docs novas**: guia para criar servidor, guia completo de CEF, UI modular, instalador e Discord Rich Presence.
- **Testes**: launcher com **21 testes Node** aprovados localmente em 2026-12-03; nativo documentado com **23 testes unitários** + smokes em `docs/STATUS.md`. Novos testes cobrem Discord, migração de preferências e fallback.

---

## A ideia em uma frase

A gamemode pede um recurso; o cliente baixa o pacote web do servidor, valida **SHA-256**, guarda os arquivos **em memória durante a sessão**, renderiza com CEF e descarta ao desconectar. O servidor continua sendo a fonte autoritativa das regras — um clique em JavaScript **não** dá dinheiro, item ou permissão sozinho.

---

## Demonstração

### Launcher

![Launcher Samp Cef — tela Início](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-desktop.png)

*Identidade sunset, cinco abas, bloco Jogar, destaque e coluna de status. Prévia da versão de desenvolvimento.*

![Servidores com consulta UDP real](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-servidores.png)

*Busca, cadastro, favoritos, status UDP e aviso honesto quando o GTA não está configurado — a configuração fica na engrenagem.*

![Compatibilidade do SA-MP](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-estado-samp.png)

*Versão/fingerprint do `samp.dll` lidos sem executar a DLL; revisões incompatíveis são bloqueadas.*

### Dentro do GTA / módulo web

![Interface renderizada dentro do GTA](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/cef-dentro-do-jogo.png)

*Navegador CEF dentro do jogo exibindo um módulo enviado pelo servidor.*

![Chat confirmando JS → Pawn](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/chat-js-para-pawn.png)

*Clique na interface gerou mensagem no chat: **JavaScript → CEF → Pawn**. O servidor continua decidindo.*

![Menu de pausa](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/menu-pausa.png)

*Módulo `pausa` com preferências, AFK, atalhos e sessão. Não pausa o mundo e não concede invulnerabilidade.*

---

## O que já existe

- **Launcher**: servidores manuais, favoritos, histórico, consulta UDP, favoritos/status, preferências, instalação validada do runtime, apelido/caminho do GTA no registro SA-MP, Discord Rich Presence, instalador e portátil.
- **Módulos CEF**: `welcome` (`/cef`), `hud` (`/hud`, sem foco, atualizado a cada segundo), `scoreboard` (`/score`), `inventario` (`/inv`) e `pausa` (`Esc`, `/menu`, `/afk`). `Esc` fecha interface com foco; em jogo, com pacote atualizado e sem chat/diálogo, abre pausa.
- **UI modular**: `SC_UI_Show`, `SC_UI_Send`, `SC_UI_Hide`, `SC_UI_Init`, canal `sampcef:ui`, dados `sampcef:data`, eventos `sampcef:action`, API Pawn `sampcef_ui.inc`, shared `ui.css`/`ui.js`, fontes locais e branding.
- **Pausa/AFK**: `SCP_Show`, `SCP_Close`, `SCP_SetPreference`, `GetPVarInt(playerid, "SampCef.AFK")`, `pause-v1`, heartbeat, timeout, restauração de controle apenas se o menu bloqueou, limpeza em morte/spawn/desconexão.
- **Preferências da pausa**: `graphics` (`Desempenho`, `Equilibrado`, `Qualidade`), `voipMode` (`Proximidade`, `Radio`), `voipKey` (`Z`, `B`, `Caps`), `voipHud`. Só UI/sessão; **não** aplica no GTA nem instala voz.
- **Servidor**: open.mp v1.6.7.3218 oficial, GunGame original preservada, filterscript `sampcef` separado, Pawn open.mp. Novos servidores implementam o protocolo; não há detecção mágica.
- **Pacote web**: manifesto automático, distribuição só de arquivos web, SHA-256/tamanho/caminhos, snapshot, 256 arquivos, 8 MiB/arquivo, 64 MiB/pacote, 512 KiB manifesto, sem executáveis/Pawn/senhas/caminhos absolutos. Caminhos ASCII.
- **Segurança de sessão**: contexto incognito, origem por sessão, geração monotônica, bloqueios, descarte em desconexão, arquivos não salvos em disco pelo gerenciador.
- **Builds**: CEF 150 fixado SHA-256, CEF x86, runtime versionado, fontes GPL, `tools/export-native-source.ps1`, `tools/build-installer.ps1`, smokes reais.

---

## Compatibilidade com SA-MP

- Suporte: **0.3.7 R1, R3 e 0.3.DL R1**.
- **R5-1 experimental**: uma build específica com `samp.dll` SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2`; layouts em SAMP-API R5-1, hook Present `GUI::RefDevice = 0x26EB40`, testes de ABI. Foi validada no teste manual local, mas **continua experimental**.
- Bloqueio: demais **R5**, **R2** e **R4**. Fingerprint exato obrigatório; não altera SA-MP, não ignora offsets, não certifica DLL modificada.
- Windows 10/11 x64 launcher; módulo dentro do GTA **x86**; GTA San Andreas legítima; ASI Loader separado; VC++ Redistributable **x86**; Node.js LTS só para dev/recursos.
- O aviso **“Alterações não autorizadas bloqueadas”** é do Acesso controlado a pastas do Windows, não vírus. Autorize só o `gta_sa.exe` exato se confiável; não desative Defender por pasta inteira. GTA, SA-MP e ASI Loader **não** são redistribuídos.

---

## Começando

**Instalador (recomendado no Windows)**

1. Baixe/instale **`PC/Windows/dist/installer/SampCef-Setup-0.1.0.exe`**. O instalador é per-usuário, cria atalhos e registra desinstalação. Preferências em `Documentos\Samp Cef` não são removidas. Não é instalador **assinado**.
2. Abra o Samp Cef. Com GTA fechado e SA-MP compatível, escolha a pasta do GTA e o nome na engrenagem, instale ASI Loader, clique em **Instalar módulo CEF**. O launcher grava `PlayerName` e `gta_sa_exe` em `HKCU\Software\SAMP`.
3. Abra **`Iniciar-Servidor.bat`** (ou seu servidor) com open.mp + plugin + filterscript e serviço web em 7780.
4. Entre em `127.0.0.1:7777`. `/cef`, `/hud`, `/score`, `/inv`, `/menu`, `/afk`, `/fecharcef`.

**Portátil / desenvolvimento**

1. `Iniciar-Servidor.bat` → deixar open.mp e recursos web abertos.
2. `Iniciar-Cliente.bat` → versão em `PC/Windows/dist/current-release.json`. Feche launcher antigo antes.
3. Distribua a **pasta inteira** do cliente, não só o executável. `Compilar-Cliente.bat` recompila e empacota; `tools/build-installer.ps1` gera instalador com Inno Setup 6.

**Recompilar**

```powershell
powershell -ExecutionPolicy Bypass -File tools/download-dependencies.ps1
powershell -ExecutionPolicy Bypass -File tools/prepare-native-toolchain.ps1
# Visual Studio Build Tools C++ x86 + Windows SDK
node PC/Windows/native/upstream/scripts/download-cef.mjs --output PC/Windows/native/upstream/third_party/cef
.\Compilar-Cliente.bat
```

Launcher só:

```powershell
cd PC/Windows/launcher
npm ci
npm start
npm test
```

Validar nativo/R5:

```powershell
powershell -ExecutionPolicy Bypass -File tools/build-native.ps1 -Test -R5DllPath "D:\caminho\do\GTA\samp.dll"
node tools/smoke-native-cef.cjs
node tools/smoke-pause-menu.cjs
```

---

## Criar sua própria interface

Crie `GamemodeTest/cef/resources/minha-ui/`:

```text
resource.json  index.html  style.css  app.js
```

```json
{ "title": "Minha UI", "entry": "index.html", "version": "1.0.0" }
```

HTML `<html data-module="minha-ui">`, arquivos relativos, sem inline, sem CDN, sem remoto, sem `eval`, sem formulários externos, sem acesso a disco. Reinicie `GamemodeTest/resource-server/server.cjs`, recompile Pawn se mexeu em includes e reconecte.

```pawn
#include <sampcef_ui>
public OnFilterScriptInit() { SC_UI_Init(); return 1; }
SC_UI_Show(playerid, "minha-ui", json, true);
SC_UI_Send(playerid, json);
SC_UI_Hide(playerid);
public SC_UI_Action(playerid, const module[], const action[], const payload[]) { return 1; }
```

JS→Pawn por `SampCefUI.send`, `sampcef:ui`, `sampcef:data`, `sampcef:action`, evento próprio; **não conceder item/dinheiro/permissão só por JS**. `SCP_Show`/`SCP_Close`, não `SC_UI_Show(...,"pausa")`. Se mover API da gamemode, mover `SC_UI_Init`, `SCP` e callbacks; evitar duas AMXs no mesmo navegador; `SC_Ready` não é compartilhado. Guias: `docs/COMO-CRIAR-SERVIDOR.md`, `docs/CEF-GUIDE.md`, `docs/UI-MODULES.md`.

---

## Discord Rich Presence

Opcional e local no Electron. `PC/Windows/launcher/discord-presence.json`, `discord-rpc 4.0.1` MIT, **Application ID próprio** no Discord Developer Portal; env `SAMPCEF_DISCORD_CLIENT_ID`, `SAMPCEF_DISCORD_LARGE_IMAGE`, `SAMPCEF_DISCORD_DISABLED=1`. Estados: abrir → `lobby`, Conectar → `connecting`, `gta_sa.exe` → `playing`, fechar GTA → `lobby`. **Não publica IP/porta/apelido/ID Discord/quantidade de jogadores/senha**, não usa bot/OAuth/Client Secret, não expõe Discord ao renderer. Discord fechado não derruba o launcher. Não alega presence sem testar no Discord desktop. Ver `docs/DISCORD-RICH-PRESENCE.md`.

---

## Estado real da validação

**Validado no servidor local:** renderização, `/cef`, `/menu`, Esc, módulos, clique JS→Pawn, voltar ao jogo, pausa/AFK, transparência, GTA não travar; R5-1 manual em teste local. **23 nativos**, **21 Node no launcher**, smokes Chromium/pausa/Electron/open.mp conforme `docs/STATUS.md`.

**Ainda não validado/entregue:** descarte em desconexão e troca de cidades; recuperação de falhas prolongada; outros mods/overlays; sessões longas; VOIP real (menu não instala voz); instalador assinado; produção pública; transporte autenticado; HTTPS/assinatura manifesto; anti-cheat; masterlist; conta online; atualização automática; R5 fora da build exata; promessa de remoção forense.

---

## Limites deliberados

Portas em `127.0.0.1`, sem anunciar publicamente: **7777/UDP jogo**, **7779/UDP CEF**, **7780/TCP web**. HTTP dev confiável/LAN; SHA-256 não autentica servidor; sem HTTPS/signing por padrão. CEF `no_sandbox=1` para GTA; CSP/isolamento/bloqueios não substituem sandbox SO; **não use conteúdo desconhecido em produção**. Sem `no_sandbox` recomendado fora disso. Runtime/config/favoritos/histórico/logs podem persistir; arquivos da cidade não são gravados por este gerenciador; cache CEF não persistente; perfil incognito; não promessa forense.

---

## Stack e créditos

Electron 45.5.0 + @electron/packager 20.3.1 + discord-rpc 4.0.1; open.mp v1.6.7.3218; Pawn; Rust 1.100.1/MSVC; `samp-cef` zottce **GPL-3.0** modificado; CEF 150; Barlow/OFL; arte própria/fornecida; Inno Setup; sem GTA/SAMP redistribuído. Módulo nativo é modificação GPL-3.0: redistribuir binários exige **código-fonte correspondente das alterações + scripts de compilação + autoria + licença**. `THIRD-PARTY.md`, `PC/Windows/native/upstream/LICENSE`, `UPSTREAM_COMMIT.txt`, `SAMPCEF-FORK.md`, `SOURCES.md`. Discord é marca de terceiros; sem afiliação. Não é FiveM/Cfx.re.

---

## Onde ver e contribuir

README, `docs/STATUS.md`, `docs/ARCHITECTURE.md`, `docs/UI-MODULES.md`, `docs/CEF-GUIDE.md`, `docs/COMO-CRIAR-SERVIDOR.md`, `docs/DISCORD-RICH-PRESENCE.md`, `docs/INSTALADOR-WINDOWS.md`, `DESIGN.md`, `PRODUCT.md`, `THIRD-PARTY.md`, `github-post/`. Issues/PRs bem-vindos, especialmente validação real no GTA, desconexão, troca de cidades, outros mods, R5-1 e testes de instalador. Relatar versão GTA/SA-MP/fingerprint, ASI, componentes e logs; não pedir R5 geral.
