#if defined _sampcef_included
    #endinput
#endif
#define _sampcef_included
#define SAMPCEF_BROWSER_ID (9000)

#if defined SAMPCEF_ENABLED
    #include <cef>
#endif

new bool:SC_Ready[MAX_PLAYERS];
new SC_LastEvent[MAX_PLAYERS];

stock SC_Reset(playerid)
{
    SC_Ready[playerid] = false;
    SC_LastEvent[playerid] = 0;
    return 1;
}

stock bool:SC_IsReady(playerid)
{
    return IsPlayerConnected(playerid) && SC_Ready[playerid];
}

stock SC_Show(playerid, const resource[], bool:focused = true)
{
    if (!SC_IsReady(playerid)) return 0;
    #if defined SAMPCEF_ENABLED
        cef_hide_browser(playerid, SAMPCEF_BROWSER_ID, false);
        cef_emit_event(playerid, "sampcef:show", CEFSTR(resource), CEFINT(_:focused));
        cef_focus_browser(playerid, SAMPCEF_BROWSER_ID, focused);
    #else
        #pragma unused resource, focused
    #endif
    return 1;
}

stock SC_Hide(playerid)
{
    if (!SC_IsReady(playerid)) return 0;
    #if defined SAMPCEF_ENABLED
        cef_emit_event(playerid, "sampcef:hide");
        cef_focus_browser(playerid, SAMPCEF_BROWSER_ID, false);
        cef_hide_browser(playerid, SAMPCEF_BROWSER_ID, true);
    #endif
    return 1;
}

stock bool:SC_AcceptEvent(playerid)
{
    if (!SC_IsReady(playerid)) return false;
    new now = GetTickCount();
    if (now - SC_LastEvent[playerid] < 350) return false;
    SC_LastEvent[playerid] = now;
    return true;
}
