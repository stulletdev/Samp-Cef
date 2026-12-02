// Camada CEF separada: as gamemodes originais baixadas continuam intactas.
#define FILTERSCRIPT
#include <open.mp>
#include "build_config.inc"
#include <sampcef>
#include <sampcef_ui>

#define MODULE_WELCOME "welcome"
#define MODULE_HUD     "hud"
#define MODULE_SCORE   "scoreboard"
#define MODULE_INV     "inventario"

forward SC_UI_Tick();

public OnFilterScriptInit()
{
    #if defined SAMPCEF_ENABLED
        print("[Samp Cef] Modulo nativo habilitado. Recursos HTTP: porta do jogo + 3.");
        cef_subscribe("sampcef:ready", "SC_OnReady");
        cef_subscribe("sampcef:close", "SC_OnClose");
        cef_subscribe("sampcef:hello", "SC_OnHello");
        cef_subscribe("sampcef:error", "SC_OnError");
        SC_UI_Init();
        SetTimer("SC_UI_Tick", 1000, true);
    #else
        print("[Samp Cef] Modo sem CEF. Compile o cliente/plugin para habilitar as interfaces.");
    #endif
    return 1;
}

public OnPlayerConnect(playerid)
{
    SC_UI_Reset(playerid);
    SendClientMessage(playerid, 0xEC80A6FF, "Samp Cef: /cef, /hud, /score e /inv. Esc fecha a interface.");
    return 1;
}

public OnPlayerDisconnect(playerid, reason)
{
    #pragma unused reason
    SC_UI_Reset(playerid);
    return 1;
}

/* --------------------------- Dados por modulo ----------------------------- */

stock BuildHudData(playerid, buffer[], size)
{
    new Float:health, Float:armour, name[24], online = 0;
    GetPlayerHealth(playerid, health);
    GetPlayerArmour(playerid, armour);
    GetPlayerName(playerid, name, sizeof(name));
    for (new i = 0; i < MAX_PLAYERS; i++) if (IsPlayerConnected(i)) online++;

    SC_UI_JsonBegin(buffer);
    SC_UI_JsonAddString(buffer, size, "name", name);
    SC_UI_JsonAddInt(buffer, size, "health", floatround(health));
    SC_UI_JsonAddInt(buffer, size, "armour", floatround(armour));
    SC_UI_JsonAddInt(buffer, size, "money", GetPlayerMoney(playerid));
    SC_UI_JsonAddInt(buffer, size, "online", online);
    SC_UI_JsonEnd(buffer, size);
}

stock BuildScoreData(buffer[], size)
{
    new list[640], row[256], name[24];
    SC_UI_ArrayBegin(list);
    for (new i = 0; i < MAX_PLAYERS; i++)
    {
        if (!IsPlayerConnected(i)) continue;
        GetPlayerName(i, name, sizeof(name));
        SC_UI_JsonBegin(row);
        SC_UI_JsonAddString(row, sizeof(row), "name", name);
        SC_UI_JsonAddInt(row, sizeof(row), "score", GetPlayerScore(i));
        SC_UI_JsonAddInt(row, sizeof(row), "ping", GetPlayerPing(i));
        SC_UI_JsonEnd(row, sizeof(row));
        SC_UI_ArrayAdd(list, sizeof(list), row);
    }
    SC_UI_ArrayEnd(list, sizeof(list));

    SC_UI_JsonBegin(buffer);
    SC_UI_JsonAddRaw(buffer, size, "players", list);
    SC_UI_JsonEnd(buffer, size);
}

stock BuildInventoryData(buffer[], size)
{
    new items[512], row[200];
    SC_UI_ArrayBegin(items);
    SC_UI_JsonBegin(row);
    SC_UI_JsonAddInt(row, sizeof(row), "slot", 1);
    SC_UI_JsonAddString(row, sizeof(row), "name", "Capacete");
    SC_UI_JsonAddString(row, sizeof(row), "icon", "*");
    SC_UI_JsonEnd(row, sizeof(row));
    SC_UI_ArrayAdd(items, sizeof(items), row);

    SC_UI_JsonBegin(row);
    SC_UI_JsonAddInt(row, sizeof(row), "slot", 3);
    SC_UI_JsonAddString(row, sizeof(row), "name", "Arma");
    SC_UI_JsonAddString(row, sizeof(row), "icon", "+");
    SC_UI_JsonEnd(row, sizeof(row));
    SC_UI_ArrayAdd(items, sizeof(items), row);

    SC_UI_JsonBegin(row);
    SC_UI_JsonAddInt(row, sizeof(row), "slot", 6);
    SC_UI_JsonAddString(row, sizeof(row), "name", "Kit medico");
    SC_UI_JsonAddString(row, sizeof(row), "icon", "#");
    SC_UI_JsonEnd(row, sizeof(row));
    SC_UI_ArrayAdd(items, sizeof(items), row);
    SC_UI_ArrayEnd(items, sizeof(items));

    SC_UI_JsonBegin(buffer);
    SC_UI_JsonAddString(buffer, size, "title", "Mochila de testes");
    SC_UI_JsonAddRaw(buffer, size, "items", items);
    SC_UI_JsonEnd(buffer, size);
}

