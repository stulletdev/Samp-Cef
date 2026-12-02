# Samp Cef — interfaces web dentro do SA-MP, controladas pela gamemode

> **v0.1.0 · Windows x64 (launcher) + módulo x86 (jogo) · base de desenvolvimento**
>
> Projeto independente. Sem vínculo com Cfx.re, Rockstar Games, os autores do SA-MP ou qualquer outra comunidade. O nome e a identidade visual são próprios.

E se a interface de um servidor SA-MP pudesse ser feita com **HTML, CSS e JavaScript**, enviada pelo servidor na hora da conexão, exibida dentro do jogo e controlada pela gamemode em Pawn? É isso que o **Samp Cef** propõe — e esta é a primeira base funcional, pronta para você testar e construir em cima.

Não é um clone de FiveM, nem um painel web separado: é um **launcher Windows para entrar em servidores**, um **servidor open.mp com integração CEF** e um **módulo nativo que renderiza a interface dentro do GTA**.

---

## A ideia em uma frase

A gamemode manda mostrar um recurso; o cliente baixa o pacote web do servidor, guarda os arquivos **em memória durante a sessão**, renderiza com CEF e descarta tudo ao desconectar. O servidor continua sendo a fonte autoritativa das regras — um clique em JavaScript **não** dá dinheiro, item ou permissão sozinho.

---

## Demonstração da interface

O launcher Electron usa uma paisagem urbana escura, painéis grafite, ações em framboesa e tipografia Barlow — uma atmosfera de entrada de jogo, com identidade própria.

![Launcher Samp Cef — tela Início](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-desktop.png)

*A tela Início: navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente. A captura é uma prévia visual da versão de desenvolvimento; para conectar de verdade é preciso abrir o aplicativo.*

![Tela Servidores com consulta UDP real](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-servidores.png)

*A tela Servidores: busca, cadastro manual, favoritos e consulta UDP real com nome/endereço, jogadores e latência. Sem pasta do GTA configurada, a conexão avisa pela engrenagem — o launcher nunca abre o seletor automaticamente.*

