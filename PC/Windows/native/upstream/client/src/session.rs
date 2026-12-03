//! Samp Cef edition: server packages live only in RAM, scoped to one connection.
use std::collections::{HashMap, HashSet};
use std::io::Read;
use std::net::SocketAddr;
use std::sync::{OnceLock, atomic::{AtomicBool, AtomicU64, Ordering}};
use std::time::{Duration, Instant};
use parking_lot::Mutex;
use serde::Deserialize;
use sha2::{Digest, Sha256};
use url::Url;

const MAX_FILES: usize = 256;
const MAX_FILE: usize = 8 * 1024 * 1024;
const MAX_TOTAL: usize = 64 * 1024 * 1024;
const DOWNLOAD_ATTEMPTS: usize = 3;
static GENERATION: AtomicU64 = AtomicU64::new(1);
static ACTIVE: AtomicBool = AtomicBool::new(false);
static STORE: OnceLock<Mutex<Option<Package>>> = OnceLock::new();
fn store() -> &'static Mutex<Option<Package>> { STORE.get_or_init(|| Mutex::new(None)) }

#[derive(Deserialize)]
struct Manifest { protocol: u32, entry: String, files: Vec<FileEntry> }
#[derive(Deserialize)]
struct FileEntry { path: String, size: usize, sha256: String }
pub struct Package { host: String, entry: String, files: HashMap<String, Vec<u8>> }

pub fn reset() {
    GENERATION.fetch_add(1, Ordering::SeqCst);
    ACTIVE.store(false, Ordering::SeqCst);
    *store().lock() = None;
    tracing::info!("Samp Cef session package discarded from memory");
}
pub fn begin() -> Option<u64> {
    if ACTIVE.swap(true, Ordering::SeqCst) { return None; }
    Some(GENERATION.load(Ordering::SeqCst))
}
pub fn is_current(generation: u64) -> bool { GENERATION.load(Ordering::SeqCst) == generation }
pub fn generation() -> u64 { GENERATION.load(Ordering::SeqCst) }
pub fn has_asset(path: &str) -> bool {
    store().lock().as_ref().is_some_and(|package| package.files.contains_key(path))
}
pub fn failed(generation: u64) { if is_current(generation) { ACTIVE.store(false, Ordering::SeqCst); } }
pub fn install(generation: u64, package: Package) -> Option<String> {
    if !is_current(generation) { return None; }
    let url = format!("sampcef://{}/{}", package.host, package.entry);
    *store().lock() = Some(package);
    Some(url)
}
fn safe_path(value: &str) -> bool {
    !value.is_empty() && value.len() < 240 && !value.starts_with('/')
        && value.bytes().all(|c| c.is_ascii_alphanumeric() || b"_./-".contains(&c))
        && value.split('/').all(|v| !v.is_empty() && v != "." && v != "..")
}
fn permitted_file(value: &str) -> bool {
    let ext = value.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    matches!(ext.as_str(), "html"|"css"|"js"|"json"|"png"|"jpg"|"jpeg"|"webp"|"svg"|"gif"|"woff"|"woff2"|"ttf"|"ogg"|"wav"|"webm"|"mp3"|"txt")
}
fn read_bounded(response: ureq::Response, limit: usize) -> Result<Vec<u8>, String> {
    let mut bytes = Vec::new();
    response.into_reader().take((limit + 1) as u64).read_to_end(&mut bytes).map_err(|e| e.to_string())?;
    if bytes.len() > limit { return Err("Response exceeds package limit".into()); }
    Ok(bytes)
}
pub fn download(addr: SocketAddr, generation: u64) -> Result<Package, String> {
    let port = addr.port().checked_add(3).ok_or("Invalid HTTP port")?;
    // Discovery is anchored to the actual game server IP; no redirect/SSRF endpoint supplied by JS.
    let base = format!("http://{}:{}", addr.ip(), port);
    let agent = ureq::AgentBuilder::new().redirects(0).timeout(Duration::from_secs(10)).build();
    let started = Instant::now();
    let response = agent.get(&format!("{base}/manifest.json")).call().map_err(|e| e.to_string())?;
    let bytes = read_bounded(response, 512 * 1024)?;
    let manifest: Manifest = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
    if manifest.protocol != 1 || manifest.files.is_empty() || manifest.files.len() > MAX_FILES || manifest.entry != "shell/index.html" { return Err("Unsupported package manifest".into()); }
    let mut total = 0usize; let mut names = HashSet::new();
    for file in &manifest.files {
        if !safe_path(&file.path) || !permitted_file(&file.path) || !(file.path.starts_with("shell/") || file.path.starts_with("resources/"))
            || file.size > MAX_FILE || file.sha256.len() != 64 || !file.sha256.bytes().all(|c| c.is_ascii_hexdigit()) || !names.insert(file.path.clone()) {
            return Err("Invalid package file".into());
        }
        total = total.checked_add(file.size).ok_or("Package size overflow")?;
        if total > MAX_TOTAL { return Err("Package exceeds 64 MiB".into()); }
    }
    if !names.contains(&manifest.entry) || !names.contains("shell/resources.json") { return Err("Missing package entry/index".into()); }
    let mut files = HashMap::new();
    for file in manifest.files {
        if !is_current(generation) || started.elapsed() > Duration::from_secs(90) { return Err("Package cancelled or timed out".into()); }
        let response = agent.get(&format!("{base}/assets/{}", file.path)).call().map_err(|e| e.to_string())?;
        let body = read_bounded(response, file.size)?;
        if body.len() != file.size || format!("{:x}", Sha256::digest(&body)) != file.sha256.to_ascii_lowercase() { return Err(format!("Integrity check failed: {}", file.path)); }
        files.insert(file.path, body);
    }
    tracing::info!(files = files.len(), bytes = total, "Samp Cef package preloaded into RAM");
    Ok(Package { host: format!("session-{}-{generation}", std::process::id()), entry: manifest.entry, files })
}