stock OpenModule(playerid, const module[], bool:focused = true)
{
    new buffer[SC_UI_DATA_SIZE];
    if (!strcmp(module, MODULE_HUD, true)) BuildHudData(playerid, buffer, sizeof(buffer));
    else if (!strcmp(module, MODULE_SCORE, true)) BuildScoreData(buffer, sizeof(buffer));
    else if (!strcmp(module, MODULE_INV, true)) BuildInventoryData(buffer, sizeof(buffer));
    else { buffer[0] = '{'; buffer[1] = '}'; buffer[2] = '\0'; }

    new shown = SC_UI_Show(playerid, module, buffer, focused);
    if (!shown) SendClientMessage(playerid, 0xFFD5A0FF, "CEF ainda nao esta pronto. Instale o cliente ou aguarde o pre-carregamento.");
    return shown;
}

public OnPlayerCommandText(playerid, cmdtext[])
{
    if (!strcmp(cmdtext, "/cef", true)) { OpenModule(playerid, MODULE_WELCOME); return 1; }
    if (!strcmp(cmdtext, "/fecharcef", true)) { SC_UI_Hide(playerid); return 1; }
    if (!strcmp(cmdtext, "/hud", true))
    {
        if (SC_UI_IsShowing(playerid, MODULE_HUD)) { SC_UI_Hide(playerid); return 1; }
        OpenModule(playerid, MODULE_HUD, false);
        return 1;
    }
    if (!strcmp(cmdtext, "/score", true)) { OpenModule(playerid, MODULE_SCORE); return 1; }
    if (!strcmp(cmdtext, "/inv", true)) { OpenModule(playerid, MODULE_INV); return 1; }
    return 0;
}

/* ------------------------ Acoes vindas da interface ----------------------- */

public SC_UI_Action(playerid, const module[], const action[], const payload[])
{
    #pragma unused module
    if (!strcmp(action, "open", true))
    {
        new target[SC_UI_MODULE_SIZE];
        if (SC_UI_ReadString(payload, "module", target, sizeof(target))) OpenModule(playerid, target);
        return 1;
    }
    if (!strcmp(action, "close", true))
    {
        SC_UI_Hide(playerid);
        return 1;
    }
    if (!strcmp(action, "select", true))
    {
        new slot[16];
        if (SC_UI_ReadString(payload, "slot", slot, sizeof(slot)))
        {
            new message[96];
            format(message, sizeof(message), "Slot %s selecionado. O servidor valida a acao antes de qualquer efeito.", slot);
            SendClientMessage(playerid, 0x9CDDBAFF, message);
        }
        return 1;
    }
    return 0;
}

#if defined SAMPCEF_ENABLED
public OnCefInitialize(player_id, success)
{
    if (!IsPlayerConnected(player_id)) return 1;
    SC_UI_Reset(player_id);
    if (!success) { SendClientMessage(player_id, 0xFFD5A0FF, "Cliente CEF nao detectado. Voce pode continuar jogando sem interfaces web."); return 1; }
    // URL de controle. O cliente usa o IP do servidor conectado, nunca um host enviado pela pagina.
    cef_create_browser(player_id, SAMPCEF_BROWSER_ID, "sampcef-package://bootstrap", true, false);
    return 1;
}

public OnCefBrowserCreated(player_id, browser_id, status_code)
{
    if (browser_id == SAMPCEF_BROWSER_ID && status_code != 200)
        SendClientMessage(player_id, 0xFFD5A0FF, "Falha ao preparar CEF. Confira o servico de recursos e cef_client.log.");
    return 1;
}

forward SC_OnReady(playerid, const arguments[]);
public SC_OnReady(playerid, const arguments[])
{
    if (!IsPlayerConnected(playerid) || SC_Ready[playerid] || strcmp(arguments, "1")) return 1;
    SC_Ready[playerid] = true;
    SendClientMessage(playerid, 0x9CDDBAFF, "CEF pre-carregado. Os arquivos desta cidade ficam em memoria durante a sessao.");
    OpenModule(playerid, MODULE_WELCOME);
    return 1;
}

forward SC_OnClose(playerid, const arguments[]);
public SC_OnClose(playerid, const arguments[])
{
    if (!strcmp(arguments, "1") && SC_AcceptEvent(playerid)) SC_UI_Hide(playerid);
    return 1;
}

forward SC_OnHello(playerid, const arguments[]);
public SC_OnHello(playerid, const arguments[])
{
    if (!strcmp(arguments, "1") && SC_AcceptEvent(playerid))
        SendClientMessage(playerid, 0x9CDDBAFF, "Evento recebido: JavaScript -> CEF -> Pawn. A gamemode continua sendo a autoridade.");
    return 1;
}

forward SC_OnError(playerid, const arguments[]);
public SC_OnError(playerid, const arguments[])
{
    #pragma unused arguments
    if (IsPlayerConnected(playerid)) SendClientMessage(playerid, 0xFFD5A0FF, "O pacote web apresentou um erro. Confira os logs do cliente.");
    return 1;
}

public SC_UI_Tick()
{
    for (new playerid = 0; playerid < MAX_PLAYERS; playerid++)
    {
        if (!SC_UI_IsShowing(playerid, MODULE_HUD)) continue;
        new buffer[SC_UI_DATA_SIZE];
        BuildHudData(playerid, buffer, sizeof(buffer));
        SC_UI_Send(playerid, buffer);
    }
}
#endif
