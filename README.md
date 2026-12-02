# Samp Cef

Base de desenvolvimento para interfaces **HTML + CSS + JavaScript no SA-MP**, com launcher Windows inspirado na organização visual do FiveM. Projeto independente, sem vínculo com Cfx.re, Rockstar Games ou os autores do SA-MP.

## Começar

1. Abra **`Iniciar-Servidor.bat`**. Deixe abertas as janelas do open.mp e dos recursos web.
2. Abra **`Iniciar-Cliente.bat`**. Ele usa a versão completa indicada por `PC/Windows/dist/current-release.json`, em `dist/builds/release-…/SampCef-win32-x64/SampCef.exe`.
3. Em **Configurações**, escolha sua pasta do GTA San Andreas com SA-MP instalado. Instale um **ASI Loader** compatível separadamente; o projeto não altera as DLLs originais do jogo.
4. Clique em **Instalar módulo CEF**, com o GTA fechado.
5. Entre na cidade de testes `127.0.0.1:7777`. Use **`/cef`** e **`/fecharcef`**. O botão da interface demonstra JS → Pawn.

**Distribua a pasta inteira do cliente**, não apenas o executável. O GTA, o SA-MP e o ASI Loader não estão incluídos. Não execute o launcher como administrador por padrão.

## O que está organizado

```text
Samp Cef/
  Iniciar-Cliente.bat
  Iniciar-Servidor.bat
  Compilar-Cliente.bat
  GamemodeTest/
    server/Server/           open.mp oficial, GunGame original e outras gamemodes
    filterscripts/          integração Pawn da cidade
    include/                API SC_Show / SC_Hide e API CEF upstream
    cef/
      shell/                navegador único que gerencia as interfaces
      resources/welcome/    exemplo HTML, CSS e JS
    resource-server/        distribuição HTTP dos recursos publicados
  PC/Windows/
    launcher/               código Electron, interface e testes
    native/upstream/        código Rust CEF adaptado, com histórico e licença
    native/packages/        pacotes CEF x86 completos e versionados
    native/current-runtime.json  referência ao pacote publicado
    dist/                   aplicativo Windows empacotado
  docs/                     arquitetura, protocolo, validação e limites
  tools/                    compilação, configuração e dependências locais
  Mobile/                   reservado; não implementado
  PC/LInux/                 reservado; não implementado
```

O servidor é **open.mp**, compatível com clientes SA-MP. Foi baixado da distribuição oficial, incluindo a gamemode **GunGame**. Os fontes originais permanecem intactos; o filterscript `sampcef` adiciona o modo CEF sem misturar transporte e regras do jogo.

### Se apareceu ENOENT / icudtl.dat

Feche o launcher antigo e reabra **`Iniciar-Cliente.bat`** depois que o empacotamento terminar. A geração agora usa pacotes completos e versionados, sem remover arquivos de um runtime em uso. A instalação verifica todos os hashes antes de escrever no GTA. Se uma instalação anterior foi interrompida, instale novamente: arquivos idênticos são aceitos, arquivos diferentes são preservados.

O executável também é gerado em uma **nova pasta por compilação**. Somente depois de copiar/validar o runtime, fontes e licenças, a referência à versão atual é atualizada. Isso evita o erro `EPERM/dxcompiler.dll` quando uma versão antiga estiver aberta. O app antigo não é encerrado automaticamente; feche-o para que `Iniciar-Cliente.bat` abra a versão nova, em vez de apenas focar a janela antiga.

Se o servidor estava aberto durante a compilação, feche-o e abra `Iniciar-Servidor.bat` para aplicar o plugin de `pending-plugins`. O script não encerra processos automaticamente.

### Pasta do GTA e nome do jogador

Essas opções ficam **somente na engrenagem**, no canto superior direito. Sem uma pasta válida, a tela mostra **GTA não conectado**. Cada tentativa de entrar em qualquer servidor apresenta uma notificação recomendando configurar a pasta; nunca abre o seletor ou as configurações automaticamente.

