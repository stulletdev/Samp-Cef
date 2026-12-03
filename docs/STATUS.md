# Estado da base de desenvolvimento

## Implementado

- Launcher Electron Windows, UI inspirada na referência FiveM, preferências, favoritos/histórico, cadastro manual, consulta UDP real e início via samp.exe.
- Apelido e caminho do GTA escolhidos na engrenagem são gravados em `HKCU\Software\SAMP` (`PlayerName` e `gta_sa_exe`) antes de abrir o jogo, pois o `samp.exe` ignora `-n` e usa o valor do registro.
- open.mp oficial e GunGame original; filterscript CEF e API Pawn separados.
- Manifesto automático, distribuição apenas dos arquivos web e validação de SHA-256/tamanho/caminhos.
- Extensão nativa de sessão em RAM, geração anti-corrida, contexto CEF incognito, bloqueios de navegação e descarte na desconexão.
- Exemplo de UI e eventos JS → Pawn.
- Sistema modular de UI: biblioteca compartilhada (`shared/ui.css`, `shared/ui.js`), módulos `hud`, `scoreboard` e `inventario`, canal genérico `sampcef:ui`, push de dados `sampcef:data` e API Pawn `sampcef_ui.inc` com roteamento de ações.
- Correções do cliente: transferência de referências de factory/contexto para a C API do CEF sem liberação duplicada; inicialização fora do mutex do gerenciador; proteção contra reentrada Win32/RenderWare; hook Present específico do R5-1 (`GUI::RefDevice = 0x26EB40`); metadados de inicialização em LocalAppData.
- Menu `pausa`: Esc opt-in, navegação Pausa/Atalhos/Sessão, tempos e dados reais do jogador, modo AFK controlado pelo Pawn, bloqueio/restauração de controles e saída apenas após confirmação do servidor. Sem invulnerabilidade; heartbeat com recuperação de falha e limpeza de estado nos callbacks de ciclo de vida.

## Validação

Validado nesta máquina em 2026-12-02:

- Compilação release Windows x86 de cef-client, cef-renderer, cef-loader e cef-server com Rust 1.100.1/MSVC.
- **23 testes unitários nativos** (21 do cliente + 2 de ABI/identificação): áudio, mouse, MIME, sessão/download/hash, proteção de reentrada, endereço de desenho R5 e Esc opt-in/repetição/timeout, além dos layouts x86 contra SAMP-API R5-1. O teste opcional de fingerprint da DLL real também passou com o caminho fornecido. O smoke opcional com CEF real é executado separadamente e bloqueia a publicação de `build-native.ps1 -Test` se falhar.
- **16 testes Node**: configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada, gravação do apelido/caminho no registro do SA-MP (com bloqueio em modo de teste) e leitura segura da versão SA-MP (R5 só é aceito com o fingerprint exato).
- **Smoke real do Electron**: bridge IPC, ausência de Node no renderer, sandbox/contextIsolation, configurações, favoritos, busca, cadastro e documentação.
- **Smoke isolado com Chromium real**: download do pacote atual (30 arquivos), navegação `sampcef://` em RAM, HTML com status 200, frame off-screen não uniforme e ida/volta nativo → shell → iframe de pausa → JavaScript → nativo. O teste reproduziu a falha de memória antes da correção de referências e passou após a correção; não substitui a checagem do desenho/foco dentro do GTA.
- **Smoke do menu de pausa no Electron**: dados, timers, heartbeat, tabs por teclado, botão de retorno e Esc aguardando confirmação, liberação de foco e layouts desktop/mobile. Evidências `pause-desktop.png` e `pause-mobile.png` em `.impeccable/review`.
- Fluxo sem GTA: aviso em toda tentativa de conexão, sem abrir modal ou seletor; pasta/nome acessíveis apenas pela engrenagem.
- Compatibilidade: leitura PE de `samp.dll` sem carregá-la. A build **R5-1** com SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2` é reconhecida como **experimental**; outras DLLs R5, R2 e R4 continuam bloqueadas antes de iniciar o jogo ou instalar o CEF.
- **Smoke real do open.mp**: carregamento da GunGame, plugin CEF, filterscript compilado e consulta UDP.
- **Teste manual inicial com a R5-1 do usuário**: abrir `samp.exe` após ajustar o registro permitiu entrar em `127.0.0.1:7777` como `Jogador`; o cliente registrou `samp_version=V037R5`, conexão CEF e pré-carregamento de 8 arquivos (5377 bytes) em RAM. Esse pré-carregamento não comprovava renderização; o problema de memória na criação do navegador foi reproduzido posteriormente no smoke isolado.
- **Teste dentro do GTA após a correção**: runtime `runtime-50c28804dd2c48b1987649ee30ca6d1d` instalado somente sobre arquivos CEF reconhecidos; entrada como `teste_te324` no servidor local, hook Present R5, navegador com status 200 e frame 1920×1080. `/cef` abriu a interface; clique no botão gerou a mensagem JavaScript → CEF → Pawn no chat; Esc fechou a interface e devolveu a tela do jogo. O processo permaneceu responsivo. Evidências em `.impeccable/review/r5-cef-open.png` e `r5-cef-escape.png`.
- Capturas e revisão visual da interface em desktop e mobile; revisão do launcher: `ship` no escopo visual, não uma certificação da integração no GTA.

**Renderização, clique JS → Pawn, `/cef` e Esc foram validados dentro do GTA.** Ainda faltam descarte em desconexão/troca de cidades, recuperação de falhas e testes prolongados com outros mods. O adaptador R5-1 continua experimental. Os smokes isolados não alteram o GTA; no teste manual local, apenas arquivos reconhecidos do módulo CEF foram atualizados, sem trocar o SA-MP nem outros mods.

O teste inicial dentro do GTA usou o serviço HTTP antigo (8 arquivos, apenas `welcome`). Para ativar a pausa, o usuário fechou o GTA e autorizou explicitamente o reinício apenas do servidor deste projeto e do serviço web da porta 7780. Os serviços agora entregam os 30 arquivos e o filterscript de pausa/AFK; os demais programas não foram encerrados. O launcher antigo deve ser fechado antes de abrir `Iniciar-Cliente.bat` para carregar a release mais recente.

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
