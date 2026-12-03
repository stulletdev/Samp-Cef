#if defined _sampcef_pause_included
    #endinput
#endif
#define _sampcef_pause_included

#define SAMPCEF_PAUSE_MODULE "pausa"
#define SAMPCEF_AFK_HEARTBEAT_TIMEOUT (15)

new bool:SCP_Afk[MAX_PLAYERS];
new bool:SCP_OwnFreeze[MAX_PLAYERS];
new bool:SCP_Capable[MAX_PLAYERS];
new SCP_Started[MAX_PLAYERS], SCP_Heartbeat[MAX_PLAYERS], SCP_Joined[MAX_PLAYERS];
new SCP_GraphicsPreset[MAX_PLAYERS][16];
new SCP_VoipMode[MAX_PLAYERS][16];
new SCP_VoipKey[MAX_PLAYERS][8];
new bool:SCP_VoipHud[MAX_PLAYERS];

stock SCP_SetDefaults(playerid)
{
    format(SCP_GraphicsPreset[playerid], sizeof(SCP_GraphicsPreset[]), "Equilibrado");
    format(SCP_VoipMode[playerid], sizeof(SCP_VoipMode[]), "Proximidade");
    format(SCP_VoipKey[playerid], sizeof(SCP_VoipKey[]), "Z");
    SCP_VoipHud[playerid] = true;
    return 1;
}

stock SCP_SendState(playerid)
{
    #if defined SAMPCEF_ENABLED
        if (SC_IsReady(playerid)) cef_emit_event(playerid, "sampcef:pause:state", CEFINT(_:SCP_Afk[playerid]));
    #endif
    return 1;
}

stock SCP_Leave(playerid, bool:restore = true)
{
    new bool:wasAfk = SCP_Afk[playerid];
    SCP_Afk[playerid] = false;
    if (IsPlayerConnected(playerid))
    {
        // Restore only a freeze owned by this menu, not one that preceded it.
        if (restore && SCP_OwnFreeze[playerid] && !IsPlayerControllable(playerid))
            TogglePlayerControllable(playerid, true);
        DeletePVar(playerid, "SampCef.AFK");
        if (wasAfk)
        {
            SCP_SendState(playerid);
            printf("[Samp Cef] AFK player=%d active=0 controllable=%d", playerid, _:IsPlayerControllable(playerid));
        }
    }
    SCP_OwnFreeze[playerid] = false;
    SCP_Started[playerid] = 0;
    SCP_Heartbeat[playerid] = 0;
    return _:wasAfk;
}

stock SCP_Reset(playerid, bool:restore = true)
{
    SCP_Leave(playerid, restore);
    SCP_Capable[playerid] = false;
    SCP_Joined[playerid] = gettime();
    SCP_SetDefaults(playerid);
    return 1;
}

stock SCP_BuildData(playerid, buffer[], size)
{
    new name[MAX_PLAYER_NAME + 1], online = 0, now = gettime();
    GetPlayerName(playerid, name, sizeof(name));
    for (new i = 0; i < MAX_PLAYERS; i++) if (IsPlayerConnected(i)) online++;
    SC_UI_JsonBegin(buffer);
    SC_UI_JsonAddString(buffer, size, "name", name);
    SC_UI_JsonAddInt(buffer, size, "id", playerid);
    SC_UI_JsonAddInt(buffer, size, "ping", GetPlayerPing(playerid));
    SC_UI_JsonAddInt(buffer, size, "online", online);
    SC_UI_JsonAddInt(buffer, size, "sessionSeconds", now - SCP_Joined[playerid]);
    SC_UI_JsonAddInt(buffer, size, "afkSeconds", SCP_Afk[playerid] ? now - SCP_Started[playerid] : 0);
    SC_UI_JsonAddInt(buffer, size, "afk", _:SCP_Afk[playerid]);
    SC_UI_JsonAddString(buffer, size, "graphics", SCP_GraphicsPreset[playerid]);
    SC_UI_JsonAddString(buffer, size, "voipMode", SCP_VoipMode[playerid]);
    SC_UI_JsonAddString(buffer, size, "voipKey", SCP_VoipKey[playerid]);
    SC_UI_JsonAddInt(buffer, size, "voipHud", _:SCP_VoipHud[playerid]);
    SC_UI_JsonEnd(buffer, size);
}

stock SCP_Show(playerid)
{
    if (!SC_IsReady(playerid) || !SCP_Capable[playerid]) return 0;
    if (!SCP_Afk[playerid])
    {
        SCP_Started[playerid] = gettime();
        SCP_OwnFreeze[playerid] = IsPlayerControllable(playerid);
        if (SCP_OwnFreeze[playerid]) TogglePlayerControllable(playerid, false);
        SCP_Afk[playerid] = true;
        SetPVarInt(playerid, "SampCef.AFK", 1);
        printf("[Samp Cef] AFK player=%d active=1 controllable=%d", playerid, _:IsPlayerControllable(playerid));
    }
    SCP_Heartbeat[playerid] = gettime();
    new buffer[SC_UI_DATA_SIZE];
    SCP_BuildData(playerid, buffer, sizeof(buffer));
    if (!SC_UI_Show(playerid, SAMPCEF_PAUSE_MODULE, buffer, true))
    {
        SCP_Leave(playerid);
        return 0;
    }
    SCP_SendState(playerid);
    return 1;
}

stock SCP_Close(playerid)
{
    SCP_Leave(playerid);
    return SC_UI_Hide(playerid);
}

// Preferences are session-scoped UI preferences. They never modify GTA's own
// graphics files or claim to activate a voice plugin that the city did not load.
stock SCP_SetPreference(playerid, const setting[], const value[])
{
    if (!strcmp(setting, "graphics", true))
    {
        if (strcmp(value, "Desempenho", true) && strcmp(value, "Equilibrado", true) && strcmp(value, "Qualidade", true)) return 0;
        strmid(SCP_GraphicsPreset[playerid], value, 0, strlen(value), sizeof(SCP_GraphicsPreset[]));
    }
    else if (!strcmp(setting, "voipMode", true))
    {
        if (strcmp(value, "Proximidade", true) && strcmp(value, "Radio", true)) return 0;
        strmid(SCP_VoipMode[playerid], value, 0, strlen(value), sizeof(SCP_VoipMode[]));
    }
    else if (!strcmp(setting, "voipKey", true))
    {
        if (strcmp(value, "Z", true) && strcmp(value, "B", true) && strcmp(value, "Caps", true)) return 0;
        strmid(SCP_VoipKey[playerid], value, 0, strlen(value), sizeof(SCP_VoipKey[]));
    }
    else if (!strcmp(setting, "voipHud", true))
    {
        if (strcmp(value, "0") && strcmp(value, "1")) return 0;
        SCP_VoipHud[playerid] = !strcmp(value, "1");
    }
    else return 0;

    new buffer[SC_UI_DATA_SIZE];
    SCP_BuildData(playerid, buffer, sizeof(buffer));
    SC_UI_Send(playerid, buffer);
    return 1;
}
