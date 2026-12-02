use std::os::windows::ffi::{OsStrExt, OsStringExt};
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use sha2::{Digest, Sha256};
use winapi::shared::minwindef::LPVOID;
use winapi::um::libloaderapi::GetModuleFileNameW;
use winapi::um::winver::{GetFileVersionInfoW, GetFileVersionInfoSizeW, VerQueryValueW};
use crate::utils::FixedFileInfo;

static VERSION: OnceLock<Version> = OnceLock::new();
pub const R5_SHA256: &str = "b72b5dbe725f81864ca3f78bc7063bda56cc05fc7188af822fa7a754432553a2";
pub const R5_ENTRY_POINT: u32 = 0xCBC90;
pub const R5_IMAGE_SIZE: u32 = 0x27E000;

#[derive(Debug, Clone, Copy, PartialOrd, PartialEq)]
pub enum Version { V03DL, V037, V037R2, V037R3, V037R5, Unknown }

pub fn r5_file_matches(bytes: &[u8]) -> bool {
    if bytes.len() != 1_204_224 || bytes.get(..2) != Some(b"MZ") { return false; }
    let pe = u32::from_le_bytes(bytes[60..64].try_into().unwrap()) as usize;
    let Some(header) = bytes.get(pe..pe.saturating_add(24 + 60)) else { return false; };
    header.get(..4) == Some(b"PE\0\0")
        && u16::from_le_bytes(header[4..6].try_into().unwrap()) == 0x14c
        && u32::from_le_bytes(header[40..44].try_into().unwrap()) == R5_ENTRY_POINT
        && u32::from_le_bytes(header[80..84].try_into().unwrap()) == R5_IMAGE_SIZE
        && format!("{:x}", Sha256::digest(bytes)) == R5_SHA256
}

fn loaded_module_path() -> Option<PathBuf> {
    let module = super::handle();
    if module.is_null() { return None; }
    let mut buffer = vec![0u16; 32768];
    let count = unsafe { GetModuleFileNameW(module as _, buffer.as_mut_ptr(), buffer.len() as u32) } as usize;
    if count == 0 || count >= buffer.len() { return None; }
    Some(PathBuf::from(std::ffi::OsString::from_wide(&buffer[..count])))
}

fn read_version(path: &Path) -> Option<(u16, u16, u16, u16)> {
    let path: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    let size = unsafe { GetFileVersionInfoSizeW(path.as_ptr(), std::ptr::null_mut()) };
    if size == 0 || size > 1024 * 1024 { return None; }
    let mut buffer = vec![0u8; size as usize];
    if unsafe { GetFileVersionInfoW(path.as_ptr(), 0, size, buffer.as_mut_ptr() as _) } == 0 { return None; }
    let mut info: LPVOID = std::ptr::null_mut(); let mut length = 0;
    if unsafe { VerQueryValueW(buffer.as_ptr() as _, [92u16, 0].as_ptr(), &mut info, &mut length) } == 0
        || info.is_null() || length < std::mem::size_of::<FixedFileInfo>() as u32 { return None; }
    let info = unsafe { &*(info as *const FixedFileInfo) };
    Some(((info.file_version_ms >> 16) as u16, info.file_version_ms as u16,
        (info.file_version_ls >> 16) as u16, info.file_version_ls as u16))
}

pub fn version() -> Version {
    if let Some(version) = VERSION.get() { return *version; }
    let Some(path) = loaded_module_path() else { return Version::Unknown; };
    let detected = match read_version(&path) {
        Some((0, 3, 8, 0)) => Version::V03DL,
        Some((0, 3, 7, 0)) => Version::V037,
        Some((0, 3, 7, 2)) => Version::V037R3,
        Some((0, 3, 7, 5)) if std::fs::read(path).is_ok_and(|data| r5_file_matches(&data)) => Version::V037R5,
        _ => Version::Unknown,
    };
    if detected != Version::Unknown { let _ = VERSION.set(detected); }
    detected
}

pub fn is_unknown_version() -> bool { version() == Version::Unknown }

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn rejects_unrecognized_r5_images() {
        assert!(!r5_file_matches(&[]));
        let mut file = vec![0u8; 1_204_224]; file[..2].copy_from_slice(b"MZ");
        assert!(!r5_file_matches(&file));
    }
    #[test]
    #[ignore = "requires an explicitly provided R5 DLL path; reads only"]
    fn recognizes_known_r5_file() {
        let path = std::env::var("SAMPCEF_R5_DLL").expect("provide SAMPCEF_R5_DLL");
        assert!(r5_file_matches(&std::fs::read(path).unwrap()));
    }
}
