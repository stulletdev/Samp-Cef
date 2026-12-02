use crate::handlers::audio::AudioHandler;
use crate::handlers::context_menu::ContextMenuHandler;
use crate::handlers::lifespan::LifespanHandler;
use crate::handlers::load::LoadHandler;
use crate::handlers::permission::PermissionHandler;
use crate::handlers::render::RenderHandler;

use crate::ProcessId;
use crate::browser::{Browser, Frame};
use crate::process_message::ProcessMessage;

pub trait Client {
    type LifespanHandler: LifespanHandler;
    type RenderHandler: RenderHandler;
    type ContextMenuHandler: ContextMenuHandler;
    type LoadHandler: LoadHandler;
    type AudioHandler: AudioHandler;
    type PermissionHandler: PermissionHandler;

    fn lifespan_handler(&self) -> Option<Self::LifespanHandler> {
        None
    }

    fn render_handler(&self) -> Option<Self::RenderHandler> {
        None
    }

    fn context_menu_handler(&self) -> Option<Self::ContextMenuHandler> {
        None
    }

    fn load_handler(&self) -> Option<Self::LoadHandler> {
        None
    }

    fn audio_handler(&self) -> Option<Self::AudioHandler> {
        None
    }

    fn permission_handler(&self) -> Option<Self::PermissionHandler> {
        None
    }

    fn raw_request_handler(&self) -> *mut cef_sys::cef_request_handler_t {
        std::ptr::null_mut()
    }

    fn raw_scheme_handler_factory(&self) -> *mut cef_sys::cef_scheme_handler_factory_t {
        std::ptr::null_mut()
    }

    fn on_process_message(
        &self, _browser: Browser, _frame: Frame, _source: ProcessId, _message: ProcessMessage,
    ) -> bool {
        false
    }
}
