//! Explicit opt-in integration test: real CEF subprocess, RAM scheme, JS bridge,
//! first painted frame and browser shutdown, without touching a GTA installation.
use std::{path::PathBuf, time::{Duration, Instant}};
use crossbeam_channel::Sender;
use cef::{browser::{Browser, Frame}, client::Client, handlers::{
    audio::AudioHandler, context_menu::ContextMenuHandler, lifespan::LifespanHandler,
    load::LoadHandler, permission::PermissionHandler,
    render::{RenderHandler, DirtyRects, PaintElement},
}, process_message::ProcessMessage, types::{list::List, string::CefString}};

enum Signal { Created(Browser), Loaded(i32), Painted, Ready, ModuleReady, Closed }
#[derive(Clone)]
struct Probe(Sender<Signal>);
impl AudioHandler for Probe {}
impl ContextMenuHandler for Probe {
    fn on_before_context_menu(&self, _: Browser, _: Frame, _: cef::browser::ContextMenuParams, model: cef::browser::MenuModel) { model.clear(); }
}
impl PermissionHandler for Probe {}
impl LifespanHandler for Probe {
    fn on_after_created(&self, browser: Browser) { let _ = self.0.send(Signal::Created(browser)); }
    fn on_before_close(&self, _: Browser) { let _ = self.0.send(Signal::Closed); }
}
impl LoadHandler for Probe {
    fn on_load_end(&self, _: Browser, frame: Frame, status: i32) {
        if frame.is_main() { let _ = self.0.send(Signal::Loaded(status)); }
    }
}
impl RenderHandler for Probe {
    fn view_rect(&self, _: Browser, rect: &mut cef_sys::cef_rect_t) {
        *rect = cef_sys::cef_rect_t { x: 0, y: 0, width: 640, height: 480 };
    }
    fn on_popup_show(&self, _: Browser, _: bool) {}
    fn on_popup_size(&self, _: Browser, _: &cef_sys::cef_rect_t) {}
    fn on_paint(&self, _: Browser, _: PaintElement, _: DirtyRects, buffer: &[u8], w: usize, h: usize) {
        if w == 640 && h == 480 && buffer.len() == w*h*4
            && buffer.chunks_exact(4).any(|pixel| pixel[3] != 0 && pixel != &buffer[..4]) {
            let _ = self.0.send(Signal::Painted);
        }
    }
}
impl Client for Probe {
    type LifespanHandler = Self; type RenderHandler = Self; type LoadHandler = Self;
    type AudioHandler = Self; type ContextMenuHandler = Self; type PermissionHandler = Self;
    fn lifespan_handler(&self) -> Option<Self> { Some(self.clone()) }
    fn render_handler(&self) -> Option<Self> { Some(self.clone()) }
    fn load_handler(&self) -> Option<Self> { Some(self.clone()) }
    fn raw_request_handler(&self) -> *mut cef_sys::cef_request_handler_t {
        super::assets_scheme::security_request_handler(crate::session::generation())
    }
    fn raw_scheme_handler_factory(&self) -> *mut cef_sys::cef_scheme_handler_factory_t {
        super::assets_scheme::create_scheme_handler_factory()
    }
    fn on_process_message(&self, _: Browser, _: Frame, _: cef::ProcessId, message: ProcessMessage) -> bool {
        if message.name().to_string() == "emit_event" {
            let args = message.argument_list();
            match args.string(0).to_string().as_str() {
                "sampcef:ready" => { let _ = self.0.send(Signal::Ready); }
                "sampcef:ui" if args.string(1).to_string() == "pausa" => {
                    let payload: serde_json::Value = serde_json::from_str(&args.string(2).to_string()).unwrap_or_default();
                    if payload["action"] == "ready" { let _ = self.0.send(Signal::ModuleReady); }
                }
                _ => {}
            }
        }
        true
    }
}

#[test]
#[ignore = "Requires SAMPCEF_SMOKE_CEF_DIR and a resource HTTP service at SAMPCEF_SMOKE_SERVER (game port + 3)"]
fn real_cef_renders_ram_package_and_js_bridge() {
    let directory = PathBuf::from(std::env::var("SAMPCEF_SMOKE_CEF_DIR").expect("CEF directory"));
    let address = std::env::var("SAMPCEF_SMOKE_SERVER").unwrap_or_else(|_| "127.0.0.1:7777".into()).parse().unwrap();
    crate::session::reset();
    let generation = crate::session::begin().unwrap();
    let package = crate::session::download(address, generation).expect("RAM download");
    let url = crate::session::install(generation, package).unwrap();
    println!("RAM package installed: {url}");
    let (event_tx, event_rx) = crossbeam_channel::unbounded();
    assert!(super::cef::initialize_at(event_tx, directory));
    println!("CEF initialization returned");
    assert!(matches!(event_rx.recv_timeout(Duration::from_secs(45)), Ok(crate::app::Event::CefInitialize)));
    println!("CEF browser context ready; submitting browser");
    let (tx, rx) = crossbeam_channel::unbounded();
    let mut info: cef_sys::cef_window_info_t = unsafe { std::mem::zeroed() };
    info.size = std::mem::size_of_val(&info);
    info.windowless_rendering_enabled = 1;
    let mut settings: cef_sys::cef_browser_settings_t = unsafe { std::mem::zeroed() };
    settings.size = std::mem::size_of_val(&settings);
    settings.windowless_frame_rate = 30;
    assert_ne!(cef::browser::BrowserHost::create_browser(&info, Some(Probe(tx)), &CefString::new(&url), &settings), 0);
    println!("CEF browser creation accepted");
    let (mut browser, mut loaded, mut painted, mut ready, mut module_ready) = (None, false, false, false, false);
    let deadline = Instant::now() + Duration::from_secs(45);
    while Instant::now() < deadline && !(loaded && painted && ready && module_ready) {
        match rx.recv_timeout(Duration::from_millis(100)) {
            Ok(Signal::Created(value)) => { browser = Some(value); println!("CEF browser created"); }
            Ok(Signal::Loaded(status)) => { println!("CEF load status: {status}"); loaded = status == 200; }
            Ok(Signal::Painted) => { painted = true; }
            Ok(Signal::ModuleReady) => { println!("CEF pause iframe loaded; JS round trip complete"); module_ready = true; }
            Ok(Signal::Ready) => {
                println!("CEF JS -> native bridge ready"); ready = true;
                if let Some(browser) = browser.as_ref() {
                    let values = List::new();
                    values.set_string(0, &CefString::new("pausa")); values.set_integer(1, 0);
                    values.set_string(2, &CefString::new(r#"{"name":"Jogador_CEF","id":0,"afk":1,"afkSeconds":8,"sessionSeconds":120,"online":1,"ping":12}"#));
                    let message = ProcessMessage::create("trigger_event");
                    message.argument_list().set_string(0, &CefString::new("sampcef:show"));
                    message.argument_list().set_list(1, values);
                    browser.main_frame().send_process_message(cef::ProcessId::Renderer, message);
                }
            }
            _ => {}
        }
    }
    if let Some(value) = browser.take() { value.host().close_browser(true); }
    let close_deadline = Instant::now() + Duration::from_secs(10);
    while Instant::now() < close_deadline {
        if matches!(rx.recv_timeout(Duration::from_millis(100)), Ok(Signal::Closed)) { break; }
    }
    super::cef::shutdown();
    crate::session::reset();
    assert!(loaded && painted && ready && module_ready, "loaded={loaded}, painted={painted}, JS ready={ready}, module ready={module_ready}");
}
