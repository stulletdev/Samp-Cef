# Arquitetura

```text
Pawn (GunGame + filterscript Samp Cef)
  ├─ cef-server / UDP 7779 ──> ASI → cef-client.dll → CEF → Direct3D9/GTA
  └─ cef/resources + shell ──> Node HTTP 7780 ──> manifesto + arquivos → RAM cliente

Launcher Electron (processo separado)
  ├─ consulta UDP do servidor
  ├─ preferências, favoritos, histórico
  ├─ instalação validada do runtime, com confirmação
  └─ samp.exe endereço:porta -nNome
```

O launcher não injeta código e não desenha sobre o GTA. O ASI Loader do jogador carrega `cef.asi`, que inicializa o módulo upstream integrado ao SA-MP/Direct3D9.

## Separação de responsabilidades

- **Servidor:** regras, permissões, eventos permitidos, geração do manifesto e fonte autoritativa das ações.
- **Cliente nativo:** bootstrap ancorado ao IP conectado, orçamento de download, integridade, origem por sessão e renderização.
- **Shell:** seleção de recurso pelo nome; iframe com scripts/same-origin, sem popups ou navegação externa; foco/fechamento.
- **Recurso web:** aparência e eventos de interface. Nunca conceder dinheiro, itens ou permissões com base apenas em uma mensagem JS.
- **Launcher:** descoberta manual, instalação e início do SA-MP. Não há uma lista global de servidores falsa nem autenticação fictícia.

## Ciclo da sessão

`sem suporte → handshake → bootstrap → download → verificação → pacote em RAM → shell pronto → interface chamada → desconexão → invalidação + descarte`

Uma geração monotônica identifica cada sessão. Downloads já iniciados conferem a geração antes de cada arquivo, e o evento final só instala o pacote se a sessão ainda for a mesma. Pedidos de bootstrap duplicados não criam threads ilimitadas. Uma falha libera o estado para uma futura tentativa; é preciso reconectar nesta versão do teste.

A liberação do corpo do pacote ocorre na desconexão. CEF fecha browsers de forma assíncrona: buffers de resposta já em uso podem viver até seus handlers/processos terminarem. Contextos incognito não gravam páginas/cookies em um perfil persistente; a nova sessão usa outra origem.

## Limites deliberados

256 arquivos, 8 MiB por arquivo, 64 MiB por pacote, manifesto de até 512 KiB, requisição com timeout de 10s e orçamento de download de aproximadamente 90s (+ requisição corrente). Pacotes grandes devem ser divididos em uma futura versão, sem baixar toda a cidade indiscriminadamente.

Nomes de arquivos ASCII: letras/números, `_`, `-`, `.` e `/`. Sem `..`, links, executáveis, scripts Pawn, senhas, caminhos absolutos ou arquivos ocultos publicados. O serviço lê um snapshot no início, garantindo consistência entre manifesto e arquivos. Reinicie após editar.
