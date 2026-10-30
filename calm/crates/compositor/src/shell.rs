//! Window management glue: keeps Smithay windows in sync with `calm-scene-model`.
//!
//! The scene model decides *where* windows go and who has focus; this module
//! turns that into xdg configures, `Space` mappings and keyboard focus.

use calm_input::Action;
use calm_scene_model::{Placement, Rect, Visibility, WindowId};
use smithay::{
    backend::renderer::utils::with_renderer_surface_state,
    desktop::Window,
    reexports::{
        wayland_protocols::xdg::shell::server::xdg_toplevel::State as XdgState,
        wayland_server::{Resource, protocol::wl_surface::WlSurface},
    },
    utils::SERIAL_COUNTER,
    wayland::shell::xdg::ToplevelSurface,
};
use tracing::{debug, info, warn};

use crate::state::CalmState;

/// Space between tiles and around the screen edge, in logical pixels.
pub const GAP: i32 = 8;

/// A toplevel known to the compositor, mapped or not.
pub struct ManagedWindow {
    pub id: WindowId,
    pub window: Window,
    /// True once the client attached a buffer; false again after a null buffer.
    pub mapped: bool,
}

impl ManagedWindow {
    fn toplevel(&self) -> Option<&ToplevelSurface> {
        self.window.toplevel()
    }
}

impl CalmState {
    // --- lookup -----------------------------------------------------------------

    pub fn managed(&self, id: WindowId) -> Option<&ManagedWindow> {
        find(&self.windows, id)
    }

    /// The managed window whose toplevel surface is `surface`.
    pub fn managed_for_surface(&self, surface: &WlSurface) -> Option<&ManagedWindow> {
        self.windows
            .iter()
            .find(|w| w.toplevel().is_some_and(|t| t.wl_surface() == surface))
    }

    pub fn id_for_window(&self, window: &Window) -> Option<WindowId> {
        self.windows
            .iter()
            .find(|w| &w.window == window)
            .map(|w| w.id)
    }

    // --- lifecycle --------------------------------------------------------------

    pub fn add_toplevel(&mut self, surface: ToplevelSurface) {
        let id = self.scene.add_window();
        info!(?id, surface = ?surface.wl_surface().id(), "new toplevel");
        self.windows.push(ManagedWindow {
            id,
            window: Window::new_wayland_window(surface),
            mapped: false,
        });
        // Sets the pending size; it goes out with the initial configure.
        self.apply_layout();
    }

    pub fn remove_toplevel(&mut self, surface: &ToplevelSurface) {
        let Some(pos) = self
            .windows
            .iter()
            .position(|w| w.toplevel().is_some_and(|t| t == surface))
        else {
            return;
        };
        let managed = self.windows.remove(pos);
        info!(id = ?managed.id, "toplevel destroyed");
        self.space.unmap_elem(&managed.window);
        self.scene.remove_window(managed.id);
        self.apply_layout();
    }

    /// Drives the xdg configure/map/unmap lifecycle for a toplevel's own surface.
    pub fn toplevel_commit(&mut self, surface: &WlSurface) {
        let Some(managed) = self.managed_for_surface(surface) else {
            return;
        };
        let (id, was_mapped) = (managed.id, managed.mapped);
        let Some(toplevel) = managed.toplevel().cloned() else {
            return;
        };
        let has_buffer =
            with_renderer_surface_state(surface, |s| s.buffer().is_some()).unwrap_or(false);

        if !toplevel.is_initial_configure_sent() {
            // First commit, or the first commit after an unmap: (re)claim a slot
            // and answer with a configure carrying the layout size.
            if was_mapped {
                self.set_mapped(id, false);
            }
            self.scene.set_visibility(id, Visibility::Pending);
            self.apply_layout();
            debug!(?id, "sending initial configure");
            toplevel.send_configure();
            return;
        }

        if has_buffer != was_mapped {
            info!(?id, mapped = has_buffer, "toplevel map state changed");
            self.set_mapped(id, has_buffer);
            let visibility = if has_buffer {
                Visibility::Mapped
            } else {
                Visibility::Unmapped
            };
            self.scene.set_visibility(id, visibility);
            self.apply_layout();
        }
    }

    fn set_mapped(&mut self, id: WindowId, mapped: bool) {
        if let Some(w) = self.windows.iter_mut().find(|w| w.id == id) {
            w.mapped = mapped;
            if !mapped {
                self.space.unmap_elem(&w.window);
            }
        }
    }

    // --- layout -----------------------------------------------------------------

    pub fn set_output_area(&mut self, area: Rect) {
        self.scene.set_area(area);
        self.apply_layout();
    }

