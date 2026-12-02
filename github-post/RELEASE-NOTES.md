# v0.1.0 — primeira base de desenvolvimento

**Samp Cef** — interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode. Windows x64 (launcher) e módulo nativo x86 (jogo).

> Esta é uma **base de desenvolvimento**, não uma versão de produção. As capturas mostram o launcher; a integração end-to-end dentro do GTA ainda não foi validada nesta máquina.

## Highlights

- **Launcher Windows (Electron)** com navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente. Identidade própria, inspirada na organização visual do FiveM, sem copiar logotipos nem alegar afiliação.
- **Servidores**: cadastro manual, favoritos, histórico e consulta UDP real (nome, jogadores, latência). A pasta do GTA e o nome no jogo ficam apenas na engrenagem; sem pasta válida, cada tentativa de conexão avisa sem abrir o seletor automaticamente.
- **open.mp v1.6.7.3218** oficial, com a GunGame original preservada e um filterscript `sampcef` separado para a integração CEF.
- **API Pawn** `SC_Show` / `SC_Hide` e exemplo `welcome` demonstrando JS → Pawn e fechamento com Esc.
- **Pacote web por sessão**: manifesto automático, SHA-256, limites de tamanho/caminho, pré-carregamento em RAM em thread separada e descarte na desconexão. Os arquivos HTML/CSS/JS das cidades não são gravados no disco pelo gerenciador.
- **Instalação validada** do runtime CEF com hashes e geração anti-corrida: executável gerado em nova pasta por compilação, reference atualizada só depois de copiar/validar runtime, fontes e licenças.
- **Leitura segura da versão do SA-MP** sem executar a DLL: R5 é identificado e bloqueado antes de iniciar o jogo ou instalar o módulo. Revisões suportadas pela base upstream: 0.3.7 R1, R3 e 0.3.DL R1.

## Validação executada em 2026-12-02

- Compilação release x86 de `cef-client`, `cef-renderer`, `cef-loader` e `cef-server` (Rust 1.100.1/MSVC).
- 3 testes nativos: caminhos/tipos, descarte de sessão/invalidação de downloads e download HTTP com rejeição de pacote corrompido.
- 13 testes Node: configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada e leitura da versão SA-MP.
- Smoke real do Electron: bridge IPC, ausência de Node no renderer, sandbox/contextIsolation, configurações, favoritos, busca, cadastro e documentação.
- Smoke real do open.mp: GunGame, plugin CEF, filterscript compilado e consulta UDP.
- Revisão visual das capturas desktop — escopo visual, não certificação da integração no GTA.

**Não validado dentro do GTA.** Nenhuma instalação existente do GTA foi modificada nos testes. O roteiro manual obrigatório está em `docs/STATUS.md`.

## Como testar

1. `Iniciar-Servidor.bat` → deixar open.mp e recursos web abertos.
2. `Iniciar-Cliente.bat` → versão indicada por `PC/Windows/dist/current-release.json`.
3. Engrenagem: selecionar pasta do GTA com SA-MP suportado (R1/R3/0.3.DL R1) e instalar ASI Loader compatível separadamente.
4. Com o GTA fechado: **Instalar módulo CEF**.
5. Conectar em `127.0.0.1:7777` → `/cef`, `/fecharcef`, botão JS → Pawn, Esc.

Se aparecer ENOENT/icudtl.dat ou `EPERM/dxcompiler.dll`, feche o launcher antigo e reabra `Iniciar-Cliente.bat` após o empacotamento. Se o servidor estava aberto durante a compilação, feche-o e reinicie para aplicar o plugin de `pending-plugins`.

Distribua a pasta inteira do cliente: GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

## Limites conhecidos

- Sem cliente para outras plataformas nesta versão; foco total no Windows.
- HTTP sem autenticação e CEF com `no_sandbox = 1` para integração ao GTA: adequado a desenvolvimento confiável/LAN, não a internet pública ou conteúdo desconhecido. SHA-256 detecta corrupção, não autentica o servidor.
- Sem masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.
- Suporte ao SA-MP 0.3.7 R5 é **bloqueado por design** nesta versão.

## Créditos

open.mp v1.6.7.3218 (GunGame de NotUnlikeTheWaves e AmyrAhmady) · `samp-cef` de zottce (GPL-3.0, modificado) · CEF 150 · Electron 45.5.0 · Barlow/OFL · imagem do Unsplash. O módulo é modificação GPL-3.0: ao redistribuir binários, disponibilize o código-fonte correspondente e os scripts de compilação. Detalhes em `THIRD-PARTY.md`.
