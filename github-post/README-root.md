# Samp Cef

![Windows](https://img.shields.io/badge/Windows-x64%20%2F%20x86-171c26?style=flat-square)
[![Versão](https://img.shields.io/badge/version-0.1.0-c82b5f?style=flat-square)](github-post/RELEASE-NOTES.md)
[![Estado](https://img.shields.io/badge/status-base%20de%20desenvolvimento-89c7a6?style=flat-square)](docs/STATUS.md)
[![Licença do módulo](https://img.shields.io/badge/native-GPL--3.0-353b49?style=flat-square)](THIRD-PARTY.md)

**Interfaces HTML + CSS + JavaScript dentro do SA-MP, controladas pela gamemode.**

Samp Cef é uma base de desenvolvimento com launcher Windows, servidor open.mp e um módulo CEF nativo que renderiza interfaces no GTA. O servidor baixa o pacote web na conexão, o cliente mantém os arquivos em memória durante a sessão e descarta tudo ao desconectar. Projeto independente — sem vínculo com Cfx.re, Rockstar Games, os autores do SA-MP ou outra comunidade.

> Leia com atenção: as capturas abaixo mostram o **launcher**, não a renderização dentro do jogo. A integração end-to-end no GTA ainda não foi validada nesta máquina. Veja [`docs/STATUS.md`](docs/STATUS.md).

---

## A interface

![Launcher Samp Cef — tela Início](github-post/assets/launcher-desktop.png)

*Tela Início: navegação no topo, bloco Jogar, servidor em destaque e coluna de status do cliente (prévia visual da versão de desenvolvimento).*

![Tela Servidores com consulta UDP real](github-post/assets/launcher-servidores.png)

*Tela Servidores: busca, cadastro manual, favoritos, consulta UDP real e aviso honesto quando o GTA não está configurado — a configuração fica apenas na engrenagem.*

![Estado de compatibilidade do SA-MP](github-post/assets/launcher-estado-samp.png)

*Leitura segura da versão do `samp.dll`: revisões incompatíveis são identificadas e bloqueadas antes de iniciar o jogo.*

---

## Começar

1. Abra **`Iniciar-Servidor.bat`**. Deixe abertas as janelas do open.mp e dos recursos web.
2. Abra **`Iniciar-Cliente.bat`**. Ele usa a versão completa indicada por `PC/Windows/dist/current-release.json`.
3. Em **Configurações** (engrenagem), escolha sua pasta do GTA com SA-MP instalado. Instale um **ASI Loader** compatível separadamente; o projeto não altera as DLLs originais do jogo.
4. Com o GTA fechado, clique em **Instalar módulo CEF**.
5. Entre em `127.0.0.1:7777`. Use **`/cef`** e **`/fecharcef`**. O botão da interface demonstra JS → Pawn.

Distribua a **pasta inteira do cliente**, não apenas o executável. GTA, SA-MP e ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

**Compatibilidade:** o módulo não suporta SA-MP **0.3.7 R5**. Use uma instalação separada com **0.3.7 R1, R3 ou 0.3.DL R1** e selecione-a na engrenagem. O aviso "Alterações não autorizadas bloqueadas" vem do Acesso controlado a pastas do Windows — a orientação para autorizar apenas o executável exato do GTA está no README raiz.

---

## Criar uma interface

Crie uma pasta em `GamemodeTest/cef/resources`, por exemplo `inventario/`, com `resource.json`, `index.html`, `style.css` e `app.js`:

```json
{ "title": "Inventário", "entry": "index.html", "version": "1.0.0" }
```

```pawn
SC_Show(playerid, "inventario", true);
SC_Hide(playerid);
```

Reinicie o serviço de recursos depois de editar os arquivos e reconecte para baixar o pacote atualizado. Use arquivos relativos, sem CDN, páginas remotas, `eval`, formulários externos ou acesso aos arquivos do computador. Os helpers vivem no filterscript `GamemodeTest/filterscripts/sampcef.pwn`; se mover a API para sua gamemode, mova também a inicialização e os callbacks e retire o filterscript — `SC_Ready` não é compartilhado entre AMXs.

---

## Arquitetura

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

`sem suporte → handshake → bootstrap → download → verificação → pacote em RAM → shell pronto → interface chamada → desconexão → invalidação + descarte`

Os arquivos HTML/CSS/JS das cidades não são salvos no disco pelo gerenciador. Runtime CEF, configurações, favoritos, histórico e logs são permanentes e não são "arquivos da cidade".

---

## Estado e limites

- **Validado em 2026-12-02:** compilação release x86, 3 testes nativos, 13 testes Node, smoke do Electron e smoke do open.mp (GunGame + plugin + filterscript + consulta UDP).
- **Não validado dentro do GTA.** Compilar não comprova funcionamento no jogo; o roteiro manual está em [`docs/STATUS.md`](docs/STATUS.md).
- Portas padrão em `127.0.0.1`: 7777/UDP (jogo), 7779/UDP (CEF), 7780/TCP (pacote web).
- HTTP sem autenticação e CEF sem sandbox do SO: base para desenvolvimento confiável/LAN, não para conteúdo desconhecido na internet.
- Sem masterlist global, conta online, atualização automática, anti-cheat, instalador assinado ou transporte autenticado.

---

## Estrutura

```text
Iniciar-Cliente.bat / Iniciar-Servidor.bat / Compilar-Cliente.bat
GamemodeTest/
  server/            open.mp oficial + GunGame original
  filterscripts/     integração Pawn (SC_Show / SC_Hide)
  cef/shell/         navegador único das interfaces
  cef/resources/     exemplo welcome (HTML, CSS, JS)
  resource-server/   distribuição HTTP do manifesto e arquivos
PC/Windows/
  launcher/          Electron, interface e testes
  native/upstream/   código Rust CEF adaptado, histórico e licença
  native/packages/   pacotes CEF x86 versionados
  dist/              aplicativo Windows empacotado
docs/                arquitetura e estado de validação
tools/               compilação, configuração e dependências locais
```

---

## Créditos e licenças

open.mp v1.6.7.3218 (GunGame de NotUnlikeTheWaves e AmyrAhmady) · `samp-cef` de zottce, **GPL-3.0**, modificado nesta base · Chromium Embedded Framework 150 (SHA-256 fixado) · Electron e @electron/packager · Microsoft.DXSDK.D3DX · Barlow / Barlow Condensed (OFL) · paisagem ilustrativa do Unsplash.

O módulo nativo é uma modificação GPL-3.0: ao redistribuir binários, disponibilize o código-fonte das alterações e os scripts de compilação, preservando autoria e licença. Detalhes em [`THIRD-PARTY.md`](THIRD-PARTY.md). Nenhuma cópia de GTA San Andreas, SA-MP ou ASI Loader é redistribuída aqui.

**Para o post completo de anúncio, release notes e versões para redes, veja [`github-post/`](github-post/POST.md).**

