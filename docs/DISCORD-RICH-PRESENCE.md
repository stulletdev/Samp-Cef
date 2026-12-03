# Discord Rich Presence

O launcher possui integração com o Discord para exibir automaticamente:

| Momento | Detalhes | Estado |
|---|---|---|
| Launcher aberto | No launcher do Samp Cef | Escolhendo um servidor |
| Depois de clicar em Conectar | Entrando em um servidor | Nome do servidor |
| `gta_sa.exe` detectado | Jogando no servidor | Nome do servidor |
| GTA fechado | Volta ao lobby | Escolhendo um servidor |

O endereço/IP do servidor e o apelido do jogador **não são publicados**. A integração roda somente no processo principal do Electron; nenhuma API do Discord é exposta ao HTML do launcher.

## 1. Criar a aplicação no Discord

O Discord exige um Application ID real. O projeto não inventa nem compartilha o ID de outra aplicação.

1. Acesse <https://discord.com/developers/applications> com a conta responsável pelo projeto.
2. Clique em **New Application** e use o nome `Samp Cef` (ou o nome da sua distribuição).
3. Em **General Information**, copie o **Application ID**.
4. Opcional: em **Rich Presence → Art Assets**, envie a imagem da aplicação.
5. Se enviar a imagem, dê a ela uma chave simples, por exemplo `sampcef`, em letras minúsculas.

O Application ID **não é uma senha**. Mesmo assim, mantenha tokens de bot e Client Secret fora do projeto — esta integração não precisa deles.

## 2. Configurar o launcher

Edite `PC/Windows/launcher/discord-presence.json`:

```json
{
  "enabled": true,
  "clientId": "1577866394421166170",
  "largeImageKey": "logosampcef",
  "largeImageText": "Samp Cef"
}
```

- Se não criou uma imagem, deixe `largeImageKey` vazio (`""`). Os textos continuam funcionando.
- Para desativar para toda a distribuição, use `"enabled": false`.
- Depois de alterar o arquivo, recompile/empacote o launcher. Em desenvolvimento, basta reiniciar `npm start`.

Também é possível configurar na máquina/CI sem editar o arquivo:

```powershell
$env:SAMPCEF_DISCORD_CLIENT_ID = "123456789012345678"
$env:SAMPCEF_DISCORD_LARGE_IMAGE = "sampcef"
npm start
```

Para desativar temporariamente:

```powershell
$env:SAMPCEF_DISCORD_DISABLED = "1"
```

## 3. Como o estado é detectado

1. O launcher abre e registra `lobby`.
2. Após todas as validações de GTA, SA-MP, CEF e ASI Loader, o clique em Conectar registra `connecting`.
3. O launcher inicia `samp.exe` e consulta `tasklist.exe` a cada 2,5 segundos.
4. Ao encontrar `gta_sa.exe`, registra `playing` com o nome do servidor cadastrado.
5. Quando `gta_sa.exe` desaparece, volta ao lobby.
6. Se o GTA não abrir em 30 segundos, volta ao lobby.

Essa detecção confirma que o processo do GTA abriu, mas não confirma por protocolo que o spawn do jogador terminou. Para um estado como “Na seleção de personagem” seria necessário criar uma ponte autenticada do cliente nativo para o launcher; isso não é inferido nesta versão.

## 4. Arquivos envolvidos

```text
PC/Windows/launcher/
  discord-presence.json            configuração pública
  main.cjs                         transições e monitor do GTA
  lib/discord-presence.cjs         cliente RPC, reconexão e atividades
  tests/discord-presence.test.cjs  testes dos estados e privacidade
  package.json                     dependência discord-rpc
```

O cliente reconecta automaticamente se o Discord abrir depois do launcher ou reiniciar durante a sessão. Fechar o launcher remove a atividade. Se o Discord não estiver instalado/aberto, o launcher continua funcionando normalmente.

## 5. Testar

1. Abra o aplicativo desktop do Discord (não apenas o navegador).
2. Reinicie o launcher.
3. No Discord, abra seu perfil e confira “Jogando Samp Cef”.
4. Clique em Conectar: deve mudar para “Entrando em um servidor”.
5. Quando o GTA abrir: “Jogando no servidor” + nome da cidade.
6. Feche o GTA: deve voltar ao lobby em até alguns segundos.

Testes automatizados:

```powershell
cd PC/Windows/launcher
npm test
```

Os testes garantem que lobby/conexão/jogo são distintos, o endereço do servidor não aparece na atividade, o estado pendente é aplicado quando o Discord fica pronto e a configuração por ambiente funciona.

## 6. Solução de problemas

| Sintoma | Verificação |
|---|---|
| Nada aparece no perfil | Discord desktop aberto; `clientId` numérico correto; “Mostrar atividade atual” habilitado nas configurações de privacidade do Discord |
| Log diz “Rich Presence desativado” | `clientId` está vazio/inválido ou `enabled` está `false` |
| Texto aparece, imagem não | A chave de `largeImageKey` deve ser exatamente a chave publicada em Rich Presence → Art Assets; aguarde o processamento do Discord |
| Fica em “Entrando” | `gta_sa.exe` não abriu, tem nome diferente, ou o launcher não conseguiu executar `tasklist.exe` |
| Volta ao lobby enquanto joga | Confira se o processo real se chama `gta_sa.exe` |
| Discord abriu depois do launcher | Aguarde a reconexão automática (até 15 segundos) |
| Servidor errado aparece | O nome vem do item escolhido na lista do launcher; não vem do servidor remoto |

## Privacidade

- O recurso pode ser desativado com `enabled: false` ou `SAMPCEF_DISCORD_DISABLED=1`.
- Não publica IP, porta, apelido, ID Discord, quantidade de jogadores ou senha.
- Não usa bot, OAuth, Client Secret ou conta do usuário.
- A comunicação é local entre o launcher e o aplicativo desktop do Discord pelo IPC oficial da biblioteca `discord-rpc`.
