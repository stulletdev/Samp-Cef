//! Opt-in Esc shortcut. No package/server support means normal GTA behavior.
use std::time::{Duration, Instant};

#[derive(Default)]
pub struct PauseShortcut {
    enabled: bool,
    held: bool,
    pending: Option<Instant>,
}

#[derive(Debug, PartialEq)]
pub enum EscapeAction { Pass, Consume, Request }

impl PauseShortcut {
    pub fn enable(&mut self, enabled: bool) { self.enabled = enabled; self.pending = None; }
    pub fn enabled(&self) -> bool { self.enabled }
    pub fn key_down(&mut self, eligible: bool, repeated: bool) -> EscapeAction {
        if self.held { return EscapeAction::Consume; }
        if !self.enabled || !eligible || repeated { return EscapeAction::Pass; }
        self.held = true;
        EscapeAction::Request
    }
    pub fn key_up(&mut self) -> EscapeAction {
        if std::mem::take(&mut self.held) { EscapeAction::Consume } else { EscapeAction::Pass }
    }
    pub fn held(&self) -> bool { self.held }
    pub fn request(&mut self, now: Instant) { self.pending = Some(now); }
    pub fn acknowledge(&mut self) { self.pending = None; }
    pub fn pending(&self) -> bool { self.pending.is_some() }
    pub fn timed_out(&mut self, now: Instant) -> bool {
        if self.pending.is_some_and(|start| now.duration_since(start) >= Duration::from_secs(2)) {
            self.pending = None;
            return true;
        }
        false
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn escape_is_opt_in_and_does_not_steal_chat_or_focused_ui() {
        let mut shortcut = PauseShortcut::default();
        assert_eq!(shortcut.key_down(true, false), EscapeAction::Pass);
        shortcut.enable(true);
        assert_eq!(shortcut.key_down(false, false), EscapeAction::Pass);
        assert_eq!(shortcut.key_down(true, true), EscapeAction::Pass);
        assert_eq!(shortcut.key_down(true, false), EscapeAction::Request);
    }
    #[test]
    fn held_escape_requests_once_and_consumes_its_release() {
        let mut shortcut = PauseShortcut::default(); shortcut.enable(true);
        assert_eq!(shortcut.key_down(true, false), EscapeAction::Request);
        assert_eq!(shortcut.key_down(true, true), EscapeAction::Consume);
        assert_eq!(shortcut.key_up(), EscapeAction::Consume);
        assert_eq!(shortcut.key_up(), EscapeAction::Pass);
        assert_eq!(shortcut.key_down(true, false), EscapeAction::Request);
    }
    #[test]
    fn missing_server_reply_releases_pending_input_and_reset_disables_shortcut() {
        let mut shortcut = PauseShortcut::default(); shortcut.enable(true);
        let now = Instant::now(); shortcut.request(now);
        assert!(!shortcut.timed_out(now + Duration::from_millis(1999)));
        assert!(shortcut.timed_out(now + Duration::from_secs(2)));
        assert!(!shortcut.pending());
        shortcut.request(now); shortcut.acknowledge();
        assert!(!shortcut.pending());
        shortcut = PauseShortcut::default();
        assert!(!shortcut.enabled());
    }
}
