# Dependências e créditos

- **open.mp v1.6.7.3218**: https://github.com/openmultiplayer/open.mp/releases/tag/v1.6.7.3218. Servidor oficial Windows x86 com exemplos Pawn. Download SHA-256 registrado em `GamemodeTest/server/.upstream-installed`. GunGame foi criado por NotUnlikeTheWaves e AmyrAhmady; autoria preservada no fonte original. Consulte as licenças de cada componente e dos includes na distribuição.
- **samp-cef de zottce**: https://github.com/zottce/samp-cef. Licença **GPL-3.0**, preservada em `PC/Windows/native/upstream/LICENSE`. Commit base em `PC/Windows/native/UPSTREAM_COMMIT.txt`. Alterações locais: pacote por sessão em RAM, verificação de arquivos, descarte na desconexão, contexto incognito, bloqueios de navegação/recursos, extração CEF no Windows, adaptador R5-1, proteção contra reentrada/bloqueios dos hooks e metadados CEF em LocalAppData. Não é uma implementação nativa escrita do zero.
- **Chromium Embedded Framework 150**: versão e SHA-256 fixados em `cef-distribution.json`. O pacote preserva `LICENSE.txt` e `CREDITS.html` do CEF. Codecs proprietários não são adicionados.
- **Electron** e **@electron/packager**: versões fixadas no `package-lock.json`; consulte licenças no pacote e no npm.
- **discord-rpc 4.0.1** (discordjs/RPC): cliente local de Rich Presence, licença **MIT**, versão fixada no `package-lock.json`. Discord é marca de seus respectivos proprietários; o projeto não é afiliado nem usa bot/token/Client Secret.
- **Microsoft.DXSDK.D3DX 9.29.952.8**: pacote NuGet oficial Microsoft, biblioteca de importação e runtime D3DX9 x86. Consulte a licença do pacote em `tools/toolchains/d3dx`; preserve-a ao redistribuir o runtime.
- **Barlow / Barlow Condensed**, Jeremy Tribby: SIL Open Font License, em `PC/Windows/launcher/src/assets/FONT-LICENSE.txt`. Fontes hospedadas localmente, sem chamadas Google Fonts no aplicativo.
- Paisagem ilustrativa do **Unsplash**, origem e licença em `PC/Windows/launcher/src/assets/SOURCES.md`. Não é screenshot do GTA.

## Distribuição do módulo nativo

O módulo é uma modificação de software GPL-3.0. Ao redistribuir seus binários, disponibilize o **código-fonte correspondente das modificações e scripts de compilação**, preserve autoria e licença e cumpra os termos GPL-3.0. O fonte disponível nesta pasta faz parte da entrega local; não publique somente os binários retirando essa obrigação. O script de release inclui um arquivo de fontes correspondente para facilitar a distribuição.

O nome e a organização visual do launcher são próprios; não usa logotipos FiveM, Cfx.re ou Rockstar. Nenhuma cópia de GTA San Andreas, SA-MP ou ASI Loader é redistribuída aqui.