### SA-MP 0.3.7 R5 experimental e bloqueio do Windows

O módulo suporta **SA-MP 0.3.7 R1, R3, 0.3.DL R1** e reconhece **uma build específica de 0.3.7 R5-1** (`samp.dll` com SHA-256 `b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2`). Os endereços e layouts dessa build vêm da referência SAMP-API R5-1 e são cobertos por testes de ABI; o suporte é **experimental** até a validação dentro do jogo. Qualquer outra DLL R5 continua bloqueada, assim como R2 e R4.

O launcher lê a versão e o fingerprint de `samp.dll` sem executá-la e mostra o resultado nas configurações. A conexão só é liberada quando o arquivo corresponde exatamente ao perfil reconhecido. Não altera o SA-MP instalado nem ignora offsets incompatíveis. Se a sua R5 não for essa build, use uma **instalação separada** com R1, R3 ou 0.3.DL R1. Essa leitura é uma pré-checagem, não uma certificação de DLLs modificadas.

O aviso **Alterações não autorizadas bloqueadas** para `gta_sa.exe` é do Acesso controlado a pastas do Windows. Não é, por si só, uma confirmação de vírus. Confira a origem do jogo e o Histórico de proteção. Se a cópia for confiável, em Segurança do Windows → Proteção contra vírus e ameaças → Gerenciar proteção contra ransomware → Permitir um aplicativo pelo Acesso controlado a pastas, autorize **apenas o executável exato do GTA escolhido**. O launcher não muda essas opções. Não é necessário desativar o Defender nem excluir uma pasta inteira das verificações.

## Criar uma interface

O pacote em `GamemodeTest/cef` já traz um sistema modular. Cada interface é uma pasta independente em `cef/resources`:

```text
inventario/
  resource.json     título, entry e versão
  index.html        marcação, com <html data-module="inventario">
  style.css         estilos deste módulo
  app.js            renderização e eventos
```

`resource.json`:

```json
{ "title": "Inventário", "entry": "index.html", "version": "1.0.0" }
```

A pasta `cef/resources/shared` contém `ui.css` (tokens e componentes) e `ui.js` (ponte `SampCefUI`), incluídos pelos módulos com `../shared/...`. Ela **não** aparece como interface: só é registrado o diretório que possui `resource.json`.

Módulos já incluídos: `welcome` (`/cef`), `hud` (`/hud`, sem foco, atualizado a cada segundo), `scoreboard` (`/score`) e `inventario` (`/inv`). Esc fecha o módulo ativo.

Na integração Pawn, use a API em `GamemodeTest/include/sampcef_ui.inc`:

```pawn
#include <sampcef_ui>

public OnFilterScriptInit() { SC_UI_Init(); } // canal genérico sampcef:ui

SC_UI_Show(playerid, "inventario", json, true); // abre com dados
SC_UI_Send(playerid, json);                     // atualiza sem recarregar
SC_UI_Hide(playerid);

public SC_UI_Action(playerid, const module[], const action[], const payload[])
{
    // ready/open/close/select: a gamemode decide, o JS nunca autoriza nada.
}
```

Reinicie o serviço de recursos depois de editar os arquivos web e recompile o filterscript após mudanças em Pawn; reconecte para baixar o pacote atualizado. Os helpers são usados em `GamemodeTest/filterscripts/sampcef.pwn`, que mantém o estado de conexão e os callbacks. **Para mover a API à sua gamemode, mova também essa inicialização/callbacks e retire o filterscript**, evitando duas instâncias com o mesmo navegador. `SC_Ready` não é compartilhado entre AMXs.

O protocolo completo, o contrato de mensagens e o passo a passo para criar outro módulo estão em [`docs/UI-MODULES.md`](docs/UI-MODULES.md).

Use arquivos relativos. Scripts e estilos devem estar em arquivos, não em atributos/trechos inline. A política de segurança não permite CDN, páginas remotas, `eval`, formulários externos ou acesso aos arquivos do computador. Ampliações exigem revisão consciente do protocolo e da política.