/// The local resource process may still be binding while the CEF control
/// channel comes online. Retry only before reporting a preload failure; every
/// attempt remains pinned to the connected game-server address and generation.
pub fn download_with_retry(addr: SocketAddr, generation: u64) -> Result<Package, String> {
    let mut last_error = String::from("Package download was not attempted");
    for attempt in 0..DOWNLOAD_ATTEMPTS {
        if !is_current(generation) { return Err("Package cancelled".into()); }
        match download(addr, generation) {
            Ok(package) => return Ok(package),
            Err(error) => {
                last_error = error;
                if attempt + 1 < DOWNLOAD_ATTEMPTS {
                    tracing::warn!(attempt = attempt + 1, reason = %last_error, "Samp Cef preload retrying");
                    std::thread::sleep(Duration::from_secs((attempt + 1) as u64));
                }
            }
        }
    }
    Err(format!("after {DOWNLOAD_ATTEMPTS} attempts: {last_error}"))
}
pub fn read_asset(url: &Url) -> Option<(Vec<u8>, String)> {
    if url.scheme() != "sampcef" || url.username() != "" || url.password().is_some() || url.port().is_some() { return None; }
    let locked = store().lock(); let package = locked.as_ref()?;
    if url.host_str()? != package.host { return None; }
    let path = percent_encoding::percent_decode_str(url.path().strip_prefix('/')?).decode_utf8().ok()?.into_owned();
    if !safe_path(&path) { return None; }
    Some((package.files.get(&path)?.clone(), path))
}
pub fn url_allowed(value: &str) -> bool {
    if value == "about:blank" { return true; }
    let Ok(url) = Url::parse(value) else { return false; };
    if url.scheme() != "sampcef" || !url.username().is_empty() || url.password().is_some() || url.port().is_some() { return false; }
    let locked = store().lock();
    locked.as_ref().is_some_and(|package| url.host_str() == Some(package.host.as_str()))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn rejects_paths_and_binaries() {
        for path in ["../secret", "/index.html", "a//b", "a/../b", "a\\b", "C:/file", "a/%2e%2e/b"] { assert!(!safe_path(path)); }
        assert!(safe_path("resources/welcome/index.html")); assert!(!permitted_file("client.dll"));
    }
    #[test] fn reset_invalidates_inflight_and_stored_packages() {
        reset(); let generation = begin().unwrap(); assert!(begin().is_none());
        let package = Package { host: "session-test".into(), entry: "shell/index.html".into(), files: HashMap::from([("shell/index.html".into(), b"hello".to_vec())]) };
        install(generation, package).unwrap(); assert!(url_allowed("sampcef://session-test/shell/index.html"));
        assert!(!url_allowed("file:///C:/Windows/win.ini")); assert!(!url_allowed("https://example.com"));
        reset(); assert!(!is_current(generation)); assert!(!url_allowed("sampcef://session-test/shell/index.html"));
    }

    #[test] fn download_verifies_payload_and_rejects_corruption() {
        fn fixture(corrupt: bool) -> (SocketAddr, std::thread::JoinHandle<()>) {
            use std::net::TcpListener;
            use std::io::{Read, Write};
            let listener = TcpListener::bind("127.0.0.1:0").unwrap();
            let port = listener.local_addr().unwrap().port();
            let index = b"<html>fixture</html>";
            let resources = b"{}";
            let manifest = serde_json::json!({"protocol":1,"entry":"shell/index.html","files":[
                {"path":"shell/index.html","size":index.len(),"sha256":format!("{:x}",Sha256::digest(index))},
                {"path":"shell/resources.json","size":resources.len(),"sha256":format!("{:x}",Sha256::digest(resources))}
            ]}).to_string();
            let handle = std::thread::spawn(move || {
                for _ in 0..3 {
                    let (mut stream, _) = listener.accept().unwrap();
                    stream.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
                    let mut request = [0u8; 4096]; let count = stream.read(&mut request).unwrap();
                    let request = String::from_utf8_lossy(&request[..count]);
                    let body: &[u8] = if request.starts_with("GET /manifest.json ") { manifest.as_bytes() }
                        else if request.starts_with("GET /assets/shell/index.html ") { index }
                        else if corrupt { b"xx" } else { resources };
                    write!(stream,"HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",body.len()).unwrap();
                    stream.write_all(body).unwrap();
                }
            });
            (format!("127.0.0.1:{}",port-3).parse().unwrap(),handle)
        }
        reset(); let generation = begin().unwrap();
        let (addr, handle) = fixture(false); let package = download(addr,generation).unwrap(); handle.join().unwrap();
        assert_eq!(package.files.len(),2);
        let (addr, handle) = fixture(true); assert!(download(addr,generation).err().unwrap().contains("Integrity")); handle.join().unwrap();
        reset();
    }
}
