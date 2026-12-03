# Versões curtas para divulgação

Textos prontos para copiar. Todos em PT-BR, sem menção a suporte em outras plataformas (não entregues) e sem prometer o que ainda não foi validado.

## X / Twitter

> **Samp Cef** agora tem renderização confirmada dentro do GTA: `/cef` abre a interface, botão JS → Pawn aparece no chat e Esc devolve o jogo. Tem menu de pausa/AFK, HUD, placar e inventário, tudo HTML/CSS/JS enviado pelo servidor e mantido em RAM só durante a sessão. Base de desenvolvimento, Windows, módulo GPL-3.0. Código e capturas no GitHub 👇
> #SAMP #openMP #gamedev

## LinkedIn

> Atualizei o **Samp Cef**, minha base para interfaces web controladas pela gamemode em SA-MP.
>
> A novidade mais importante: **validei dentro do GTA**. Com a build R5-1 identificada, o `/cef` abriu a interface enviada pelo servidor, o clique no botão gerou a mensagem JavaScript → CEF → Pawn no chat, e Esc fechou tudo e devolveu a tela do jogo. O navegador ficou com HTTP 200 e frame 1920×1080.
>
> Também entrou o **menu de pausa/AFK**: o Pawn é a autoridade do estado, com heartbeat e recuperação por timeout, sem invulnerabilidade e sem pausar o mundo. Os módulos agora incluem HUD, placar, inventário e pausa, além do `welcome`.
>
> Nos testes: 23 unitários nativos (incluindo ABI contra SAMP-API R5-1), 16 testes Node, smoke com Chromium real e smoke do menu de pausa. O adaptador R5-1 segue **experimental**, e ainda falta validar descarte em desconexão, troca de cidades e sessões longas com outros mods.
>
> Projeto independente, GPL-3.0 preservado, sem vínculo com Cfx.re/Rockstar/SA-MP. Capturas e como começar no GitHub.

## Reddit (r/samp / r/gamedev / r/openmp)

**Título:** [Showcase] Samp Cef v0.1.0 — interfaces HTML/CSS/JS dentro do SA-MP, agora com teste real no jogo

**Corpo:**

> Já mostrei essa base antes; volto com atualizações.
>
> O que mudou: **teste dentro do GTA passou**. Build R5-1 específica (fingerprint exato), hook Present, `/cef` abriu a interface, clique no botão gerou a mensagem JavaScript → CEF → Pawn no chat e Esc fechou a interface. O pré-carregamento sozinho não provava renderização — tivemos um bug de posse de referência na C API do CEF que só apareceu no smoke isolado com Chromium real, e foi corrigido.
>
> Recursos novos: módulos `hud`, `scoreboard`, `inventario` e `pausa`, com biblioteca compartilhada e API Pawn modular. O menu de pausa/AFK é controlado pelo servidor (heartbeat, timeout, limpeza em morte/spawn/desconexão), não dá invulnerabilidade e só fecha após confirmação do Pawn. O atalho Esc depende de negociação `pause-v1`, então sem cliente/pacote compatível o Esc continua normal.
>
> Testes automatizados: 23 nativos (ABI R5-1, reentrada, sessão/download/hash, Esc opt-in), 16 Node, smoke com Chromium real e smoke do menu. Ainda não validei descarte em desconexão, troca de cidades e sessões com outros mods — R5-1 continua experimental.
>
> Como funciona: a gamemode chama `SC_Show`/`SC_UI_Show`, o cliente puxa o manifesto do servidor na porta do jogo + 3, valida SHA-256, pré-carrega em RAM numa thread separada e renderiza num navegador CEF com contexto isolado. Na desconexão o pacote é descartado. Arquivos da cidade não vão para o disco.
>
> O módulo é modificação do samp-cef (GPL-3.0), com fonte, commit base e licenças no repo. Projeto sem vínculo com Cfx.re/Rockstar/SA-MP.

## Assinatura curta (opcional)

> Samp Cef · v0.1.0 · base de desenvolvimento · Windows x64 + módulo x86 · independência e licenças preservadas.
