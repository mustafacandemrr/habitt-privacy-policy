//! Compositor-wide state: Smithay protocol states, the seat and the window space.

use std::{error::Error, ffi::OsString, sync::Arc};

use calm_input::KeyBindings;
use smithay::{
    desktop::{PopupManager, Space, Window, WindowSurfaceType},
    input::{Seat, SeatState, keyboard::Keycode},
    reexports::{
        calloop::{EventLoop, Interest, LoopSignal, Mode, PostAction, generic::Generic},
        wayland_server::{
            Display, DisplayHandle,
            backend::{ClientData, ClientId, DisconnectReason},
            protocol::wl_surface::WlSurface,
        },
    },
    utils::{Logical, Point},
    wayland::{
        compositor::{CompositorClientState, CompositorState},
        output::OutputManagerState,
        selection::data_device::DataDeviceState,
        shell::xdg::XdgShellState,
        shm::ShmState,
        socket::ListeningSocketSource,
    },
};
use tracing::{debug, error, info, warn};

use crate::LoopData;

pub struct CalmState {
    pub start_time: std::time::Instant,
    pub socket_name: OsString,
    pub display_handle: DisplayHandle,
    pub loop_signal: LoopSignal,

    pub space: Space<Window>,
    pub popups: PopupManager,

    pub compositor_state: CompositorState,
    pub xdg_shell_state: XdgShellState,
    pub shm_state: ShmState,
    pub output_manager_state: OutputManagerState,
    pub seat_state: SeatState<CalmState>,
    pub data_device_state: DataDeviceState,
    pub seat: Seat<CalmState>,

    pub key_bindings: KeyBindings,
    /// Keys whose press was consumed by a shortcut; their release is consumed too.
    pub suppressed_keys: Vec<Keycode>,
    /// Set whenever something visible may have changed; cleared after a frame.
    pub needs_redraw: bool,
}

impl CalmState {
    pub fn new(
        event_loop: &mut EventLoop<LoopData>,
        display: Display<CalmState>,
    ) -> Result<Self, Box<dyn Error>> {
        let dh = display.handle();

        let compositor_state = CompositorState::new::<Self>(&dh);
        let xdg_shell_state = XdgShellState::new::<Self>(&dh);
        let shm_state = ShmState::new::<Self>(&dh, vec![]);
        let output_manager_state = OutputManagerState::new_with_xdg_output::<Self>(&dh);
        let data_device_state = DataDeviceState::new::<Self>(&dh);
        let mut seat_state = SeatState::new();

        // The nested backend always has exactly one keyboard and one pointer.
        let mut seat: Seat<Self> = seat_state.new_wl_seat(&dh, "seat0");
        seat.add_keyboard(Default::default(), 200, 25)
            .map_err(|err| format!("failed to set up keyboard: {err}"))?;
        seat.add_pointer();

        let socket_name = insert_wayland_sources(display, event_loop)?;

        Ok(Self {
            start_time: std::time::Instant::now(),
            socket_name,
            display_handle: dh,
            loop_signal: event_loop.get_signal(),
            space: Space::default(),
            popups: PopupManager::default(),
            compositor_state,
            xdg_shell_state,
            shm_state,
            output_manager_state,
            seat_state,
            data_device_state,
            seat,
            key_bindings: KeyBindings::default(),
            suppressed_keys: Vec::new(),
            needs_redraw: true,
        })
    }

    /// Stops the event loop; cleanup happens after `EventLoop::run` returns.
    pub fn quit(&mut self) {
        info!("quit requested");
        self.loop_signal.stop();
        self.loop_signal.wakeup();
    }

    /// Finds the mapped window whose toplevel owns `surface`.
    pub fn window_for_surface(&self, surface: &WlSurface) -> Option<Window> {
        self.space
            .elements()
            .find(|w| w.toplevel().is_some_and(|t| t.wl_surface() == surface))
            .cloned()
    }

    /// Topmost surface under `pos` and its location in global coordinates.
    pub fn surface_under(
        &self,
        pos: Point<f64, Logical>,
    ) -> Option<(WlSurface, Point<f64, Logical>)> {
        self.space
            .element_under(pos)
            .and_then(|(window, location)| {
                window
                    .surface_under(pos - location.to_f64(), WindowSurfaceType::ALL)
                    .map(|(surface, p)| (surface, (p + location).to_f64()))
            })
    }
}

/// Registers the listening socket and the display fd with the event loop.
fn insert_wayland_sources(
    display: Display<CalmState>,
    event_loop: &mut EventLoop<LoopData>,
) -> Result<OsString, Box<dyn Error>> {
    let listening_socket = ListeningSocketSource::new_auto()?;
    let socket_name = listening_socket.socket_name().to_os_string();
    let handle = event_loop.handle();

    handle
        .insert_source(listening_socket, |stream, _, data| {
            let client_data = Arc::new(ClientState::default());
            if let Err(err) = data.state.display_handle.insert_client(stream, client_data) {
                warn!("rejected client connection: {err}");
            }
        })
        .map_err(|err| format!("failed to add Wayland socket to event loop: {err}"))?;

    handle
        .insert_source(
            Generic::new(display, Interest::READ, Mode::Level),
            |_, display, data| {
                // SAFETY: the display is owned by this source and never dropped here.
                let result = unsafe { display.get_mut().dispatch_clients(&mut data.state) };
                if let Err(err) = result {
                    error!("failed to dispatch Wayland clients: {err}");
                    data.state.quit();
                }
                Ok(PostAction::Continue)
            },
        )
        .map_err(|err| format!("failed to add Wayland display to event loop: {err}"))?;

    Ok(socket_name)
}

/// Per-client data stored by wayland-server.
#[derive(Default)]
pub struct ClientState {
    pub compositor_state: CompositorClientState,
}

impl ClientData for ClientState {
    fn initialized(&self, client_id: ClientId) {
        info!(?client_id, "client connected");
    }

    fn disconnected(&self, client_id: ClientId, reason: DisconnectReason) {
        match reason {
            DisconnectReason::ConnectionClosed => info!(?client_id, "client disconnected"),
            DisconnectReason::ProtocolError(err) => {
                warn!(
                    ?client_id,
                    "client disconnected after protocol error: {err}"
                )
            }
        }
        debug!(?client_id, "client resources released");
    }
}
