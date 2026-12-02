use super::version::{version, Version};
use super::{v03dl as dl, v037 as r1, v037r3 as r3, v037r5 as r5};
use crate::gta::matrix::{CVector, RwMatrix};

#[repr(C, packed)]
pub struct GamePed { pad: [u8; 20], pub matrix: *mut RwMatrix }

// Keep revision-specific pointers typed: R5 player records are not R3 records.
pub enum LocalPlayer<'a> { Dl(&'a mut dl::CLocalPlayer), R1(&'a mut r1::CLocalPlayer), R3(&'a mut r3::CLocalPlayer), R5(&'a mut r5::CLocalPlayer) }
pub enum Player<'a> { Dl(&'a dl::CPlayerInfo), R1(&'a r1::CPlayerInfo), R3(&'a r3::CPlayerInfo), R5(&'a r5::CPlayerInfo) }
pub enum RemotePlayer<'a> { Dl(&'a dl::CRemotePlayer), R1(&'a r1::CRemotePlayer), R3(&'a r3::CRemotePlayer), R5(&'a r5::CRemotePlayer) }
pub struct PlayerPool<'a> { _marker: std::marker::PhantomData<&'a mut ()> }

macro_rules! dispatch {
    ($value:expr, $kind:ident, $method:ident) => {
        match $value { $kind::Dl(p) => p.$method(), $kind::R1(p) => p.$method(), $kind::R3(p) => p.$method(), $kind::R5(p) => p.$method() }
    };
}
impl<'a> LocalPlayer<'a> {
    pub fn matrix(&self) -> Option<RwMatrix> { dispatch!(self, LocalPlayer, matrix) }
    pub fn position(&self) -> CVector { dispatch!(self, LocalPlayer, ped_position) }
    pub fn velocity(&self) -> CVector { dispatch!(self, LocalPlayer, velocity) }
    pub fn name(&self) -> Option<&str> { dispatch!(self, LocalPlayer, name) }
    pub fn id(&self) -> Option<i32> { dispatch!(self, LocalPlayer, id) }
    pub fn ped(&self) -> *const () {
        unsafe { match self {
            Self::Dl(p) => p.game_ped_ptr(),
            Self::R1(p) => if p.m_pPed.is_null() { std::ptr::null() } else { (*p.m_pPed).m_pGamePed as _ },
            Self::R3(p) => if p.m_pPed.is_null() { std::ptr::null() } else { (*p.m_pPed).m_pGamePed as _ },
            Self::R5(p) => if p.m_pPed.is_null() { std::ptr::null() } else { (*p.m_pPed).m_pGamePed as _ },
        } }
    }
}
impl<'a> Player<'a> {
    pub fn remote_player(&self) -> Option<RemotePlayer<'_>> {
        match self {
            Self::Dl(p) => p.remote_player().map(RemotePlayer::Dl),
            Self::R1(p) => p.remote_player().map(RemotePlayer::R1),
            Self::R3(p) => p.remote_player().map(RemotePlayer::R3),
            Self::R5(p) => p.remote_player().map(RemotePlayer::R5),
        }
    }
    pub fn gta_ped(&self) -> Option<&GamePed> { dispatch!(self, Player, gta_ped) }
    pub fn is_in_stream(&self) -> bool { dispatch!(self, Player, is_in_stream) }
    pub fn hash(&self) -> u64 { dispatch!(self, Player, hash) }
    pub fn name(&self) -> Option<&str> { dispatch!(self, Player, name) }
    pub fn name_with_id(&self) -> String { dispatch!(self, Player, name_with_id) }
}
impl<'a> RemotePlayer<'a> {
    pub fn matrix(&self) -> Option<RwMatrix> { dispatch!(self, RemotePlayer, matrix) }
    pub fn position(&self) -> CVector { dispatch!(self, RemotePlayer, ped_position) }
    pub fn velocity(&self) -> CVector { dispatch!(self, RemotePlayer, velocity) }
    pub fn head_direction(&self) -> CVector { dispatch!(self, RemotePlayer, head_direction) }
    pub fn id(&self) -> u16 { dispatch!(self, RemotePlayer, id) }
}
pub fn local_player<'a>() -> Option<LocalPlayer<'a>> {
    match version() {
        Version::V03DL => dl::local_player().map(LocalPlayer::Dl),
        Version::V037 => r1::local_player().map(LocalPlayer::R1),
        Version::V037R3 => r3::local_player().map(LocalPlayer::R3),
        Version::V037R5 => r5::local_player().map(LocalPlayer::R5),
        _ => None,
    }
}
pub fn find_player<'a>(id: i32) -> Option<Player<'a>> {
    match version() {
        Version::V03DL => dl::find_player(id).map(Player::Dl),
        Version::V037 => r1::find_player(id).map(Player::R1),
        Version::V037R3 => r3::find_player(id).map(Player::R3),
        Version::V037R5 => r5::find_player(id).map(Player::R5),
        _ => None,
    }
}
enum Slots {
    Dl([*mut dl::CPlayerInfo; 1004]), R1([*mut r1::CPlayerInfo; 1004]),
    R3([*mut r3::CPlayerInfo; 1004]), R5([*mut r5::CPlayerInfo; 1004]),
}
pub struct PlayersIterator<'a> { slots: Slots, index: usize, _marker: std::marker::PhantomData<&'a mut ()> }
pub fn players<'a>() -> Option<PlayersIterator<'a>> {
    let slots = match version() {
        Version::V03DL => dl::player_slots().map(Slots::Dl),
        Version::V037 => r1::player_pool().map(|p| Slots::R1(unsafe { std::ptr::addr_of!(p.m_pObject).read_unaligned() })),
        Version::V037R3 => r3::player_pool().map(|p| Slots::R3(unsafe { std::ptr::addr_of!(p.m_pObject).read_unaligned() })),
        Version::V037R5 => r5::player_pool().map(|p| Slots::R5(unsafe { std::ptr::addr_of!(p.m_pObject).read_unaligned() })),
        _ => None,
    }?;
    Some(PlayersIterator { slots, index: 0, _marker: std::marker::PhantomData })
}
impl<'a> Iterator for PlayersIterator<'a> {
    type Item = Player<'a>;
    fn next(&mut self) -> Option<Self::Item> {
        while self.index < 1000 {
            let index = self.index; self.index += 1;
            let player = unsafe { match &self.slots {
                Slots::Dl(p) => p[index].as_ref().map(Player::Dl),
                Slots::R1(p) => p[index].as_ref().map(Player::R1),
                Slots::R3(p) => p[index].as_ref().map(Player::R3),
                Slots::R5(p) => p[index].as_ref().map(Player::R5),
            } };
            if player.is_some() { return player; }
        }
        None
    }
}
