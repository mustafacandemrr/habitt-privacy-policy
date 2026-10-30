# Calm OS — Wayland compositor (MVP)

Calm is a minimalist, keyboard-first Linux desktop built on its own Wayland
compositor written in Rust with [Smithay](https://github.com/Smithay/smithay).

This is **phase 1 (MVP)**: a real Wayland server that runs nested inside an
existing desktop session.

## What works today

- Real Wayland display on an auto-picked socket (`wayland-1`, `wayland-2`, …).
- Globals: `wl_compositor`, `wl_subcompositor`, `wl_shm`, `xdg_wm_base`,
  `wl_seat` (keyboard + pointer), `wl_output`, `zxdg_output_manager_v1`,
  `wl_data_device_manager`.
- Nested winit window, rendered with Smithay's OpenGL ES renderer, black background.
- Client connect/disconnect, surface commits, initial XDG configure, frame
  callbacks, toplevel destroy.
- SHM clients are drawn (all at the top-left corner, newest on top) and the
  newest window gets keyboard focus. Click-to-focus works.
- Keyboard input goes through xkb; **`Esc` quits Calm cleanly** (socket removed,
  clients disconnected). Every other key goes to the focused client.
- Redraws happen only when something changed. Frames with no damage skip the
  buffer swap. An idle compositor uses ~0 CPU.

### Not done yet

- Window management (tiling, floating, workspaces, Super shortcuts). That is phase 2.
- GPU (dmabuf / EGL) clients. Only `wl_shm` buffers work right now.
- Client-provided cursors, popup grabs, HiDPI scale, touch, DRM/KMS (TTY) backend.
- Because `Esc` is reserved for quitting, clients never receive `Esc`.
  It will move to a Super-based shortcut once the window manager exists.

## Layout

```
calm/
├── Cargo.toml            workspace, pinned versions
├── crates/
│   ├── compositor/       `calm` binary: Smithay, event loop, protocols, rendering
│   └── input/            backend-independent shortcut model (no Smithay)
├── scripts/smoke-test.sh headless end-to-end test (Xvfb)
└── docs/architecture.md  design notes, what came from smallvil
```

The other crates in the plan (`scene-model`, `renderer`, `output`, `config`,
`ipc`, `apps/*`) will be created when they get real code, not as empty stubs.

## Dependencies

| Crate | Version | Note |
|---|---|---|
| smithay | `=0.7.0` | Latest release. Features: `backend_winit`, `renderer_gl`, `wayland_frontend`, `desktop` |
| calloop | 0.14 | Comes from `smithay::reexports` |
| wayland-server | 0.31 | Comes from `smithay::reexports` (pure Rust backend) |
| winit | 0.30 | Comes from Smithay |
| tracing / tracing-subscriber | 0.1 / 0.3 | Logging |

Smithay's own dependencies are used through `smithay::reexports`, so their
versions always match Smithay's. `Cargo.lock` is committed.

## Build

You need Rust 1.85 or newer (edition 2024). Development used 1.97.

System packages (Debian/Ubuntu names):

```sh
# build time
sudo apt install build-essential pkg-config libxkbcommon-dev libudev-dev libwayland-dev
# run time (nested mode); winit loads these with dlopen
sudo apt install libegl1 libegl-mesa0 libgles2 libgl1-mesa-dri libxkbcommon-x11-0
```

On Fedora: `libxkbcommon-devel systemd-devel wayland-devel mesa-libEGL mesa-libGLES libxkbcommon-x11`.

```sh
cd calm
cargo build --release
```

## Run

Run it from inside an X11 or Wayland desktop session:

```sh
cargo run --release --bin calm
# or start a client right away:
cargo run --release --bin calm -- --command weston-terminal
```

Calm prints the socket name:

```
INFO calm: Wayland display ready; clients can connect with WAYLAND_DISPLAY=wayland-1
```

From another terminal:

```sh
WAYLAND_DISPLAY=wayland-1 wayland-info        # list the globals
WAYLAND_DISPLAY=wayland-1 weston-simple-shm   # animated SHM client
WAYLAND_DISPLAY=wayland-1 weston-terminal
```

Click the Calm window and press `Esc` to quit. Closing the window also quits.

Logging uses `RUST_LOG`, for example `RUST_LOG=calm=debug` to see every key event.

> **Windows users:** use WSL2 with WSLg. The nested winit backend needs an
> X11/Wayland display. Running Calm on DRM/KMS is not supported on native Windows.

## Tests

```sh
cargo fmt --all --check
cargo clippy --all-targets -- -D warnings
cargo test
./scripts/smoke-test.sh     # needs Xvfb, xdotool, xwd, imagemagick, wayland-utils, weston
```

The smoke test does the following:

1. Starts Xvfb and runs `calm` inside it.
2. Checks the globals with `wayland-info`.
3. Takes a screenshot and checks that the background is fully black.
4. Connects `weston-simple-shm` and checks that it animates. The client only
   animates if it receives frame callbacks.
5. Lets the client disconnect.
6. Measures idle CPU.
7. Sends a real `Esc` key press.
8. Checks that `calm` exits with status 0, removes its socket and logs
   `calm shut down cleanly`.

Logs and screenshots go to `target/smoke/`.
