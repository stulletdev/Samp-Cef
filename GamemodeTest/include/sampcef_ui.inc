#if defined _sampcef_ui_included
    #endinput
#endif
#define _sampcef_ui_included

#include <sampcef>

#define SC_UI_DATA_SIZE 1024
#define SC_UI_MODULE_SIZE 32

// Modulo visivel por jogador. Nunca confie no nome enviado pelo navegador.
new SC_UI_Current[MAX_PLAYERS][SC_UI_MODULE_SIZE];

stock SC_UI_Reset(playerid)
{
    SC_Reset(playerid);
    SC_UI_Current[playerid][0] = '\0';
    return 1;
}

stock bool:SC_UI_IsShowing(playerid, const module[])
{
    return IsPlayerConnected(playerid) && !strcmp(SC_UI_Current[playerid], module, true);
}

// Abre um modulo com um payload JSON compacto. data == "" envia "{}".
stock SC_UI_Show(playerid, const module[], const data[] = "", bool:focused = true)
{
    if (!SC_IsReady(playerid)) return 0;
    new payload[SC_UI_DATA_SIZE];
    if (data[0] == '\0') format(payload, sizeof(payload), "{}");
    else strmid(payload, data, 0, strlen(data), sizeof(payload));

    #if defined SAMPCEF_ENABLED
        cef_hide_browser(playerid, SAMPCEF_BROWSER_ID, false);
        cef_emit_event(playerid, "sampcef:show", CEFSTR(module), CEFINT(_:focused), CEFSTR(payload));
        cef_focus_browser(playerid, SAMPCEF_BROWSER_ID, focused);
    #else
        #pragma unused module, focused
    #endif
    strmid(SC_UI_Current[playerid], module, 0, strlen(module), SC_UI_MODULE_SIZE);
    return 1;
}

stock SC_UI_Hide(playerid)
{
    if (!IsPlayerConnected(playerid)) return 0;
    SC_UI_Current[playerid][0] = '\0';
    if (!SC_IsReady(playerid)) return 0;
    return SC_Hide(playerid);
}

// Atualiza o modulo visivel sem recarregar o iframe.
stock SC_UI_Send(playerid, const data[])
{
    if (!SC_IsReady(playerid)) return 0;
    #if defined SAMPCEF_ENABLED
        cef_emit_event(playerid, "sampcef:data", CEFSTR(data));
    #else
        #pragma unused data
    #endif
    return 1;
}

/* ---------------------- Construtor de JSON compacto ----------------------- */

stock SC_UI_JsonBegin(buffer[]) { buffer[0] = '{'; buffer[1] = '\0'; }

stock SC_UI_JsonEnd(buffer[], size)
{
    if (strlen(buffer) < size - 1) strcat(buffer, "}", size);
}

stock SC_UI_ArrayBegin(buffer[]) { buffer[0] = '['; buffer[1] = '\0'; }

stock SC_UI_ArrayEnd(buffer[], size)
{
    if (strlen(buffer) < size - 1) strcat(buffer, "]", size);
}

stock SC_UI_JsonEscape(const value[], out[], size)
{
    new length = strlen(value), written = 0;
    for (new i = 0; i < length && written < size - 2; i++)
    {
        new character = value[i];
        if (character == '"' || character == '\\') out[written++] = '\\';
        out[written++] = character;
    }
    out[written] = '\0';
}

stock SC_UI_SeparatorInto(const buffer[], separator[2])
{
    separator[0] = (strlen(buffer) > 1) ? ',' : '\0';
    separator[1] = '\0';
}

stock SC_UI_JsonAddInt(buffer[], size, const key[], value)
{
    new separator[2], part[96];
    SC_UI_SeparatorInto(buffer, separator);
    format(part, sizeof(part), "%s\"%s\":%d", separator, key, value);
    strcat(buffer, part, size);
}

stock SC_UI_JsonAddString(buffer[], size, const key[], const value[])
{
    new separator[2], escaped[256], part[SC_UI_DATA_SIZE];
    SC_UI_SeparatorInto(buffer, separator);
    SC_UI_JsonEscape(value, escaped, sizeof(escaped));
    format(part, sizeof(part), "%s\"%s\":\"%s\"", separator, key, escaped);
    strcat(buffer, part, size);
}

stock SC_UI_JsonAddRaw(buffer[], size, const key[], const raw[])
{
    new separator[2], part[SC_UI_DATA_SIZE];
    SC_UI_SeparatorInto(buffer, separator);
    format(part, sizeof(part), "%s\"%s\":%s", separator, key, raw);
    strcat(buffer, part, size);
}

stock SC_UI_ArrayAdd(buffer[], size, const object[])
{
    new separator[2], part[SC_UI_DATA_SIZE];
    SC_UI_SeparatorInto(buffer, separator);
    format(part, sizeof(part), "%s%s", separator, object);
    strcat(buffer, part, size);
}

stock SC_UI_ReadString(const json[], const key[], out[], size)
{
    out[0] = '\0';
    new needle[64];
    format(needle, sizeof(needle), "\"%s\":\"", key);
    new start = strfind(json, needle, true);
    if (start == -1) return 0;
    start += strlen(needle);
    new end = strfind(json, "\"", false, start);
    if (end == -1 || end <= start) return 0;
    strmid(out, json, start, end, size);
    return 1;
}

/* --------------- Evento unico: JS -> shell -> Pawn ------------------------ */

#if defined SAMPCEF_ENABLED
    forward SC_UI_OnClientEvent(playerid, const arguments[]);
    public SC_UI_OnClientEvent(playerid, const arguments[])
    {
        if (!IsPlayerConnected(playerid)) return 0;
        new split = strfind(arguments, " ", false);
        if (split < 1) return 0;

        new module[SC_UI_MODULE_SIZE], payload[SC_UI_DATA_SIZE];
        strmid(module, arguments, 0, split, sizeof(module));
        strmid(payload, arguments, split + 1, strlen(arguments), sizeof(payload));

        // Um modulo nao pode gerar eventos de outro, mesmo que manipule o postMessage.
        if (strcmp(module, SC_UI_Current[playerid], true)) return 0;

        new action[32];
        if (!SC_UI_ReadString(payload, "action", action, sizeof(action))) return 0;
        return SC_UI_OnAction(playerid, module, action, payload);
    }
#endif

stock SC_UI_Init()
{
    #if defined SAMPCEF_ENABLED
        cef_subscribe("sampcef:ui", "SC_UI_OnClientEvent");
    #endif
    return 1;
}

// Handler padrao. A gamemode define SC_UI_Action para substitui-lo (padrao ALS).
forward SC_UI_OnAction(playerid, const module[], const action[], const payload[]);
public SC_UI_OnAction(playerid, const module[], const action[], const payload[])
{
    #if defined SC_UI_Action
        SC_UI_Action(playerid, module, action, payload);
    #else
        #pragma unused playerid, module, action, payload
    #endif
    return 1;
}
#if defined _ALS_SC_UI_OnAction
    #undef SC_UI_OnAction
#else
    #define _ALS_SC_UI_OnAction
#endif
#define SC_UI_OnAction SC_UI_Action
#if defined SC_UI_Action
    forward SC_UI_Action(playerid, const module[], const action[], const payload[]);
#endif
