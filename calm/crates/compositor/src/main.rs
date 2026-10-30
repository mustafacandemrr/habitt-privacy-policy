//! Calm compositor entry point.
//!
//! Structure follows Smithay's official `smallvil` example (v0.7.0):
//! a calloop `EventLoop` drives the Wayland display, the listening socket
//! and the winit backend. See `docs/architecture.md` for what was taken
//! from smallvil and what differs.

mod handlers;
mod input;
mod state;
mod winit;

use std::{error::Error, ffi::OsString, process::Command};

use smithay::reexports::{calloop::EventLoop, wayland_server::Display};
use tracing::{error, info, warn};

use crate::{state::CalmState, winit::WinitBackend};

/// Everything the event loop callbacks can reach.
pub struct LoopData {
    pub state: CalmState,
    pub backend: WinitBackend,
}

fn main() {
    init_logging();
    if let Err(err) = run() {
        error!("calm exited with an error: {err}");
        std::process::exit(1);
    }
}

fn init_logging() {
    let filter = tracing_subscriber::EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info"));
    tracing_subscriber::fmt().with_env_filter(filter).init();
}

fn run() -> Result<(), Box<dyn Error>> {
    let startup_command = parse_args()?;

    let mut event_loop: EventLoop<LoopData> = EventLoop::try_new()?;
    let display: Display<CalmState> = Display::new()?;
    let mut state = CalmState::new(&mut event_loop, display)?;
    let backend = winit::init(&mut event_loop, &mut state)?;
    let mut data = LoopData { state, backend };

    info!(
        socket = ?data.state.socket_name,
        "Wayland display ready; clients can connect with WAYLAND_DISPLAY={}",
        data.state.socket_name.to_string_lossy()
    );

    if let Some(command) = startup_command {
        spawn_client(&command, &data.state.socket_name);
    }

    event_loop.run(None, &mut data, |data| {
        // Runs once per loop iteration, after all ready sources were dispatched.
        data.backend.schedule_redraw(&mut data.state);
        if let Err(err) = data.state.display_handle.flush_clients() {
            warn!("failed to flush Wayland clients: {err}");
        }
    })?;

    info!("event loop stopped, cleaning up");
    // Dropping the loop data disconnects all clients; dropping the event loop
    // removes the Wayland socket and the display source.
    drop(data);
    drop(event_loop);
    info!("calm shut down cleanly");
    Ok(())
}

/// Returns the optional `-c/--command <program>` to start once the socket is up.
fn parse_args() -> Result<Option<String>, String> {
    let mut args = std::env::args().skip(1);
    match args.next().as_deref() {
        None => Ok(None),
        Some("-c" | "--command") => args
            .next()
            .map(Some)
            .ok_or_else(|| "--command needs a program name".to_string()),
        Some("-h" | "--help") => {
            println!("usage: calm [-c|--command <program>]");
            std::process::exit(0);
        }
        Some(other) => Err(format!("unknown argument: {other}")),
    }
}

/// Starts a client connected to our socket. The compositor's own environment is
/// left untouched so it keeps talking to the *host* display.
fn spawn_client(command: &str, socket_name: &OsString) {
    let mut parts = command.split_whitespace();
    let Some(program) = parts.next() else {
        return;
    };
    match Command::new(program)
        .args(parts)
        .env("WAYLAND_DISPLAY", socket_name)
        .env_remove("DISPLAY")
        .spawn()
    {
        Ok(child) => info!(pid = child.id(), "started client `{command}`"),
        Err(err) => warn!("could not start `{command}`: {err}"),
    }
}
