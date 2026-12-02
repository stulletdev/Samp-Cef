# Estado da base de desenvolvimento

## Implementado

- Launcher Electron Windows, UI inspirada na referência FiveM, preferências, favoritos/histórico, cadastro manual, consulta UDP real e início via samp.exe.
- open.mp oficial e GunGame original; filterscript CEF e API Pawn separados.
- Manifesto automático, distribuição apenas dos arquivos web e validação de SHA-256/tamanho/caminhos.
- Extensão nativa de sessão em RAM, geração anti-corrida, contexto CEF incognito, bloqueios de navegação e descarte na desconexão.
- Exemplo de UI e eventos JS → Pawn.
- Sistema modular de UI: biblioteca compartilhada (`shared/ui.css`, `shared/ui.js`), módulos `hud`, `scoreboard` e `inventario`, canal genérico `sampcef:ui`, push de dados `sampcef:data` e API Pawn `sampcef_ui.inc` com roteamento de ações.

## Validação

Validado nesta máquina em 2026-12-02:

- Compilação release Windows x86 de cef-client, cef-renderer, cef-loader e cef-server com Rust 1.100.1/MSVC.
- **5 testes nativos + 1 ignorado**: caminhos/tipos, descarte de sessão/invalidação de downloads, download HTTP com rejeição de pacote corrompido, identificação estrita do R5 e ABI x86 conferida contra a referência SAMP-API R5-1. O teste ignorado só roda quando `SAMPCEF_R5_DLL` aponta para uma DLL fornecida explicitamente.
- **14 testes Node**: configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada e leitura segura da versão SA-MP (R5 só é aceito com o fingerprint exato).
- **Smoke real do Electron**: bridge IPC, ausência de Node no renderer, sandbox/contextIsolation, configurações, favoritos, busca, cadastro e documentação.
- Fluxo sem GTA: aviso em toda tentativa de conexão, sem abrir modal ou seletor; pasta/nome acessíveis apenas pela engrenagem.
- Compatibilidade: leitura PE de `samp.dll` sem carregá-la. A build **R5-1** com SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2` é reconhecida como **experimental**; outras DLLs R5, R2 e R4 continuam bloqueadas antes de iniciar o jogo ou instalar o CEF.
- **Smoke real do open.mp**: carregamento da GunGame, plugin CEF, filterscript compilado e consulta UDP.
- Capturas e revisão visual da interface em desktop e mobile; revisão do launcher: `ship` no escopo visual, não uma certificação da integração no GTA.

**Não validado dentro do GTA. Compilar e passar nos testes de ABI não comprovam funcionamento dentro do jogo.** O teste end-to-end exige GTA compatível, ASI Loader, revisão SA-MP suportada e checagem visual/interativa dentro da cidade. O adaptador R5-1 permanece experimental até esse teste. Nenhuma instalação existente do GTA foi modificada nos testes.

### Roteiro manual obrigatório

- Iniciar servidor + recursos; conferir carregamento do plugin sem `native not found`.
- Instalar em uma cópia limpa do GTA, com ASI Loader, SA-MP suportado (incluindo a build R5-1 experimental) e VC++ x86.
- Conectar; confirmar `/cef`, foco de mouse/teclado, Esc, botão JS e chat Pawn.
- Desconectar durante e depois do download; conferir descarte no log e ausência de arquivos HTML/CSS/JS de cidades no disco.
- Trocar entre duas cidades sem reiniciar o processo, verificando que recursos da primeira não ficam acessíveis.
- Repetir após fechamento inesperado, indisponibilidade HTTP e pacote corrompido.
- Testar redimensionamento, perda de foco, dispositivos diferentes e conflito com outros mods/overlays.

## Não entregue como produção

Sem cliente mobile/Linux, masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte de pacote autenticado. HTTP e CEF sem sandbox do SO tornam esta base inadequada a conteúdo não confiável na internet. Não há promessa de funcionar em qualquer revisão SA-MP; o R5-1 é um perfil experimental de fingerprint único.

O launcher não modifica o Defender/Acesso controlado a pastas nem troca a revisão do SA-MP do jogador automaticamente. A orientação para o bloqueio de gravação do Windows está no README.
