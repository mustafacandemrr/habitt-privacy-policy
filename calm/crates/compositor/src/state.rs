//! Compositor-wide state: Smithay protocol states, the seat and the window space.

use std::{
    error::Error,
    ffi::OsString,
    process::{Child, Command},
    sync::Arc,
};

use calm_input::KeyBindings;
use calm_scene_model::{Rect, Scene};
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

use crate::{
    LoopData,
    shell::{GAP, ManagedWindow},
};

pub struct CalmState {
    pub start_time: std::time::Instant,
    pub socket_name: OsString,
    pub display_handle: DisplayHandle,
    pub loop_signal: LoopSignal,

    /// What is rendered. Only mapped windows of the active workspace live here.
    pub space: Space<Window>,
    pub popups: PopupManager,
    /// Window management policy (workspaces, layout, focus).
    pub scene: Scene,
    /// Every toplevel, including unmapped and other-workspace ones.
    pub windows: Vec<ManagedWindow>,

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

    /// Command for Super+Enter.
    pub terminal: String,
    /// Command for Super+D, if one is configured.
    pub launcher: Option<String>,
    /// Clients we started; reaped so they don't linger as zombies.
    children: Vec<Child>,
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
            scene: Scene::new(Rect::default(), GAP),
            windows: Vec::new(),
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
            terminal: default_terminal(),
            launcher: std::env::var("CALM_LAUNCHER")
                .ok()
                .filter(|s| !s.trim().is_empty()),
            children: Vec::new(),
        })
    }

    /// Stops the event loop; cleanup happens after `EventLoop::run` returns.
    pub fn quit(&mut self) {
        info!("quit requested");
        self.loop_signal.stop();
        self.loop_signal.wakeup();
    }

    /// Starts a client connected to our socket. The compositor's own
    /// environment is left untouched so it keeps talking to the host display.
    pub fn spawn(&mut self, command: &str) {
        let mut parts = command.split_whitespace();
        let Some(program) = parts.next() else {
            return;
        };
        match Command::new(program)
            .args(parts)
            .env("WAYLAND_DISPLAY", &self.socket_name)
            .env_remove("DISPLAY")
            .spawn()
        {
            Ok(child) => {
                info!(pid = child.id(), "started client `{command}`");
                self.children.push(child);
            }
            Err(err) => warn!("could not start `{command}`: {err}"),
        }
    }

    /// Collects exit statuses of finished children.
    pub fn reap_children(&mut self) {
        self.children.retain_mut(|child| match child.try_wait() {
            Ok(Some(status)) => {
                debug!(pid = child.id(), %status, "client process exited");
                false
            }
            Ok(None) => true,
            Err(err) => {
                warn!(pid = child.id(), "failed to poll child: {err}");
                false
            }
        });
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

/// `$CALM_TERMINAL`, else the first common terminal found in `$PATH`.
fn default_terminal() -> String {
    if let Some(term) = std::env::var("CALM_TERMINAL")
        .ok()
        .filter(|s| !s.trim().is_empty())
    {
        return term;
    }
    let path = std::env::var_os("PATH").unwrap_or_default();
    ["foot", "alacritty", "kitty", "weston-terminal"]
        .into_iter()
        .find(|name| std::env::split_paths(&path).any(|dir| dir.join(name).is_file()))
        .unwrap_or("weston-terminal")
        .to_string()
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