![Estado honesto de compatibilidade do SA-MP](https://raw.githubusercontent.com/stulletdev/Samp-Cef/main/github-post/assets/launcher-estado-samp.png)

*Os estados são literais: a versão do `samp.dll` é lida sem executar a DLL, e revisões incompatíveis (como 0.3.7 R5) são identificadas e bloqueadas antes de iniciar o jogo ou instalar o módulo.*

---

## O que já existe nesta base

- **Launcher Windows** (Electron): entrar em servidores, favoritos, histórico, cadastro manual, consulta UDP, configurações na engrenagem e instalação validada do runtime CEF.
- **Servidor open.mp oficial v1.6.7.3218** com GunGame original preservada e um filterscript `sampcef` separado para a integração — transporte e regras do jogo não ficam misturados.
- **API Pawn** `SC_Show` / `SC_Hide` para abrir e fechar recursos pelo nome.
- **Distribuição de recursos**: manifesto automático, SHA-256, limites de tamanho/caminho e snapshot consistente no serviço HTTP local.
- **Núcleo nativo CEF**: bootstrap ancorado ao IP do servidor conectado, download em thread separada, pacote pré-carregado em RAM, contexto incognito, bloqueios de navegação e descarte na desconexão.
- **Exemplo pronto**: uma interface `welcome` com HTML/CSS/JS que demonstra JS → Pawn (botão "Enviar evento ao servidor", resposta no chat) e fechamento com Esc.
- **Tooling local**: dependências, toolchains e downloads ficam dentro do projeto, sem mexer no PATH global.

---

## Como funciona

```text
Pawn (gamemode + filterscript Samp Cef)
  ├─ cef-server / UDP 7779 ──> ASI → cef-client.dll → CEF → Direct3D9/GTA
  └─ cef/resources + shell ──> Node HTTP 7780 ──> manifesto + arquivos → RAM do cliente

Launcher Electron (processo separado)
  ├─ consulta UDP do servidor
  ├─ preferências, favoritos e histórico
  ├─ instalação validada do runtime, com confirmação
  └─ samp.exe endereço:porta -nNome
```

1. O cliente nativo detecta suporte CEF pelo handshake com o plugin do servidor.
2. O Pawn pede o bootstrap `sampcef-package://bootstrap`.
3. O cliente usa o **IP real do servidor conectado** e a porta do jogo + 3 para buscar o manifesto.
4. O pacote é validado e pré-carregado em **RAM**, em uma thread separada da thread do jogo.
5. Um navegador CEF com contexto isolado renderiza `sampcef://session-…/shell/index.html`.
6. A gamemode abre e fecha recursos pelo sistema de eventos.
7. Desconectar invalida downloads atrasados, descarta o pacote e fecha os navegadores.

Os arquivos HTML/CSS/JS das cidades **não são gravados no disco pelo gerenciador**. Runtime CEF, configurações do launcher, favoritos, histórico e logs são permanentes — e não são "arquivos da cidade". Perfis de navegação são incognito. Isso não é uma promessa de remoção forense de memória, paginação do Windows ou dumps.

---

## Começando em 5 passos

1. Abra **`Iniciar-Servidor.bat`** e deixe as janelas do open.mp e dos recursos web abertas.
2. Abra **`Iniciar-Cliente.bat`** — ele usa a versão indicada por `PC/Windows/dist/current-release.json`.
3. Em **Configurações** (engrenagem), escolha a pasta do GTA com SA-MP instalado. Instale um **ASI Loader** compatível separadamente; o projeto não altera as DLLs originais do jogo.
4. Com o GTA fechado, clique em **Instalar módulo CEF**. A instalação verifica todos os hashes antes de escrever no GTA.
5. Entre em `127.0.0.1:7777`. Use **`/cef`** e **`/fecharcef`**. O botão da interface demonstra JS → Pawn.

**Distribua a pasta inteira do cliente**, não apenas o executável. GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

O módulo atual **não suporta SA-MP 0.3.7 R5**. Use uma instalação separada com **0.3.7 R1, R3 ou 0.3.DL R1** e selecione-a na engrenagem. O aviso "Alterações não autorizadas bloqueadas" é do Acesso controlado a pastas do Windows, não uma confirmação de vírus — a orientação para autorizar apenas o executável exato do GTA está no README do repositório.

---

## Crie sua primeira interface

Crie uma pasta em `GamemodeTest/cef/resources`, por exemplo `inventario/`, com `resource.json`, `index.html`, `style.css` e `app.js`:

```json
{ "title": "Inventário", "entry": "index.html", "version": "1.0.0" }
```

```pawn
SC_Show(playerid, "inventario", true);
SC_Hide(playerid);
```

Reinicie o serviço de recursos depois de editar os arquivos e reconecte para baixar o pacote atualizado. Use arquivos relativos; scripts e estilos devem estar em arquivos, não inline. A política não permite CDN, páginas remotas, `eval`, formulários externos nem acesso aos arquivos do computador.

> Nesta base, os helpers são usados no filterscript `GamemodeTest/filterscripts/sampcef.pwn`, que mantém estado de conexão e callbacks. Para mover a API para sua gamemode, mova também essa inicialização/callbacks e retire o filterscript — evitando duas instâncias com o mesmo navegador. `SC_Ready` não é compartilhado entre AMXs.

---

## Estado real do projeto (sem exageros)

Validado nesta máquina em **2026-12-02**:

- Compilação release Windows x86 de `cef-client`, `cef-renderer`, `cef-loader` e `cef-server` com Rust 1.100.1/MSVC.
- **3 testes nativos**: caminhos/tipos, descarte de sessão e invalidação de downloads, download HTTP com rejeição de pacote corrompido.
- **13 testes Node**: configuração, validação de entrada, preservação de mods, hashes, manifesto, serviço HTTP, publicação versionada e leitura segura da versão SA-MP.
- Smoke real do Electron: bridge IPC, ausência de Node no renderer, sandbox/contextIsolation, configurações, favoritos, busca, cadastro e documentação.
- Smoke real do open.mp: GunGame, plugin CEF, filterscript compilado e consulta UDP.
- Revisão visual das capturas desktop e dos estados de configuração — **escopo visual, não certificação da integração no GTA**.

**Não validado dentro do GTA. Compilar não comprova funcionamento dentro do jogo.** O teste end-to-end exige GTA compatível, ASI Loader, revisão SA-MP suportada e checagem visual/interativa dentro da cidade. Nenhuma instalação existente do GTA foi modificada nos testes.

O roteiro manual obrigatório está em `docs/STATUS.md`: conectar, conferir `/cef`, foco de mouse/teclado, Esc, botão JS, chat Pawn, desconectar durante e depois do download, trocar entre duas cidades, repetir após fechamento inesperado e testar conflito com outros mods/overlays.

---

## Limites que assumimos de propósito

- Primeira entrega para **Windows**; não há cliente para outras plataformas nesta versão.
- 256 arquivos, 8 MiB por arquivo, 64 MiB por pacote, manifesto de até 512 KiB, timeout de 10 s e orçamento de download de ~90 s.
- Nomes de arquivos ASCII (letras, números, `_`, `-`, `.`, `/`); sem `..`, links, executáveis, scripts Pawn, senhas ou caminhos absolutos publicados.
- Portas padrão, escutando apenas `127.0.0.1`: **7777/UDP** (jogo), **7779/UDP** (transporte CEF), **7780/TCP** (pacote web).
- O HTTP atual é base de desenvolvimento confiável/LAN. SHA-256 detecta corrupção, **não autentica um servidor nem protege contra alteração conjunta do manifesto e dos arquivos por um invasor na rede**. Antes de internet pública: HTTPS autenticado/assinatura do manifesto, limites de tráfego por cliente e auditoria do componente nativo.
- O upstream inicializa CEF com `no_sandbox = 1` para integração ao GTA. Os bloqueios de navegação, isolamento e CSP são camadas adicionais, **não substituem o sandbox do sistema operacional**. Não use conteúdo de servidores desconhecidos em produção.
- Não entregue como produção: masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.

---

## Stack e créditos

| Camada | Tecnologia |
|---|---|
| Launcher | Electron 45.5.0 + @electron/packager 20.3.1, interface em HTML/CSS/JS |
| Servidor | open.mp v1.6.7.3218, Pawn (GunGame original preservada) |
| Módulo nativo | Rust 1.100.1 / MSVC, base `samp-cef` de zottce (GPL-3.0) |
| Renderização | Chromium Embedded Framework 150 (SHA-256 fixado) |
| Interface web | HTML + CSS + JavaScript, Barlow / Barlow Condensed (OFL) |

O módulo é uma **modificação de software GPL-3.0**: ao redistribuir binários, disponibilize o código-fonte correspondente das alterações e os scripts de compilação, preserve autoria e licença. O commit base, as alterações locais e as licenças estão documentados em `THIRD-PARTY.md` e `PC/Windows/native/upstream/`. Nenhuma cópia de GTA San Andreas, SA-MP ou ASI Loader é redistribuída aqui.

---

## Quer testar / contribuir?

- Roteiro de instalação e primeiros passos: `README.md`
- Arquitetura e protocolo: `docs/ARCHITECTURE.md`
- O que foi validado e o que falta: `docs/STATUS.md`
- Identidade visual: `DESIGN.md`
- Créditos e obrigações de licença: `THIRD-PARTY.md`

Issues e pull requests são bem-vindos — especialmente para o roteiro manual dentro do GTA, relatando versão do jogo, revisão do SA-MP, ASI Loader, componentes instalados e logs. **Não abra issue pedindo suporte ao SA-MP 0.3.7 R5: ele é bloqueado por design nesta versão.**

> Este é um projeto de desenvolvimento. Capturas mostram a interface do launcher; elas não são evidência de renderização dentro do GTA.
