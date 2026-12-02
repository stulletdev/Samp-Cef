# Versões curtas para divulgação

Textos prontos para copiar. Todos em PT-BR, sem menção a suporte em outras plataformas (não entregues nesta versão) e sem prometer validação dentro do GTA.

## X / Twitter

> Acabei de abrir o **Samp Cef**: interfaces HTML/CSS/JS dentro do SA-MP, controladas pela gamemode em Pawn. Launcher Windows, servidor open.mp e módulo CEF nativo — o pacote web vai para a RAM na conexão e é descartado ao desconectar. É uma base de desenvolvimento: o launcher já está bonito e testado, a integração dentro do GTA ainda precisa do teste manual. Código, capturas e roteiro no GitHub 👇
> #SAMP #openMP #gamedev

## LinkedIn

> Estou publicando o **Samp Cef**, uma base de desenvolvimento para criar interfaces web controladas pela gamemode em SA-MP.
>
> A ideia: a gamemode em Pawn pede um recurso, o cliente baixa o pacote HTML/CSS/JS do servidor, valida com SHA-256, mantém em memória durante a sessão e descarta ao desconectar. O servidor continua decidindo as regras — um clique em JavaScript não concede itens nem permissões.
>
> O que já funciona nesta entrega: launcher Electron com consulta UDP real, favoritos e instalação validada do runtime; servidor open.mp oficial com GunGame original; filterscript separado com API `SC_Show`/`SC_Hide`; interface de exemplo com JS → Pawn; 3 testes nativos e 13 testes Node; smoke do Electron e do open.mp.
>
> O que ainda não foi feito: validação end-to-end dentro do GTA. Compilar não comprova funcionamento no jogo, e o roteiro manual está documentado. Também não há transporte autenticado nem sandbox do SO no módulo — é uma base para desenvolvimento confiável, não produção.
>
>Projeto independente, identidade própria e créditos/licenças preservados. Código, capturas e como começar no GitHub.

## Reddit (r/samp / r/gamedev / r/openmp)

**Título:** [Showcase] Samp Cef — interfaces HTML/CSS/JS dentro do SA-MP, controladas pela gamemode

**Corpo:**

> Venho mostrando uma base que montei para colocar interfaces web dentro do SA-MP sem painel separado.
>
> Como funciona: a gamemode (Pawn) chama `SC_Show(playerid, "inventario")`. O cliente nativo puxa o manifesto do servidor na porta do jogo + 3, valida SHA-256/tamanho/caminhos, pré-carrega os arquivos em RAM numa thread separada e renderiza num navegador CEF com contexto isolado. Na desconexão, geração invalida downloads atrasados e o pacote é descartado. Os arquivos da cidade não são gravados no disco.
>
> O repo já traz launcher Windows (Electron), servidor open.mp com GunGame original, filterscript separado, API Pawn, serviço HTTP de recursos, uma interface `welcome` de exemplo (botão JS → chat Pawn) e testes: 3 nativos + 13 Node + smokes do Electron e do open.mp.
>
> Sendo bem honesto: **não validei dentro do GTA ainda**. O smoke do open.mp e a revisão visual do launcher não provam foco/mouse/renderização no jogo. O README traz o roteiro manual para quem quiser testar num GTA limpo com ASI Loader e SA-MP 0.3.7 R1/R3 ou 0.3.DL R1. R5 está bloqueado, não suportado.
>
> Também não é produção: HTTP sem autenticação e CEF sem sandbox do SO. Serve para servidor confiável/LAN.
>
> O módulo nativo é modificação do samp-cef (GPL-3.0) — fonte, commit base e licenças preservados. Projeto sem vínculo com Cfx.re/Rockstar/SA-MP.
>
> Links: repo, capturas do launcher, arquitetura e estado de validação.

## Assinatura curta (opcional, para final de post)

> Samp Cef · v0.1.0 · base de desenvolvimento · Windows x64 + módulo x86 · independência e licenças preservadas.
