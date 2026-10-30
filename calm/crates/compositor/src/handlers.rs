//! Smithay protocol handlers (wl_compositor, wl_shm, wl_seat, wl_output,
//! wl_data_device, xdg_shell). Adapted from Smithay's `smallvil` example.

use smithay::{
    backend::renderer::utils::on_commit_buffer_handler,
    delegate_compositor, delegate_data_device, delegate_output, delegate_seat, delegate_shm,
    delegate_xdg_shell,
    desktop::{PopupKind, Window},
    input::{Seat, SeatHandler, SeatState, pointer::CursorImageStatus},
    reexports::wayland_server::{
        Client, Resource,
        protocol::{wl_buffer, wl_seat, wl_surface::WlSurface},
    },
    utils::{SERIAL_COUNTER, Serial},
    wayland::{
        buffer::BufferHandler,
        compositor::{
            CompositorClientState, CompositorHandler, CompositorState, get_parent,
            is_sync_subsurface,
        },
        output::OutputHandler,
        selection::{
            SelectionHandler,
            data_device::{
                ClientDndGrabHandler, DataDeviceHandler, DataDeviceState, ServerDndGrabHandler,
                set_data_device_focus,
            },
        },
        shell::xdg::{
            PopupSurface, PositionerState, ToplevelSurface, XdgShellHandler, XdgShellState,
        },
        shm::{ShmHandler, ShmState},
    },
};
use tracing::{debug, info, warn};

use crate::state::{CalmState, ClientState};

// --- wl_compositor / wl_shm -------------------------------------------------

impl CompositorHandler for CalmState {
    fn compositor_state(&mut self) -> &mut CompositorState {
        &mut self.compositor_state
    }

    fn client_compositor_state<'a>(&self, client: &'a Client) -> &'a CompositorClientState {
        // Every client is inserted with `ClientState` in `insert_wayland_sources`.
        match client.get_data::<ClientState>() {
            Some(data) => &data.compositor_state,
            None => unreachable!("client inserted without ClientState"),
        }
    }

    fn commit(&mut self, surface: &WlSurface) {
        on_commit_buffer_handler::<Self>(surface);

        if !is_sync_subsurface(surface) {
            let mut root = surface.clone();
            while let Some(parent) = get_parent(&root) {
                root = parent;
            }
            if let Some(window) = self.window_for_surface(&root) {
                window.on_commit();
            }
        }

        self.send_initial_configures(surface);
        self.needs_redraw = true;
    }
}

impl CalmState {
    /// xdg_shell requires the compositor to answer the first commit with a configure.
    fn send_initial_configures(&mut self, surface: &WlSurface) {
        if let Some(toplevel) = self
            .window_for_surface(surface)
            .and_then(|w| w.toplevel().cloned())
        {
            if !toplevel.is_initial_configure_sent() {
                debug!(surface = ?surface.id(), "sending initial toplevel configure");
                toplevel.send_configure();
            }
        }

        self.popups.commit(surface);
        if let Some(PopupKind::Xdg(popup)) = self.popups.find_popup(surface) {
            if !popup.is_initial_configure_sent() {
                if let Err(err) = popup.send_configure() {
                    warn!("initial popup configure failed: {err}");
                }
            }
        }
    }
}

impl BufferHandler for CalmState {
    fn buffer_destroyed(&mut self, _buffer: &wl_buffer::WlBuffer) {}
}

impl ShmHandler for CalmState {
    fn shm_state(&self) -> &ShmState {
        &self.shm_state
    }
}

delegate_compositor!(CalmState);
delegate_shm!(CalmState);

// --- wl_seat / wl_data_device -----------------------------------------------

impl SeatHandler for CalmState {
    type KeyboardFocus = WlSurface;
    type PointerFocus = WlSurface;
    type TouchFocus = WlSurface;

    fn seat_state(&mut self) -> &mut SeatState<CalmState> {
        &mut self.seat_state
    }

    // The nested backend shows the host cursor; client cursors come later.
    fn cursor_image(&mut self, _seat: &Seat<Self>, _image: CursorImageStatus) {}

    fn focus_changed(&mut self, seat: &Seat<Self>, focused: Option<&WlSurface>) {
        let dh = &self.display_handle;
        let client = focused.and_then(|s| dh.get_client(s.id()).ok());
        set_data_device_focus(dh, seat, client);
    }
}

delegate_seat!(CalmState);

impl SelectionHandler for CalmState {
    type SelectionUserData = ();
}

impl DataDeviceHandler for CalmState {
    fn data_device_state(&self) -> &DataDeviceState {
        &self.data_device_state
    }
}

impl ClientDndGrabHandler for CalmState {}
impl ServerDndGrabHandler for CalmState {}

delegate_data_device!(CalmState);

// --- wl_output ----------------------------------------------------------------

impl OutputHandler for CalmState {}
delegate_output!(CalmState);

// --- xdg_shell ----------------------------------------------------------------

impl XdgShellHandler for CalmState {
    fn xdg_shell_state(&mut self) -> &mut XdgShellState {
        &mut self.xdg_shell_state
    }

    fn new_toplevel(&mut self, surface: ToplevelSurface) {
        info!(surface = ?surface.wl_surface().id(), "new toplevel");
        let window = Window::new_wayland_window(surface);
        // MVP placement: every window at the origin, newest on top.
        // Real layout lives in the upcoming `scene-model` crate.
        self.space.map_element(window.clone(), (0, 0), true);
        self.focus_window(Some(window));
    }

    fn toplevel_destroyed(&mut self, surface: ToplevelSurface) {
        info!(surface = ?surface.wl_surface().id(), "toplevel destroyed");
        if let Some(window) = self.window_for_surface(surface.wl_surface()) {
            self.space.unmap_elem(&window);
        }
        let next = self.space.elements().last().cloned();
        self.focus_window(next);
        self.needs_redraw = true;
    }

    fn new_popup(&mut self, surface: PopupSurface, _positioner: PositionerState) {
        if let Err(err) = self.popups.track_popup(PopupKind::Xdg(surface)) {
            warn!("failed to track popup: {err}");
        }
    }

    fn reposition_request(
        &mut self,
        surface: PopupSurface,
        positioner: PositionerState,
        token: u32,
    ) {
        surface.with_pending_state(|state| {
            state.geometry = positioner.get_geometry();
            state.positioner = positioner;
        });
        surface.send_repositioned(token);
    }

    // Popup grabs (menus closing on outside click) are not implemented yet.
    fn grab(&mut self, _surface: PopupSurface, _seat: wl_seat::WlSeat, _serial: Serial) {}
}

delegate_xdg_shell!(CalmState);

impl CalmState {
    /// Raises `window`, marks it activated and gives it keyboard focus.
    /// `None` clears the focus.
    pub fn focus_window(&mut self, window: Option<Window>) {
        let serial = SERIAL_COUNTER.next_serial();
        if let Some(window) = &window {
            self.space.raise_element(window, true);
        }
        for other in self.space.elements() {
            if Some(other) != window.as_ref() {
                other.set_activated(false);
            }
            // Before the initial commit the state is sent with the initial configure.
            if let Some(toplevel) = other.toplevel().filter(|t| t.is_initial_configure_sent()) {
                toplevel.send_pending_configure();
            }
        }

        let surface = window
            .as_ref()
            .and_then(|w| w.toplevel())
            .map(|t| t.wl_surface().clone());
        if let Some(keyboard) = self.seat.get_keyboard() {
            keyboard.set_focus(self, surface, serial);
        }
    }
}