## Como funciona

1. O cliente nativo detecta o suporte CEF pelo handshake com o plugin do servidor.
2. O Pawn pede o bootstrap `sampcef-package://bootstrap`.
3. O cliente usa **o IP real do servidor conectado** e a porta do jogo + 3 para buscar o manifesto.
4. O pacote é validado e pré-carregado em **RAM**, em uma thread separada do jogo.
5. Um navegador CEF com contexto isolado renderiza `sampcef://session-…/shell/index.html`.
6. A gamemode abre/fecha os recursos pelo sistema de eventos.
7. Desconectar/reconectar invalida downloads atrasados, descarta o pacote e fecha os navegadores. Ao fechar ou encerrar o processo, o sistema libera sua memória.

**Os arquivos HTML/CSS/JS das cidades não são salvos no disco pelo nosso gerenciador.** O runtime CEF, configurações do launcher, favoritos, histórico e logs são permanentes e não são “arquivos da cidade”. O Chromium pode manter metadados de runtime; perfis de navegação são incognito. Isso não é uma promessa de remoção forense de memória, paginação do Windows ou dumps.

## Requisitos

- Windows 10/11 x64 para o launcher; o módulo dentro do GTA é **x86**.
- GTA San Andreas compatível com seu SA-MP, instalação legítima, SA-MP e ASI Loader.
- Base CEF upstream declara suporte a **SA-MP 0.3.7 R1, R3 e 0.3.DL R1**. A build R5-1 com o fingerprint acima é um adaptador local **experimental**, validado por testes de layout, ainda pendente de teste end-to-end no jogo.
- Microsoft Visual C++ Redistributable **x86** para os módulos nativos.
- Node.js LTS para servidor de recursos e desenvolvimento; não é exigido para abrir o launcher empacotado.

## Compilar novamente

As ferramentas baixadas ficam **dentro do projeto**, sem mudar o PATH global:

```powershell
powershell -ExecutionPolicy Bypass -File tools/download-dependencies.ps1
powershell -ExecutionPolicy Bypass -File tools/prepare-native-toolchain.ps1
```

Instale Visual Studio Build Tools com **C++ x86** e Windows SDK. Dentro de `PC/Windows/native/upstream`:

```powershell
node scripts/download-cef.mjs --output third_party/cef
```

Depois, na raiz, execute **`Compilar-Cliente.bat`**. Ele compila cliente/plugin, gera o runtime e empacota o launcher. O download CEF usa SHA-256 fixado pelo upstream; não mistura binários antigos com o CEF moderno. A extração Windows usa 7-Zip e tar.

Somente launcher:

```powershell
cd PC/Windows/launcher
npm ci
npm start
npm test
```

## Rede e segurança

Por padrão os serviços escutam apenas **127.0.0.1**, sem anunciar o servidor publicamente:

| Porta | Protocolo | Uso |
|---|---|---|
| 7777 | UDP | Jogo SA-MP/open.mp |
| 7779 | UDP | Transporte CEF upstream (porta do jogo + 2) |
| 7780 | TCP/HTTP | Pacote web (porta do jogo + 3) |

O HTTP atual é **somente uma base de desenvolvimento confiável/LAN**. SHA-256 detecta corrupção, **não autentica um servidor nem protege contra alteração conjunta do manifesto e dos arquivos por um invasor na rede**. Antes de internet pública, implementar HTTPS autenticado/assinatura do manifesto, limites de tráfego por cliente e auditoria do componente nativo.

O upstream inicializa CEF com `no_sandbox = 1` para integração ao GTA. Os bloqueios de navegação, isolamento e CSP desta base são camadas adicionais, **não substituem o sandbox do sistema operacional**. Não use conteúdo de servidores desconhecidos em produção.

Leia [`docs/STATUS.md`](docs/STATUS.md) para distinguir compilação/testes automatizados de validação efetiva dentro do GTA. Créditos e obrigações de redistribuição em [`THIRD-PARTY.md`](THIRD-PARTY.md).
