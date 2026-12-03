# Samp Cef

<!-- impeccable:product-schema 1 -->

## Platform
web

Desktop Windows; a interface web roda em um aplicativo Electron, nao em um site publico.

## Stack
Confirmado pelo usuario: Electron para o launcher, open.mp como servidor compativel com SA-MP, Pawn para a gamemode e modulo CEF nativo separado para o GTA.

## Users
Jogadores de SA-MP e desenvolvedores de servidores que querem interfaces HTML, CSS e JavaScript controladas pela gamemode.

## Product Purpose
Entrar em servidores, pre-carregar suas interfaces no cliente, exibi-las por comandos da gamemode e descartar os dados ao desconectar.

## Capabilities and Constraints
- Primeira entrega para Windows; pastas Mobile e Linux permanecem intocadas.
- Arquivos web pertencem ao servidor. Renderizacao e entrada de teclado/mouse acontecem no cliente.
- Launcher nao substitui o modulo nativo dentro do GTA.
- Nao incluir GTA nem redistribuir uma copia do jogo.
- Ausencia de GTA e ferramentas de compilacao deve ser informada, nunca apresentada como validacao em jogo.
- Novos servidores precisam implementar o protocolo; nao existe deteccao magica de qualquer gamemode.

## Brand Commitments
Nome Samp Cef. Usuario pediu explicitamente UI semelhante ao FiveM e forneceu duas imagens de referencia: uma paisagem de por do sol magenta com palmeiras, cidade, helicoptero e roda-gigante; e a logo SAMP CEF com letras creme e assinatura rosa. A interface usa essa identidade sunset, com abas separadas para Inicio, Jogar, Servidores, Favoritos e Historico. Usar identidade propria, sem copiar logotipo de terceiros ou alegar afiliacao.

## Launcher Settings Workflow
Pasta do GTA e nome no jogo ficam exclusivamente na engrenagem. Na primeira abertura sem pasta configurada, mostrar GTA nao conectado. Cada tentativa de entrar sem uma pasta valida deve exibir uma notificacao recomendando configurar pela engrenagem, sem abrir configuracoes ou seletor de pasta automaticamente. O botao de entrar serve apenas para conectar.

## Evidence on Hand
Referencia visual fornecida no chat. Projeto inicial com pastas vazias. Nenhuma comunidade, estatistica de jogadores ou noticia externa confirmada; dados de demonstracao devem ser identificados.
