#include <windows.h>
#include <cstdio>
#include <cstddef>
#include "sampapi/0.3.7-R5-1/CNetGame.h"
#include "sampapi/0.3.7-R5-1/CInput.h"
#include "sampapi/0.3.7-R5-1/CDialog.h"
using namespace sampapi::v037r5;
using LocalInfo = decltype(CPlayerPool::m_localInfo);
static_assert(sizeof(void*) == 4, "R5 ABI probe must be compiled for x86");
#define BEGIN(T) std::printf("\"" #T "\":{\"size\":%zu", sizeof(T))
#define BEGIN_NAMED(T,N) std::printf("\"" N "\":{\"size\":%zu", sizeof(T))
#define FIELD(T,F) std::printf(",\"" #F "\":%zu", offsetof(T,F))
#define END() std::printf("}")
int main() {
    std::printf("{");
    BEGIN(CNetGame); FIELD(CNetGame,m_pRakClient); FIELD(CNetGame,m_szHostAddress); FIELD(CNetGame,m_nPort); FIELD(CNetGame,m_nGameState); FIELD(CNetGame,m_pPools); END(); std::printf(",");
    BEGIN(CNetGame::Pools); FIELD(CNetGame::Pools,m_pVehicle); FIELD(CNetGame::Pools,m_pPlayer); FIELD(CNetGame::Pools,m_pObject); FIELD(CNetGame::Pools,m_pMenu); END(); std::printf(",");
    BEGIN(CPlayerPool); FIELD(CPlayerPool,m_localInfo); FIELD(CPlayerPool,m_bNotEmpty); FIELD(CPlayerPool,m_bPrevCollisionFlag); FIELD(CPlayerPool,m_pObject); FIELD(CPlayerPool,m_nLargestId); END(); std::printf(",");
    BEGIN(LocalInfo); FIELD(LocalInfo,m_nScore); FIELD(LocalInfo,m_nId); FIELD(LocalInfo,m_szName); FIELD(LocalInfo,m_nPing); FIELD(LocalInfo,m_pObject); END(); std::printf(",");
    BEGIN(CPlayerInfo); FIELD(CPlayerInfo,m_nScore); FIELD(CPlayerInfo,m_nPing); FIELD(CPlayerInfo,m_pPlayer); FIELD(CPlayerInfo,m_szNick); END(); std::printf(",");
    BEGIN(CLocalPlayer); FIELD(CLocalPlayer,m_incarData); FIELD(CLocalPlayer,m_aimData); FIELD(CLocalPlayer,m_onfootData); FIELD(CLocalPlayer,m_pPed); FIELD(CLocalPlayer,m_nCurrentVehicle); FIELD(CLocalPlayer,m_head); FIELD(CLocalPlayer,m_spectating); END(); std::printf(",");
    BEGIN(CRemotePlayer); FIELD(CRemotePlayer,m_incarData); FIELD(CRemotePlayer,m_onfootData); FIELD(CRemotePlayer,m_positionDifference); FIELD(CRemotePlayer,m_onfootTargetPosition); FIELD(CRemotePlayer,m_fReportedHealth); FIELD(CRemotePlayer,m_head); FIELD(CRemotePlayer,m_pPed); FIELD(CRemotePlayer,m_nId); END(); std::printf(",");
    BEGIN(CObjectPool); FIELD(CObjectPool,m_bNotEmpty); FIELD(CObjectPool,m_pObject); END(); std::printf(",");
    BEGIN_NAMED(sampapi::v037r5::CPed,"CPed"); FIELD(sampapi::v037r5::CPed,m_pGamePed); END(); std::printf(",");
    BEGIN_NAMED(sampapi::v037r5::CObject,"CObject"); FIELD(sampapi::v037r5::CObject,m_nModel); FIELD(sampapi::v037r5::CObject,m_position); FIELD(sampapi::v037r5::CObject,m_material); END(); std::printf(",");
    BEGIN(CInput); FIELD(CInput,m_bEnabled); END(); std::printf(",");
    BEGIN(CDialog); FIELD(CDialog,m_pEditbox); FIELD(CDialog,m_bIsActive); END();
    std::printf("}\n");
}
