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
