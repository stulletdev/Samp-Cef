# v0.1.0 — primeira base de desenvolvimento

**Samp Cef** — interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode. Windows x64 (launcher) e módulo nativo x86 (jogo).

> Notas atualizadas em 2026-12-02 com a validação dentro do GTA e os módulos adicionados desde o anúncio inicial.

## Highlights

- **Launcher Windows (Electron)** com navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente. Identidade própria, inspirada na organização visual do FiveM, sem copiar logotipos nem alegar afiliação.
- **Servidores**: cadastro manual, favoritos, histórico e consulta UDP real. A pasta do GTA e o nome no jogo ficam apenas na engrenagem. O launcher grava apelido e caminho em `HKCU\Software\SAMP` (`PlayerName`, `gta_sa_exe`) antes de iniciar, porque `samp.exe` ignora `-n`.
- **Módulos de interface**: `welcome` (`/cef`), `hud` (`/hud`, sem foco), `scoreboard` (`/score`), `inventario` (`/inv`) e `pausa` (`Esc`, `/menu`, `/afk`), com biblioteca compartilhada `shared/ui.css` e `shared/ui.js`.
- **Menu de pausa/AFK** com Pawn como autoridade: `SCP_Show` / `SCP_Close`, `GetPVarInt(playerid, "SampCef.AFK")`, heartbeat e recuperação por timeout. Sem invulnerabilidade e sem pausar o mundo; a saída só acontece após confirmação do servidor. O atalho nativo depende da negociação `pause-v1`.
- **open.mp v1.6.7.3218** oficial com a GunGame original preservada e filterscript `sampcef` separado.
- **Pacote web por sessão**: manifesto automático, SHA-256, limites de tamanho/caminho, pré-carregamento em RAM em thread separada e descarte na desconexão.
- **Núcleo nativo CEF**: correção de posse de referências na C API (sem liberação duplicada), inicialização fora do mutex do gerenciador, proteção contra reentrada Win32/RenderWare, hook Present da build R5-1 e metadados de inicialização em LocalAppData.
- **Instalação validada** do runtime CEF com hashes e geração anti-corrida.
- **Compatibilidade**: SA-MP 0.3.7 R1, R3 e 0.3.DL R1, mais uma build específica de 0.3.7 R5-1 (SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2`) como **experimental**. Outras DLLs R5, R2 e R4 continuam bloqueadas.

## Validação

**Dentro do GTA** (servidor local, build R5-1): entrada no servidor, conexão CEF, hook Present R5-1, `/cef` abriu a interface, clique no botão gerou a mensagem JavaScript → CEF → Pawn no chat, Esc fechou a interface e devolveu a tela do jogo. Navegador com status HTTP 200 e frame 1920×1080; processo permaneceu responsivo.

**Automatizada em 2026-12-02:**

- 23 testes unitários nativos (áudio, mouse, MIME, sessão/download/hash, reentrada, endereço de desenho R5, Esc opt-in/repetição/timeout e layouts x86 contra SAMP-API R5-1). Fingerprint opcional da DLL real passou com o caminho fornecido.
- 16 testes Node (configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada, registro do SA-MP e leitura da versão com fingerprint exato para R5).
- Smoke isolado com Chromium real: 30 arquivos, esquema `sampcef://` em RAM, HTML 200, frame off-screen não uniforme e ida/volta nativo → shell → iframe de pausa → JavaScript → nativo.
- Smoke do menu de pausa no Electron: dados, timers, heartbeat, teclado, botão de retorno, Esc aguardando confirmação e liberação de foco.
- Smokes do Electron e do open.mp (GunGame, plugin CEF, filterscript compilado e consulta UDP).

**Não validado:** descarte em desconexão, troca entre cidades, recuperação de falhas e sessões prolongadas com outros mods. O adaptador R5-1 segue experimental. No teste manual, apenas arquivos reconhecidos do módulo CEF foram atualizados — SA-MP e outros mods não foram trocados.

## Como testar

1. `Iniciar-Servidor.bat` → deixar open.mp e recursos web abertos.
2. `Iniciar-Cliente.bat` → versão indicada por `PC/Windows/dist/current-release.json`. Feche o launcher antigo antes.
3. Engrenagem: selecionar pasta do GTA com SA-MP compatível e instalar ASI Loader separadamente.
4. Com o GTA fechado: **Instalar módulo CEF**.
5. Conectar em `127.0.0.1:7777` → `/cef`, `/hud`, `/score`, `/inv`, `/menu`, `/afk`, botão JS → chat Pawn, Esc.

Sem abrir o jogo:

```powershell
node tools/smoke-pause-menu.cjs
node tools/smoke-native-cef.cjs
powershell -ExecutionPolicy Bypass -File tools/build-native.ps1 -Test -R5DllPath "D:\caminho\do\GTA\samp.dll"
```

Se aparecer ENOENT/icudtl.dat ou `EPERM/dxcompiler.dll`, feche o launcher antigo e reabra `Iniciar-Cliente.bat` após o empacotamento. Se o GTA ou o serviço web estavam abertos durante a compilação, reinicie-os para carregar o pacote atualizado. O log do cliente fica em `<GTA>/cef_client.log`; metadados CEF em `%LOCALAPPDATA%\Samp Cef\CEF\...`.

Distribua a pasta inteira do cliente: GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

## Limites conhecidos

- Foco total no Windows; nenhuma entrega para outras plataformas nesta versão.
- HTTP sem autenticação e CEF com `no_sandbox = 1` para integração ao GTA: base para desenvolvimento confiável/LAN, não para internet pública. SHA-256 detecta corrupção, não autentica o servidor.
- Sem masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.
- R5-1 experimental; demais revisões R5/R2/R4 bloqueadas por design.

## Créditos

open.mp v1.6.7.3218 (GunGame de NotUnlikeTheWaves e AmyrAhmady) · `samp-cef` de zottce (GPL-3.0, modificado: sessão em RAM, verificação/descarte, contexto incognito, bloqueios, extração CEF no Windows, adaptador R5-1, proteção contra reentrada e metadados em LocalAppData) · CEF 150 · Electron 45.5.0 · Barlow/OFL · imagem do Unsplash. Ao redistribuir binários do módulo, disponibilize o código-fonte correspondente e os scripts de compilação. Detalhes em `THIRD-PARTY.md`.
