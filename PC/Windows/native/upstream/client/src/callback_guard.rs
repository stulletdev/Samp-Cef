//! Win32 and D3D calls may synchronously dispatch messages back to our hooks.
//! Never enter the game loop twice while its App/Manager state is borrowed.
use std::sync::atomic::{AtomicBool, Ordering};

pub struct CallbackGuard<'a>(&'a AtomicBool);

impl<'a> CallbackGuard<'a> {
    pub fn enter(active: &'a AtomicBool) -> Option<Self> {
        active.compare_exchange(false, true, Ordering::Acquire, Ordering::Relaxed)
            .ok().map(|_| Self(active))
    }
}

impl Drop for CallbackGuard<'_> {
    fn drop(&mut self) { self.0.store(false, Ordering::Release); }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nested_callbacks_are_skipped_and_next_frame_can_enter() {
        let active = AtomicBool::new(false);
        let guard = CallbackGuard::enter(&active).unwrap();
        assert!(CallbackGuard::enter(&active).is_none());
        drop(guard);
        assert!(CallbackGuard::enter(&active).is_some());
    }
}
