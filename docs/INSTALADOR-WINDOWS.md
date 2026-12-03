# Instalar o Samp Cef no Windows

Execute `PC\Windows\dist\installer\SampCef-Setup-0.1.0.exe`.
O instalador instala o cliente para o usuário atual, cria um atalho no menu
Iniciar e oferece um atalho na área de trabalho. O aplicativo aparece em
Configurações > Aplicativos, com opção de desinstalação.

As preferências ficam em `Documentos\Samp Cef\settings.json`: nome no jogo,
pasta do GTA, servidores, favoritos e histórico. A pasta Documentos é obtida
pelo Windows, inclusive quando redirecionada para o OneDrive.
No primeiro uso, as preferências antigas do launcher são copiadas automaticamente
se ainda não existir esse arquivo. A desinstalação preserva essas preferências.
Cache e dados internos do Electron continuam na pasta de dados do aplicativo.

O instalador inclui o runtime CEF, mas GTA e SA-MP devem estar instalados
separadamente. A instalação do módulo no GTA continua disponível pela engrenagem.

## Gerar uma nova versão

Com Inno Setup 6 instalado:

```powershell
powershell -ExecutionPolicy Bypass -File tools\build-installer.ps1
```

Ou informe `-Compiler "C:\caminho\ISCC.exe"`.
O comando recompila o launcher, publica o cliente atualizado usado por
`Iniciar-Cliente.bat` e gera o instalador. Alterar apenas os fontes não atualiza
um executável já publicado ou instalado; gere e instale uma nova versão.