    /// Pushes the scene model's layout to clients, the space and the keyboard.
    pub fn apply_layout(&mut self) {
        let layout = self.scene.layout();
        let focused = self.scene.focused();

        for id in &layout.hidden {
            if let Some(w) = find(&self.windows, *id) {
                self.space.unmap_elem(&w.window);
            }
        }

        // `map_element` raises, so mapping bottom-to-top yields the right stacking.
        for placed in &layout.visible {
            let Some(w) = find(&self.windows, placed.id) else {
                continue;
            };
            configure(w, placed.rect, placed.placement, focused == Some(placed.id));
            if w.mapped {
                self.space
                    .map_element(w.window.clone(), (placed.rect.x, placed.rect.y), false);
            }
        }

        self.update_keyboard_focus(focused);
        self.needs_redraw = true;
    }

    fn update_keyboard_focus(&mut self, focused: Option<WindowId>) {
        let surface = focused
            .and_then(|id| self.managed(id))
            .and_then(|w| w.toplevel())
            .map(|t| t.wl_surface().clone());
        let Some(keyboard) = self.seat.get_keyboard() else {
            return;
        };
        if keyboard.current_focus() != surface {
            debug!(?focused, "keyboard focus changed");
            keyboard.set_focus(self, surface, SERIAL_COUNTER.next_serial());
        }
    }

    /// Click-to-focus entry point.
    pub fn focus_window(&mut self, window: &Window) {
        if let Some(id) = self.id_for_window(window) {
            if self.scene.focused() != Some(id) && self.scene.focus(id) {
                self.apply_layout();
            }
        }
    }

    pub fn set_fullscreen(&mut self, surface: &ToplevelSurface, fullscreen: bool) {
        let id = self.managed_for_surface(surface.wl_surface()).map(|w| w.id);
        if let Some(id) = id {
            self.scene.set_fullscreen(id, fullscreen);
            self.apply_layout();
        }
    }

    // --- shortcuts --------------------------------------------------------------

    pub fn run_action(&mut self, action: Action) {
        info!(?action, "running action");
        let focused = self.scene.focused();
        match action {
            Action::Quit => return self.quit(),
            Action::SpawnTerminal => {
                let terminal = self.terminal.clone();
                self.spawn(&terminal);
                return;
            }
            Action::SpawnLauncher => {
                match self.launcher.clone() {
                    Some(launcher) => self.spawn(&launcher),
                    None => warn!(
                        "no launcher configured: the Calm launcher app does not exist yet; \
                         set CALM_LAUNCHER to use an external one"
                    ),
                }
                return;
            }
            Action::CloseFocused => {
                if let Some(t) = focused
                    .and_then(|id| self.managed(id))
                    .and_then(|w| w.toplevel())
                {
                    t.send_close();
                }
                return;
            }
            Action::FocusNext => {
                self.scene.focus_next();
            }
            Action::FocusPrev => {
                self.scene.focus_prev();
            }
            Action::SwitchWorkspace(ws) => {
                self.scene.switch_workspace(ws);
            }
            Action::MoveToWorkspace(ws) => {
                if let Some(id) = focused {
                    self.scene.move_to_workspace(id, ws);
                }
            }
            Action::ToggleFullscreen => {
                if let Some(id) = focused {
                    self.scene.toggle_fullscreen(id);
                }
            }
            Action::ToggleFloating => {
                if let Some(id) = focused {
                    self.scene.toggle_floating(id);
                }
            }
        }
        self.apply_layout();
    }
}

// A free function so callers can borrow `windows` and `space` separately.
fn find(windows: &[ManagedWindow], id: WindowId) -> Option<&ManagedWindow> {
    windows.iter().find(|w| w.id == id)
}

/// Sets the pending xdg state for one window and sends it if the client is
/// past its initial configure (otherwise it rides along with that one).
fn configure(w: &ManagedWindow, rect: Rect, placement: Placement, activated: bool) {
    let Some(toplevel) = w.toplevel() else {
        return;
    };
    w.window.set_activated(activated);
    toplevel.with_pending_state(|state| {
        state.size = Some((rect.w, rect.h).into());
        let tiled = placement == Placement::Tiled;
        for edge in [
            XdgState::TiledLeft,
            XdgState::TiledRight,
            XdgState::TiledTop,
            XdgState::TiledBottom,
        ] {
            set_state(&mut state.states, edge, tiled);
        }
        set_state(
            &mut state.states,
            XdgState::Fullscreen,
            placement == Placement::Fullscreen,
        );
    });
    if toplevel.is_initial_configure_sent() {
        toplevel.send_pending_configure();
    }
}

fn set_state(
    states: &mut smithay::wayland::shell::xdg::ToplevelStateSet,
    state: XdgState,
    on: bool,
) {
    if on {
        states.set(state);
    } else {
        states.unset(state);
    }
}
